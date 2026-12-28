/**
 * Works Routes
 * 
 * Handles work creation, retrieval, management, synopsis, and preview
 */

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const { countsTowardAiLimit, checkAiPublishLimit } = require('../config/publishLimits');
const db = require('../config/database');
const multer = require('multer');

// 不正なUUIDのパスは即404にする（そのままDBに渡すと22P02で500になる。ボットの変則URL対策）
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
router.param('workId', (req, res, next, value) => {
    if (!UUID_RE.test(value)) return res.status(404).json({ error: 'Work not found' });
    next();
});
router.param('collaboratorId', (req, res, next, value) => {
    if (!UUID_RE.test(value)) return res.status(404).json({ error: 'Not found' });
    next();
});
const path = require('path');
const fs = require('fs');
const { REVENUE_SHARES, generateAgreementHash } = require('../config/revenue');
const { createNotification } = require('../services/notificationService');
// 連載（series）と予約公開。入力の確かめと、フォローしている人への知らせ
const { readSchedule, resolveSeries, resolveEpisodeNo, announceEpisode } = require('../services/seriesService');

// ===== 対象年齢と内容の注意表示（migration 047）=====
// 運用方針: 露骨な性的描写は禁止のため '18' は受け付けない（全年齢に丸める）。
// 解禁する場合はここを緩め、年齢確認の実装とセットで行うこと。
const ALLOWED_AGE_RATINGS = ['all', '15'];
const ALLOWED_WARNINGS = ['violence', 'horror', 'sexual_themes', 'substances', 'discrimination', 'self_harm'];

function normalizeAgeRating(v) {
    return ALLOWED_AGE_RATINGS.includes(v) ? v : 'all';
}
function normalizeWarnings(v) {
    if (!Array.isArray(v)) return [];
    return ALLOWED_WARNINGS.filter(w => v.includes(w)); // 未知の値は捨てる・順序も固定
}

/** 同意書発行をコラボレーターに通知（失敗しても本処理は止めない） */
async function notifyNewCollaborators(newCollabs, workTitle) {
    for (const n of newCollabs) {
        try {
            await createNotification({
                userId: n.userId,
                type: 'system',
                title: '同意書が届きました / New agreement',
                message: `「${workTitle}」の${n.role === 'translator' ? '翻訳' : '編集'}同意書が届いています。内容を確認して署名してください。 / You have a new ${n.role === 'translator' ? 'translation' : 'editing'} agreement for "${workTitle}". Please review and sign it.`,
                actionUrl: '/pages/agreements.html'
            });
        } catch (e) {
            console.error('Notify collaborator failed:', e.message);
        }
    }
}

// ===== Collaborators (editor / translator revenue sharing) =====

// Platform-fixed shares per role — clients cannot set arbitrary percentages
const COLLAB_SHARES = {
    editor: REVENUE_SHARES.EDITOR,        // 10
    translator: REVENUE_SHARES.TRANSLATOR // 20
};

/**
 * Resolve collaborator identifiers (registered email or pen name) to users.
 * Input: [{ role: 'editor'|'translator', identifier, targetLanguage? }]
 * Throws an Error with .code / .role / .identifier on validation failure so
 * the route can return a 400 the frontend can translate for the author.
 */
async function resolveCollaborators(collaborators, authorId) {
    if (!Array.isArray(collaborators) || collaborators.length === 0) return [];
    const seenRoles = new Set();
    const resolved = [];
    for (const c of collaborators) {
        const role = c && c.role;
        const identifier = (c && typeof c.identifier === 'string') ? c.identifier.trim() : '';
        if (!COLLAB_SHARES[role] || seenRoles.has(role)) continue; // unknown/duplicate roles ignored
        seenRoles.add(role);
        if (!identifier) {
            const err = new Error(`Missing ${role} email or pen name`);
            err.code = 'COLLABORATOR_IDENTIFIER_REQUIRED';
            err.role = role;
            throw err;
        }
        const result = await db.query(
            `SELECT user_id FROM users
             WHERE (LOWER(email) = LOWER($1) OR LOWER(pen_name) = LOWER($1))
               AND deleted_at IS NULL
             LIMIT 1`,
            [identifier]
        );
        if (result.rows.length === 0) {
            const err = new Error(`${role} not found: ${identifier}`);
            err.code = 'COLLABORATOR_NOT_FOUND';
            err.role = role;
            err.identifier = identifier;
            throw err;
        }
        if (result.rows[0].user_id === authorId) {
            const err = new Error(`The author cannot be added as ${role}`);
            err.code = 'COLLABORATOR_IS_AUTHOR';
            err.role = role;
            throw err;
        }
        resolved.push({
            userId: result.rows[0].user_id,
            role,
            share: COLLAB_SHARES[role],
            targetLanguage: role === 'translator' ? (c.targetLanguage || null) : null
        });
    }
    return resolved;
}

/**
 * Sync a work's collaborators with the resolved set (inside caller's txn).
 * - Removed collaborators are deleted (their agreement rows cascade away).
 * - Unchanged collaborators keep their row and signing status.
 * - New collaborators start as 'pending' with a collaboration agreement to
 *   sign on agreements.html; they become 'active' (revenue-eligible) only
 *   after signing. Until then their share goes to the author.
 */
async function syncWorkCollaborators(client, workId, resolved, workInfo, authorId) {
    const existing = (await client.query(
        `SELECT collaborator_id, user_id, role FROM work_collaborators
         WHERE work_id = $1 AND status != 'removed'`,
        [workId]
    )).rows;

    for (const ex of existing) {
        const kept = resolved.find(r => r.role === ex.role && r.userId === ex.user_id);
        if (!kept) {
            await client.query('DELETE FROM work_collaborators WHERE collaborator_id = $1', [ex.collaborator_id]);
        }
    }

    const newCollabs = []; // COMMIT後に通知するため呼び出し元へ返す

    for (const r of resolved) {
        const already = existing.find(ex => ex.role === r.role && ex.user_id === r.userId);
        if (already) continue; // 署名状態を保持
        newCollabs.push({ userId: r.userId, role: r.role });

        const ins = await client.query(
            `INSERT INTO work_collaborators (work_id, user_id, role, revenue_share, target_language, status)
             VALUES ($1, $2, $3, $4, $5, 'pending')
             RETURNING collaborator_id`,
            [workId, r.userId, r.role, r.share, r.targetLanguage]
        );

        const terms = {
            version: '1.0',
            workId,
            workTitle: (workInfo && workInfo.title) || '',
            role: r.role,
            revenueShare: r.share,
            platformShare: REVENUE_SHARES.PLATFORM,
            targetLanguage: r.targetLanguage || null,
            authorId,
            collaboratorUserId: r.userId,
            createdAt: new Date().toISOString()
        };
        await client.query(
            `INSERT INTO collaboration_agreements (collaborator_id, work_id, author_id, user_id, terms, terms_hash)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [ins.rows[0].collaborator_id, workId, authorId, r.userId, JSON.stringify(terms), generateAgreementHash(terms)]
        );
    }

    return newCollabs;
}

/** 400 payload for collaborator validation errors, null for other errors. */
function collaboratorErrorResponse(error) {
    if (!error || !String(error.code || '').startsWith('COLLABORATOR_')) return null;
    return { error: error.message, code: error.code, role: error.role || null, identifier: error.identifier || null };
}

// Cover image upload (multer) — stored under uploads/covers, served via /uploads
const COVER_DIR = path.join(__dirname, '..', 'uploads', 'covers');
fs.mkdirSync(COVER_DIR, { recursive: true });

const coverStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, COVER_DIR),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `cover_${req.user.userId}_${Date.now()}${ext}`);
    }
});

const coverUpload = multer({
    storage: coverStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const ok = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
            .includes(path.extname(file.originalname).toLowerCase());
        cb(ok ? null : new Error('Only image files are allowed'), ok);
    }
});

/**
 * POST /api/works/upload-cover
 * Upload a cover image (authenticated). Returns the public URL.
 */
router.post('/upload-cover', authenticate, coverUpload.single('cover'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    res.json({ success: true, url: `/uploads/covers/${req.file.filename}` });
});

// 挿絵（Word原稿内の画像）— 表紙と同じ公開静的配信、uploads/illustrations 配下
const ILLUST_DIR = path.join(__dirname, '..', 'uploads', 'illustrations');
fs.mkdirSync(ILLUST_DIR, { recursive: true });

const illustUpload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, ILLUST_DIR),
        filename: (req, file, cb) => {
            const ext = path.extname(file.originalname).toLowerCase() || '.png';
            cb(null, `il_${req.user.userId}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
        }
    }),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: (req, file, cb) => {
        const ok = ['.jpg', '.jpeg', '.png', '.gif', '.webp']
            .includes(path.extname(file.originalname).toLowerCase());
        cb(ok ? null : new Error('Only image files are allowed'), ok);
    }
});

/**
 * POST /api/works/upload-illustration
 * 本文用の挿絵を1枚アップロード（要ログイン）。公開URLを返す
 */
router.post('/upload-illustration', authenticate, illustUpload.single('illustration'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }
    res.json({ success: true, url: `/uploads/illustrations/${req.file.filename}` });
});

/**
 * GET /api/works/my
 * Get the authenticated user's own works, all statuses (drafts included)
 */
router.get('/my', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT work_id, title, status, cover_image, cover_image_url,
                    view_count, like_count, comment_count, page_count,
                    price, currency, is_free, language, original_language,
                    content_type, genre, ai_text_usage, ai_cover_usage, ai_translation_usage, needs_translation_review,
                    original_work_id, created_at, updated_at, published_at,
                    series_id, episode_no, publish_at
             FROM works
             WHERE author_id = $1 AND status != 'deleted'
             ORDER BY updated_at DESC`,
            [req.user.userId]
        );
        res.json({ success: true, works: result.rows });
    } catch (error) {
        console.error('Get my works error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/my/:workId
 * Get one of the authenticated user's own works, full row (content
 * included, any status) — used by the upload page's edit mode.
 */
router.get('/my/:workId', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM works WHERE work_id = $1 AND author_id = $2`,
            [req.params.workId, req.user.userId]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Work not found' });
        }
        const work = result.rows[0];
        // Collaborators for the edit form (email shown so the author can fix it)
        const collabs = await db.query(
            `SELECT wc.role, wc.revenue_share, wc.target_language, wc.status, u.email,
                    COALESCE(u.pen_name, u.first_name || ' ' || u.last_name) AS name
             FROM work_collaborators wc
             JOIN users u ON wc.user_id = u.user_id
             WHERE wc.work_id = $1 AND wc.status IN ('pending', 'active')`,
            [req.params.workId]
        );
        work.collaborators = collabs.rows;
        res.json({ success: true, work });
    } catch (error) {
        console.error('Get my work error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works
 * Get all published works (public)
 */
router.get('/', async (req, res) => {
    try {
        const {
            page = 1, limit = 20, genre, language, authorId, search, preferLang,
            sort = 'newest', excludeAdult = 'true'
        } = req.query;
        const offset = (page - 1) * limit;

        // 著者名の式は検索でも並べ替えでも使うので1つにまとめる
        const AUTHOR_NAME_SQL = `COALESCE(NULLIF(w.author_name, ''), u.pen_name, NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), ''))`;

        // 絞り込み条件は一覧と件数で同じものを使う。
        // 別々に書くと「該当2件」と言いながら5件出る、といったずれが起きる
        const where = [`w.status = 'published'`];
        const params = [];

        if (genre) { params.push(genre); where.push(`w.genre = $${params.length}`); }
        if (language) {
            params.push(language);
            where.push(`(w.original_language = $${params.length} OR w.language = $${params.length})`);
        }
        if (authorId) { params.push(authorId); where.push(`w.author_id = $${params.length}`); }
        if (excludeAdult === 'true') where.push(`(w.is_adult = FALSE OR w.is_adult IS NULL)`);

        // 検索: 題名・著者名・あらすじ・タグを大文字小文字を区別せず部分一致。
        // ブラウザ側で絞ると読み込み済みの分しか探せないため、ここで検索する
        const q = String(search || '').trim();
        if (q) {
            const esc = (s) => s.replace(/[%_\\]/g, '\\$&');
            params.push('%' + esc(q) + '%');
            const p = `$${params.length}`;
            // 空白を無視した比較も併せて行う。日本語の名前は「木鳥 建欠」と「木鳥建欠」の
            // どちらでも書かれるため、そのままだと片方で探して0件になる
            params.push('%' + esc(q.replace(/[\s　]/g, '')) + '%');
            const pns = `$${params.length}`;
            const noSpace = (col) => `REPLACE(REPLACE(REPLACE(COALESCE(${col}, ''), ' ', ''), '　', ''), E'\\t', '')`;
            // どれか1つの版が当たれば、同じ作品の全ての版を返す。
            // 題名も著者表記も版ごとに違うため、当たった版だけを返すと
            // 「木鳥建欠」で漢字表記の版しか出ない、といったことになる
            where.push(`COALESCE(w.original_work_id, w.work_id) IN (
                SELECT COALESCE(m.original_work_id, m.work_id)
                FROM works m
                JOIN users mu ON m.author_id = mu.user_id
                WHERE m.status = 'published' AND (
                    m.title ILIKE ${p}
                    OR COALESCE(m.description, '') ILIKE ${p}
                    OR COALESCE(m.synopsis, '') ILIKE ${p}
                    OR COALESCE(NULLIF(m.author_name, ''), mu.pen_name, NULLIF(TRIM(COALESCE(mu.first_name,'') || ' ' || COALESCE(mu.last_name,'')), '')) ILIKE ${p}
                    OR EXISTS (SELECT 1 FROM unnest(COALESCE(m.tags, ARRAY[]::text[])) tag WHERE tag ILIKE ${p})
                    -- 空白の有無だけが違う書き方でも見つかるようにする
                    OR ${noSpace('m.title')} ILIKE ${pns}
                    OR ${noSpace(`COALESCE(NULLIF(m.author_name, ''), mu.pen_name, TRIM(COALESCE(mu.first_name,'') || ' ' || COALESCE(mu.last_name,'')))`)} ILIKE ${pns}
                )
            )`);
        }

        const whereSql = where.join(' AND ');
        // 件数の集計はWHERE分のパラメータだけを使う。
        // このあと並べ替え用のパラメータが params に足されるため、ここで控えておく
        const whereParams = params.slice();

        let query = `
            SELECT w.work_id, w.title, w.description, w.synopsis, w.cover_image_url,
                   w.cover_image, w.genre, w.tags, w.original_language, w.language,
                   w.content_type, w.price, w.currency, w.is_free, w.preview_percent,
                   w.view_count, w.like_count, w.comment_count,
                   w.rating_average, w.rating_count, w.published_at,
                   w.is_adult, w.age_rating, w.content_warnings,
                   w.is_ai_generated, w.ai_tools_used,
                   w.ai_text_usage, w.ai_cover_usage, w.ai_translation_usage, w.needs_translation_review,
                   -- 連載の話なら、連載の題名と話数（カードに「連載・第◯話」と出す）
                   -- 連載の話の翻訳版は、原作の話を通して同じ連載につなぐ（series_lang が入っていれば翻訳版）
                   COALESCE(w.series_id, so.series_id) AS series_id,
                   CASE WHEN w.series_id IS NOT NULL THEN w.episode_no ELSE so.episode_no END AS episode_no,
                   -- 題名は、その作品の言語のものが登録されていればそれ（翻訳版のカードには翻訳した連載名が出る）
                   (SELECT COALESCE(st.title, s.title) FROM series s
                      LEFT JOIN series_translations st ON st.series_id = s.series_id AND st.language = w.language
                     WHERE s.series_id = COALESCE(w.series_id, so.series_id)) AS series_title,
                   CASE WHEN w.series_id IS NULL AND so.series_id IS NOT NULL THEN w.language END AS series_lang,
                   u.user_id as author_id,
                   -- ペンネームが無いときの本名への切り替えはここで済ませる。
                   -- 本名をそのまま返して画面側で選ばせると、ペンネームを設定した
                   -- 著者の本名まで全員のブラウザに配ることになる
                   ${AUTHOR_NAME_SQL} AS author_name
            FROM works w
            JOIN users u ON w.author_id = u.user_id
            LEFT JOIN works so ON so.work_id = w.original_work_id AND so.status = 'published' AND so.series_id IS NOT NULL
            WHERE ${whereSql}
        `;

        // 読者の言語の作品を先に出す（絞り込みではなく並び順。他の言語も後ろに残す）。
        // 10言語のプラットフォームでは、同じ本の各言語版が混ざって並ぶため、
        // 読めない言語の版が先頭を占めると探しにくい
        let preferSql = '';
        const pl = String(preferLang || '').trim().toLowerCase();
        if (/^[a-z]{2}$/.test(pl)) {
            params.push(pl);
            preferSql = `CASE WHEN w.language = $${params.length} OR w.original_language = $${params.length} THEN 0 ELSE 1 END, `;
        }

        // Sorting
        switch (sort) {
            case 'popular':
                query += ` ORDER BY ${preferSql}w.like_count DESC NULLS LAST, w.view_count DESC NULLS LAST`;
                break;
            case 'views':
                query += ` ORDER BY ${preferSql}w.view_count DESC NULLS LAST`;
                break;
            case 'oldest':
                query += ` ORDER BY ${preferSql}w.published_at ASC NULLS LAST`;
                break;
            default:
                query += ` ORDER BY ${preferSql}w.published_at DESC NULLS LAST`;
        }

        // 件数は絞り込み後の総数（並べ替え用のパラメータは含めない）
        const countResult = await db.query(
            `SELECT COUNT(*) FROM works w JOIN users u ON w.author_id = u.user_id WHERE ${whereSql}`,
            whereParams
        );

        query += ` LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
        const result = await db.query(query, params.concat([limit, offset]));

        res.json({
            success: true,
            works: result.rows,
            page: parseInt(page),
            limit: parseInt(limit),
            total: parseInt(countResult.rows[0].count)
        });
    } catch (error) {
        console.error('Get works error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/my/all
 * Get current user's works (authenticated)
 */
router.get('/my/all', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM works
             WHERE author_id = $1
             ORDER BY created_at DESC`,
            [req.user.userId]
        );

        res.json({ 
            success: true,
            works: result.rows 
        });
    } catch (error) {
        console.error('Get my works error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/collaborations/mine
 * Works where the authenticated user is an active collaborator
 * (editor/translator), with the revenue earned so far per work.
 * NOTE: must stay defined before GET /:workId or it gets shadowed.
 */
router.get('/collaborations/mine', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT wc.collaborator_id, wc.role, wc.revenue_share, wc.target_language, wc.created_at, wc.status,
                    w.work_id, w.title, w.status AS work_status,
                    COALESCE(NULLIF(w.author_name, ''), u.pen_name, u.first_name || ' ' || u.last_name) AS author_name,
                    COALESCE((SELECT SUM(rs.amount) FROM revenue_splits rs
                              WHERE rs.recipient_id = wc.user_id AND rs.work_id = wc.work_id), 0) AS earned,
                    (SELECT rs2.currency FROM revenue_splits rs2
                     WHERE rs2.recipient_id = wc.user_id AND rs2.work_id = wc.work_id
                     ORDER BY rs2.created_at DESC LIMIT 1) AS earned_currency
             FROM work_collaborators wc
             JOIN works w ON wc.work_id = w.work_id
             JOIN users u ON w.author_id = u.user_id
             WHERE wc.user_id = $1 AND wc.status IN ('requested', 'pending', 'active', 'partner') AND w.status != 'deleted'
             ORDER BY wc.created_at DESC`,
            [req.user.userId]
        );
        res.json({ success: true, collaborations: result.rows });
    } catch (error) {
        console.error('Get my collaborations error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/** 同意書を1件発行（承認フローとsyncWorkCollaboratorsで共用の形） */
async function createAgreementRow(client, { collaboratorId, workId, workTitle, authorId, userId, role, share, targetLanguage }) {
    const terms = {
        version: '1.0', workId, workTitle: workTitle || '', role,
        revenueShare: share, platformShare: REVENUE_SHARES.PLATFORM,
        targetLanguage: targetLanguage || null, authorId, collaboratorUserId: userId,
        createdAt: new Date().toISOString()
    };
    await client.query(
        `INSERT INTO collaboration_agreements (collaborator_id, work_id, author_id, user_id, terms, terms_hash)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [collaboratorId, workId, authorId, userId, JSON.stringify(terms), generateAgreementHash(terms)]
    );
}

/**
 * GET /api/works/collaboration-requests/incoming
 * 自分の作品への申請一覧（著者向け）。/:workIdより先に定義すること
 */
router.get('/collaboration-requests/incoming', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT wc.collaborator_id, wc.role, wc.revenue_share, wc.target_language, wc.created_at,
                    w.work_id, w.title,
                    u.user_id AS applicant_id, u.bio AS applicant_bio,
                    u.country_code AS applicant_country, u.verified AS applicant_verified,
                    u.profile_image_url AS applicant_image,
                    COALESCE(u.pen_name, u.first_name || ' ' || u.last_name) AS applicant_name
             FROM work_collaborators wc
             JOIN works w ON wc.work_id = w.work_id
             JOIN users u ON wc.user_id = u.user_id
             WHERE w.author_id = $1 AND wc.status = 'requested'
             ORDER BY wc.created_at DESC`,
            [req.user.userId]
        );
        res.json({ success: true, requests: result.rows });
    } catch (error) {
        console.error('Get collaboration requests error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/collaboration-partners/mine
 * 承認済みの次回作編集パートナー一覧（著者向け）。
 * アップロード画面の「この編集者を指定しますか？」サジェスト用。/:workIdより先に定義すること
 */
router.get('/collaboration-partners/mine', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT DISTINCT ON (u.user_id)
                    u.user_id, u.email,
                    COALESCE(u.pen_name, u.first_name || ' ' || u.last_name) AS name,
                    wc.updated_at AS approved_at
             FROM work_collaborators wc
             JOIN works w ON wc.work_id = w.work_id
             JOIN users u ON wc.user_id = u.user_id
             WHERE w.author_id = $1 AND wc.role = 'editor' AND wc.status = 'partner'
             ORDER BY u.user_id, wc.updated_at DESC`,
            [req.user.userId]
        );
        res.json({ success: true, partners: result.rows });
    } catch (error) {
        console.error('Get collaboration partners error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * POST /api/works/:workId/apply
 * 翻訳者「この作品を翻訳したい」/ 編集者「この著者の次回作を編集したい」の申請
 */
router.post('/:workId/apply', authenticate, async (req, res) => {
    try {
        const { role, targetLanguage } = req.body;
        if (!COLLAB_SHARES[role]) return res.status(400).json({ error: 'Invalid role' });

        const workResult = await db.query(
            `SELECT work_id, title, author_id FROM works WHERE work_id = $1 AND status = 'published'`,
            [req.params.workId]
        );
        if (workResult.rows.length === 0) return res.status(404).json({ error: 'Work not found' });
        const work = workResult.rows[0];
        if (work.author_id === req.user.userId) {
            return res.status(400).json({ error: 'You cannot apply to your own work' });
        }

        // 同役割の既存行を確認（declined/removedなら上書き申請を許可）
        const existing = (await db.query(
            `SELECT collaborator_id, status FROM work_collaborators WHERE work_id = $1 AND role = $2`,
            [work.work_id, role]
        )).rows[0];
        if (existing && ['requested', 'pending', 'active'].includes(existing.status)) {
            return res.status(409).json({ error: 'This role already has an applicant or collaborator', code: 'ROLE_TAKEN' });
        }
        if (existing) {
            await db.query('DELETE FROM work_collaborators WHERE collaborator_id = $1', [existing.collaborator_id]);
        }

        await db.query(
            `INSERT INTO work_collaborators (work_id, user_id, role, revenue_share, target_language, status)
             VALUES ($1, $2, $3, $4, $5, 'requested')`,
            [work.work_id, req.user.userId, role, COLLAB_SHARES[role], role === 'translator' ? (targetLanguage || null) : null]
        );

        try {
            const applicant = (await db.query(
                `SELECT COALESCE(pen_name, first_name || ' ' || last_name) AS name FROM users WHERE user_id = $1`,
                [req.user.userId]
            )).rows[0];
            await createNotification({
                userId: work.author_id,
                type: 'system',
                title: role === 'translator' ? '翻訳の申請が届きました / Translation request' : '次回作の編集パートナー申請が届きました / Editing partner request',
                message: role === 'translator'
                    ? `「${work.title}」に${applicant.name}さんから翻訳の申請が届いています。ダッシュボードのコラボレーションタブから承認・却下できます。 / ${applicant.name} applied to translate "${work.title}". Approve or decline from the dashboard collaboration tab.`
                    : `「${work.title}」を見た${applicant.name}さんが、あなたの次回作の編集を希望しています。ダッシュボードのコラボレーションタブから承認・却下できます。 / ${applicant.name} would like to edit your next work (after seeing "${work.title}"). Approve or decline from the dashboard collaboration tab.`,
                actionUrl: '/pages/dashboard.html'
            });
        } catch (e) { console.error('Notify author failed:', e.message); }

        res.json({ success: true, status: 'requested' });
    } catch (error) {
        console.error('Apply error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * POST /api/works/collaborators/:collaboratorId/approve | /reject
 * 著者が申請を承認（→pending+同意書発行）または却下
 */
async function handleRequestDecision(req, res, approve) {
    const client = await db.pool.connect();
    try {
        await client.query('BEGIN');
        const row = (await client.query(
            `SELECT wc.*, w.title, w.author_id FROM work_collaborators wc
             JOIN works w ON wc.work_id = w.work_id
             WHERE wc.collaborator_id = $1 FOR UPDATE OF wc`,
            [req.params.collaboratorId]
        )).rows[0];
        if (!row) { await client.query('ROLLBACK'); return res.status(404).json({ error: 'Request not found' }); }
        if (row.author_id !== req.user.userId) { await client.query('ROLLBACK'); return res.status(403).json({ error: 'Not your work' }); }
        if (row.status !== 'requested') { await client.query('ROLLBACK'); return res.status(400).json({ error: `Request already ${row.status}` }); }

        // 編集者の申請は「次回作パートナー」: 公開済みの現作品には編集の余地がないため、
        // 同意書・収益は紐付けない。次回作アップロード時に編集者指定→同意書発行（パターンA）で確定する。
        const isPartner = approve && row.role === 'editor';
        const newStatus = approve ? (isPartner ? 'partner' : 'pending') : 'declined';

        if (approve) {
            await client.query(
                `UPDATE work_collaborators SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE collaborator_id = $1`,
                [row.collaborator_id, newStatus]
            );
            if (!isPartner) {
                await createAgreementRow(client, {
                    collaboratorId: row.collaborator_id, workId: row.work_id, workTitle: row.title,
                    authorId: row.author_id, userId: row.user_id, role: row.role,
                    share: parseFloat(row.revenue_share), targetLanguage: row.target_language
                });
            }
        } else {
            await client.query(
                `UPDATE work_collaborators SET status = 'declined', updated_at = CURRENT_TIMESTAMP WHERE collaborator_id = $1`,
                [row.collaborator_id]
            );
        }
        await client.query('COMMIT');

        try {
            let title, message, actionUrl;
            if (!approve) {
                title = '申請が却下されました / Request declined';
                message = `「${row.title}」への${row.role === 'translator' ? '翻訳' : '編集'}申請は見送られました。 / Your request for "${row.title}" was declined.`;
                actionUrl = '/pages/browse.html';
            } else if (isPartner) {
                title = '次回作パートナーとして承認されました / Approved as next-work partner';
                message = `「${row.title}」の著者があなたを次回作の編集パートナーとして承認しました。メッセージで作品の内容を相談しましょう。同意書と収益分配は、著者が次回作をアップロードしてあなたを編集者に指定した時点で発行されます。 / The author approved you as an editing partner for their next work. Discuss the project via messages — the agreement and revenue share will be issued when the next work is uploaded with you designated as its editor.`;
                actionUrl = '/pages/messages.html';
            } else {
                title = '申請が承認されました / Request approved';
                message = `「${row.title}」への翻訳申請が承認されました。同意書ページで条件を確認して署名してください。 / Your request for "${row.title}" was approved. Please review and sign the agreement.`;
                actionUrl = '/pages/agreements.html';
            }
            await createNotification({ userId: row.user_id, type: 'system', title, message, actionUrl });
        } catch (e) { console.error('Notify applicant failed:', e.message); }

        res.json({ success: true, status: newStatus });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Request decision error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    } finally {
        client.release();
    }
}
router.post('/collaborators/:collaboratorId/approve', authenticate, (req, res) => handleRequestDecision(req, res, true));
router.post('/collaborators/:collaboratorId/reject', authenticate, (req, res) => handleRequestDecision(req, res, false));

/**
 * POST /api/works/collaborators/:collaboratorId/progress
 * コラボレーター本人が進捗を報告（著者に通知）
 */
router.post('/collaborators/:collaboratorId/progress', authenticate, async (req, res) => {
    try {
        const { percent, status, comment } = req.body;
        const pct = parseInt(percent, 10);
        if (isNaN(pct) || pct < 0 || pct > 100) return res.status(400).json({ error: 'percent must be 0-100' });
        const st = ['on-track', 'behind', 'need-help'].includes(status) ? status : 'on-track';

        const row = (await db.query(
            `SELECT wc.*, w.title, w.author_id FROM work_collaborators wc
             JOIN works w ON wc.work_id = w.work_id WHERE wc.collaborator_id = $1`,
            [req.params.collaboratorId]
        )).rows[0];
        if (!row) return res.status(404).json({ error: 'Collaboration not found' });
        if (row.user_id !== req.user.userId) return res.status(403).json({ error: 'Not your collaboration' });
        if (row.status !== 'active') return res.status(400).json({ error: 'Collaboration is not active' });

        await db.query(
            `INSERT INTO collaboration_progress (collaborator_id, percent, status, comment)
             VALUES ($1, $2, $3, $4)`,
            [row.collaborator_id, pct, st, (comment || '').slice(0, 2000)]
        );

        try {
            const reporter = (await db.query(
                `SELECT COALESCE(pen_name, first_name || ' ' || last_name) AS name FROM users WHERE user_id = $1`,
                [req.user.userId]
            )).rows[0];
            await createNotification({
                userId: row.author_id,
                type: 'system',
                title: '進捗報告が届きました / Progress report',
                message: `「${row.title}」の${row.role === 'translator' ? '翻訳' : '編集'}進捗: ${pct}%（${reporter.name}さん）${comment ? ' — ' + String(comment).slice(0, 100) : ''}`,
                actionUrl: '/pages/dashboard.html'
            });
        } catch (e) { console.error('Notify author failed:', e.message); }

        res.json({ success: true });
    } catch (error) {
        console.error('Progress report error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/:workId
 * Get single work details (public)
 */
router.get('/:workId', async (req, res) => {
    try {
        const { userId } = req.query;

        const result = await db.query(
            `SELECT w.*, 
                    COALESCE(NULLIF(w.author_name, ''), u.pen_name, NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), '')) AS author_name,
                    u.user_id as author_id,
                    COALESCE(w.like_count, 0) as like_count,
                    COALESCE(w.comment_count, 0) as comment_count
             FROM works w
             JOIN users u ON w.author_id = u.user_id
             WHERE w.work_id = $1 AND w.status = 'published'`,
            [req.params.workId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Work not found' });
        }

        const work = result.rows[0];

        // Check if user has liked
        let userLiked = false;
        if (userId) {
            const likeCheck = await db.query(
                `SELECT * FROM likes WHERE work_id = $1 AND user_id = $2`,
                [req.params.workId, userId]
            );
            userLiked = likeCheck.rows.length > 0;
        }

        // Increment view count
        await db.query(
            'UPDATE works SET view_count = COALESCE(view_count, 0) + 1 WHERE work_id = $1',
            [req.params.workId]
        );

        // 同じ作品の他の言語版（自分自身も含む）。同一言語に複数の訳がある場合も並ぶので、
        // AI訳か人手か・訳者は誰かを添えて読者が選べるようにする
        const versions = await db.query(
            `SELECT v.work_id, v.title, v.language, v.original_language,
                    v.price, v.currency, v.is_free, v.rating_average, v.rating_count,
                    v.ai_translation_usage, v.published_at,
                    COALESCE(NULLIF(v.author_name, ''), vu.pen_name, NULLIF(TRIM(COALESCE(vu.first_name,'') || ' ' || COALESCE(vu.last_name,'')), '')) AS author_name,
                    (SELECT COALESCE(NULLIF(tu.pen_name, ''), NULLIF(TRIM(COALESCE(tu.first_name,'') || ' ' || COALESCE(tu.last_name,'')), ''))
                       FROM work_collaborators wc JOIN users tu ON wc.user_id = tu.user_id
                      WHERE wc.work_id = v.work_id AND wc.role = 'translator' AND wc.status <> 'removed'
                      LIMIT 1) AS translator_name
             FROM works v
             JOIN users vu ON v.author_id = vu.user_id
             WHERE v.status = 'published'
               AND COALESCE(v.original_work_id, v.work_id) = COALESCE($1::uuid, $2::uuid)
             ORDER BY (v.work_id = $2::uuid) DESC, v.language, v.published_at`,
            [work.original_work_id || null, req.params.workId]
        );

        // 連載の話なら、連載の題名と前後の話（公開中のものだけ）を添える
        // 翻訳版は連載に入っていないので、原作の話を通して同じ連載につなぎ、前後は「同じ言語の翻訳版」にする
        let series = null;
        let ref = null;   // { seriesId, episodeNo, lang }  lang は翻訳版のときだけ
        if (work.series_id) {
            ref = { seriesId: work.series_id, episodeNo: work.episode_no, lang: null };
        } else if (work.original_work_id) {
            const o = await db.query(
                `SELECT series_id, episode_no FROM works
                  WHERE work_id = $1 AND status = 'published' AND series_id IS NOT NULL`, [work.original_work_id]);
            if (o.rows.length > 0) ref = { seriesId: o.rows[0].series_id, episodeNo: o.rows[0].episode_no, lang: work.language || null };
        }
        if (ref) {
            const sr = await db.query(
                `SELECT s.series_id, s.status, s.cadence,
                        -- 翻訳版では、その言語の題名が登録されていればそれを出す
                        COALESCE((SELECT st.title FROM series_translations st
                                   WHERE st.series_id = s.series_id AND st.language = $2), s.title) AS title,
                        (SELECT COUNT(*)::int FROM works e WHERE e.series_id = s.series_id AND e.status = 'published') AS episode_count
                   FROM series s WHERE s.series_id = $1`, [ref.seriesId, ref.lang]);
            if (sr.rows.length > 0) {
                const near = ref.lang
                    ? await db.query(
                        `SELECT DISTINCT ON (o.episode_no) t.work_id, t.title, o.episode_no
                           FROM works t JOIN works o ON o.work_id = t.original_work_id
                          WHERE o.series_id = $1 AND o.status = 'published' AND o.episode_no IS NOT NULL
                            AND t.status = 'published' AND t.language = $3 AND t.work_id <> $2
                          ORDER BY o.episode_no, t.published_at`, [ref.seriesId, work.work_id, ref.lang])
                    : await db.query(
                        `SELECT work_id, title, episode_no FROM works
                          WHERE series_id = $1 AND status = 'published' AND work_id <> $2 AND episode_no IS NOT NULL
                          ORDER BY episode_no`, [ref.seriesId, work.work_id]);
                const no = ref.episodeNo;
                const prev = no == null ? null : near.rows.filter(e => e.episode_no < no).pop() || null;
                const next = no == null ? null : near.rows.find(e => e.episode_no > no) || null;
                const brief = e => e && { workId: e.work_id, title: e.title, episodeNo: e.episode_no };
                series = {
                    id: sr.rows[0].series_id, title: sr.rows[0].title, status: sr.rows[0].status,
                    cadence: sr.rows[0].cadence,
                    // 翻訳版では「この言語で読める話の数」
                    episodeCount: ref.lang ? near.rows.filter(e => e.episode_no !== no).length + 1 : sr.rows[0].episode_count,
                    episodeNo: no, prev: brief(prev), next: brief(next), lang: ref.lang
                };
            }
        }

        res.json({
            success: true,
            work: {
                ...work,
                userLiked,
                series,
                // 1件だけ（＝他の版が無い）ときは出す意味がないので空にする
                versions: versions.rows.length > 1 ? versions.rows : [],
                content: undefined // Don't send full content
            }
        });
    } catch (error) {
        console.error('Get work error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * 試し読みで切り出す長さを決める。
 * ・文の終わりで切る（言語ごとの終止符を並べる。アラビア語の ؟ や 。 も含む）
 * ・段落の切れ目があればそちらを優先（読み終わりが自然になる）
 * ・原稿マーカー（[[img]] / [[table]]〜[[/table]]）の途中では切らない
 */
const SENTENCE_END_RE = /[。．.!！?？؟۔…‥](?:["'”』」）)\]]*)/g;

/**
 * 著者が指定した試し読みの割合を検算する。
 * 0（試し読みなし）も有効な値なので `|| 10` で潰さないこと。
 * 未指定(undefined/null/空)は null を返し、呼び出し側の既定に任せる
 */
function normalizePreviewPercent(value) {
    if (value === undefined || value === null || value === '') return null;
    const n = Math.round(Number(value));
    if (!Number.isFinite(n)) return null;
    return Math.min(50, Math.max(0, n));
}

function cutPreview(content, percent) {
    const text = String(content || '');
    if (!text || !(percent > 0)) return '';
    // 極端に短い作品でも「試し読みが空っぽ」にはしない（最低100文字）
    const target = Math.max(Math.min(text.length, 100), Math.floor(text.length * (percent / 100)));
    if (target >= text.length) return text;

    let cut = target;

    // 段落の切れ目（空行）が後半にあれば、そこで切る
    const para = text.lastIndexOf('\n\n', target);
    if (para > target * 0.6) {
        cut = para;
    } else {
        // 無ければ文の終わりを探す
        let last = -1;
        SENTENCE_END_RE.lastIndex = 0;
        let m;
        while ((m = SENTENCE_END_RE.exec(text)) !== null) {
            const end = m.index + m[0].length;
            if (end > target) break;
            last = end;
        }
        if (last > target * 0.6) cut = last;
    }

    let out = text.slice(0, cut);

    // 表の途中で切れた場合は、その表の手前まで戻す（閉じない[[table]]を残さない）
    const openTable = out.lastIndexOf('[[table]]');
    if (openTable > -1 && out.indexOf('[[/table]]', openTable) === -1) {
        out = out.slice(0, openTable);
    }
    // 挿絵マーカーが途中で切れた場合も落とす
    const openImg = out.lastIndexOf('[[img');
    if (openImg > -1 && out.indexOf(']]', openImg) === -1) {
        out = out.slice(0, openImg);
    }

    return out.replace(/\s+$/, '');
}

/**
 * マンガの試し読みで見せるページ数。
 * ・割合をページ数に当てる（10% × 180ページ = 18ページ）
 * ・1〜2ページでは中身が分からないので**最低3ページ**まで増やす
 * ・ただし**全ページは絶対に見せない**（最後の1ページは必ず残す）
 *   → 総1ページの作品は試し読みなし（0を返す）
 */
function previewPageCount(total, percent) {
    const n = Number(total) || 0;
    if (n <= 0 || !(percent > 0)) return 0;
    let shown = Math.ceil(n * (percent / 100));
    shown = Math.max(shown, Math.min(3, n));
    shown = Math.min(shown, n - 1);
    return Math.max(0, shown);
}

/**
 * GET /api/works/:workId/preview
 * 試し読み。ログイン不要で誰でも読める。
 *  ・文章作品: あらすじ＋本文の先頭 preview_percent ぶん
 *  ・マンガ: 先頭◯ページぶんのページ一覧（画像は /preview/pages/:pageNo/image）
 */
router.get('/:workId/preview', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT w.work_id, w.title, w.description, w.synopsis,
                    w.content, w.preview_percent, w.is_free, w.price, w.currency,
                    w.word_count, w.page_count, w.content_type, w.is_adult, w.age_rating,
                    w.language, w.original_language, w.cover_image, w.cover_image_url,
                    w.ai_text_usage,
                    COALESCE(NULLIF(w.author_name, ''), u.pen_name, NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), '')) AS author_name
             FROM works w
             JOIN users u ON w.author_id = u.user_id
             WHERE w.work_id = $1 AND w.status = 'published'`,
            [req.params.workId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Work not found' });
        }

        const work = result.rows[0];

        // 成人向けの作品は、ログイン不要で本文の一部を配らない
        // （年齢確認の仕組みがまだ無いため。一覧からも除外されている）
        if (work.is_adult || work.age_rating === '18') {
            return res.status(403).json({
                error: 'Previews are not available for age-restricted works',
                code: 'PREVIEW_AGE_RESTRICTED'
            });
        }

        // 著者が0%（試し読みなし）を選んでいる作品
        const previewPercent = work.preview_percent === null || work.preview_percent === undefined
            ? 10 : Number(work.preview_percent);
        if (!(previewPercent > 0)) {
            return res.status(403).json({
                error: 'The author has turned off previews for this work',
                code: 'PREVIEW_DISABLED'
            });
        }

        // マンガは本文ではなくページ画像。先頭◯ページぶんの一覧を返す
        if (work.content_type === 'manga') {
            const pageRows = (await db.query(
                `SELECT page_no, chapter_title FROM work_pages WHERE work_id = $1 ORDER BY page_no`,
                [req.params.workId]
            )).rows;
            const shown = previewPageCount(pageRows.length, previewPercent);
            if (!shown) {
                // ページが1枚も無い作品、または1枚しかなく全部見せることになる作品
                return res.status(400).json({
                    error: 'Preview is not available for this manga work',
                    code: 'PREVIEW_UNSUPPORTED'
                });
            }
            res.set('Cache-Control', 'no-store');
            return res.json({
                success: true,
                preview: {
                    workId: work.work_id,
                    title: work.title,
                    authorName: work.author_name || 'Unknown',
                    description: work.description,
                    synopsis: work.synopsis,
                    previewContent: '',
                    previewPercent: previewPercent,
                    contentType: 'manga',
                    totalPages: pageRows.length,
                    previewPages: shown,
                    pages: pageRows.slice(0, shown).map(r => ({
                        pageNo: r.page_no,
                        chapterTitle: r.chapter_title
                    })),
                    language: work.language,
                    originalLanguage: work.original_language,
                    coverImage: work.cover_image || work.cover_image_url || null,
                    aiTextUsage: work.ai_text_usage,
                    isFree: work.is_free,
                    price: work.price,
                    currency: work.currency,
                    hasMore: pageRows.length > shown
                }
            });
        }

        const content = work.content || '';
        const previewContent = cutPreview(content, previewPercent);

        // 国ごとに変わる情報は無いが、本文の一部を含むので中間キャッシュに残さない
        res.set('Cache-Control', 'no-store');
        res.json({
            success: true,
            preview: {
                workId: work.work_id,
                title: work.title,
                authorName: work.author_name || 'Unknown',
                description: work.description,
                synopsis: work.synopsis,
                previewContent: previewContent,
                previewPercent: previewPercent,
                totalLength: content.length,
                wordCount: work.word_count,
                pageCount: work.page_count,
                contentType: work.content_type,
                language: work.language,
                originalLanguage: work.original_language,
                coverImage: work.cover_image || work.cover_image_url || null,
                aiTextUsage: work.ai_text_usage,
                isFree: work.is_free,
                price: work.price,
                currency: work.currency,
                hasMore: content.length > previewContent.length
            }
        });
    } catch (error) {
        console.error('Get preview error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/:workId/full
 * Get full work content (requires purchase or ownership)
 */
router.get('/:workId/full', authenticate, async (req, res) => {
    try {
        // Identity must come from the verified JWT. Author IDs are public
        // (returned by GET /works), so a client-supplied userId would let
        // anyone read paid content for free.
        const userId = req.user.userId;

        // 公開停止（著者の退会=archived、規約違反の差し止め=suspended）でも、
        // 著者が削除した作品（deleted）でも、**すでに購入した人は読めるままにする**
        // （買った本を取り上げないため。2026-12-06 までは deleted だけ誰も読めなかった）。
        // 削除した作品は、購入者以外には著者本人を含めて存在しない扱い
        const result = await db.query(
            `SELECT * FROM works WHERE work_id = $1`,
            [req.params.workId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Work not found' });
        }

        const work = result.rows[0];
        const isDeleted = work.status === 'deleted';

        // Check if user is author
        if (work.author_id === userId && !isDeleted) {
            return res.json({
                success: true,
                work,
                access: 'author'
            });
        }

        // 無料作品は「公開中」の間だけ誰でも読める（取り下げ後に新規で読めるのは不適切）
        if (work.status === 'published' && (work.is_free || work.price === 0 || work.price === null)) {
            return res.json({
                success: true,
                work,
                access: 'free'
            });
        }

        // Check if user has purchased the work
        // 削除された作品を読み続けられるのは、お金を払って買った人（贈られた人を含む）だけ。
        // 無料で入手しただけの人は含めない（利用規約 第4.3条: 無料の作品は削除するとだれも読めない）
        const purchaseCheck = await db.query(
            `SELECT 1 FROM purchases
             WHERE user_id = $1 AND work_id = $2 AND payment_status = 'completed'
               AND ($3::boolean = false OR payment_method IS DISTINCT FROM 'free')`,
            [userId, req.params.workId, isDeleted]
        );
        if (purchaseCheck.rows.length > 0) {
            return res.json({
                success: true,
                work,
                access: 'purchased'
            });
        }

        // 未購入で、かつ公開されていない作品は存在を伏せる
        if (work.status !== 'published') {
            return res.status(404).json({ error: 'Work not found' });
        }

        return res.status(403).json({
            error: 'Purchase required to access full content',
            price: work.price
        });
    } catch (error) {
        console.error('Get full work error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

// ===== マンガ作品のページ画像（migration 035: work_pages） =====
// 1枚ずつアップロード（15MB制限内）。読者アクセスは/fullと同じ規則。
const MANGA_PAGES_DIR = path.join(__dirname, '..', 'uploads', 'manga-pages');
fs.mkdirSync(MANGA_PAGES_DIR, { recursive: true });

const workPageUpload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => {
            const dir = path.join(MANGA_PAGES_DIR, req.params.workId);
            fs.mkdirSync(dir, { recursive: true });
            cb(null, dir);
        },
        filename: (req, file, cb) => {
            const ext = (path.extname(file.originalname).toLowerCase() || '.jpg').replace(/[^.a-z0-9]/g, '');
            cb(null, `p${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`);
        }
    }),
    limits: { fileSize: 14 * 1024 * 1024 },
    fileFilter: (req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype))
});

/**
 * ページ閲覧の権限判定（/fullと同じ: 著者 / 無料 / 購入済み。下書きは著者のみ）
 * ＋管理者（通報の確認などで中身を見る必要がある）。
 * ページ画像は static では配信していない（server.js の PUBLIC_UPLOAD_DIRS）ので、ここが唯一の入口
 */
async function checkPageReadAccess(workId, userId, role) {
    const result = await db.query(
        `SELECT w.work_id, w.author_id, w.status, w.is_free, w.price, w.title,
                COALESCE(NULLIF(w.author_name, ''), u.pen_name, u.first_name || ' ' || u.last_name) AS author_name
         FROM works w
         LEFT JOIN users u ON u.user_id = w.author_id
         WHERE w.work_id = $1`,
        [workId]
    );
    const work = result.rows[0];
    if (!work) return { error: 404 };
    // 著者が削除した作品は、購入済みの読者だけが読める（著者本人・管理者にも出さない）
    const isDeleted = work.status === 'deleted';
    if (work.author_id === userId && !isDeleted) return { access: 'author', work };
    if (role === 'admin' && !isDeleted) return { access: 'admin', work };
    // 無料で読めるのは公開中の間だけ
    if (work.status === 'published' && (work.is_free || work.price === 0 || work.price === null)) {
        return { access: 'free', work };
    }
    // 購入済みなら公開停止後（archived/suspended）でも、削除後（deleted）でも読める（/fullと同じ規則）
    // 削除後は、無料で入手しただけの人には出さない（/full と同じ規則）
    const purchased = await db.query(
        `SELECT 1 FROM purchases WHERE user_id = $1 AND work_id = $2 AND payment_status = 'completed'
           AND ($3::boolean = false OR payment_method IS DISTINCT FROM 'free')`,
        [userId, workId, isDeleted]
    );
    if (purchased.rows.length > 0) return { access: 'purchased', work };
    if (work.status !== 'published') return { error: 404 };
    return { error: 403, price: work.price };
}

/**
 * POST /api/works/:workId/pages
 * ページ画像を1枚アップロード（著者のみ・マンガ作品のみ）。同じpage_noは置き換え
 */
router.post('/:workId/pages', authenticate, workPageUpload.single('page'), async (req, res) => {
    try {
        const work = (await db.query(
            `SELECT author_id, content_type FROM works WHERE work_id = $1 AND status != 'deleted'`,
            [req.params.workId]
        )).rows[0];
        if (!work) return res.status(404).json({ error: 'Work not found' });
        if (work.author_id !== req.user.userId) return res.status(403).json({ error: 'Not your work' });
        if (work.content_type !== 'manga') return res.status(400).json({ error: 'Not a manga work' });
        if (!req.file) return res.status(400).json({ error: 'Image file is required (jpeg/png/webp)' });

        const pageNo = parseInt(req.body.pageNo, 10);
        if (isNaN(pageNo) || pageNo < 1 || pageNo > 2000) {
            fs.unlink(req.file.path, () => {});
            return res.status(400).json({ error: 'pageNo must be 1-2000' });
        }
        const chapterTitle = (req.body.chapterTitle || '').trim().slice(0, 200) || null;

        // 同じページ番号の再アップロードは置き換え（旧ファイルも削除）
        const old = (await db.query(
            `DELETE FROM work_pages WHERE work_id = $1 AND page_no = $2 RETURNING file_name`,
            [req.params.workId, pageNo]
        )).rows[0];
        if (old) fs.unlink(path.join(MANGA_PAGES_DIR, req.params.workId, old.file_name), () => {});

        await db.query(
            `INSERT INTO work_pages (work_id, page_no, chapter_title, file_name) VALUES ($1, $2, $3, $4)`,
            [req.params.workId, pageNo, chapterTitle, req.file.filename]
        );
        res.json({ success: true, pageNo });
    } catch (error) {
        console.error('Upload work page error:', error);
        if (req.file) fs.unlink(req.file.path, () => {});
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * DELETE /api/works/:workId/pages?from=N
 * page_no >= N のページを削除（著者のみ）。差し替えでページ数が減った時の掃除用
 */
router.delete('/:workId/pages', authenticate, async (req, res) => {
    try {
        const work = (await db.query(
            `SELECT author_id FROM works WHERE work_id = $1 AND status != 'deleted'`,
            [req.params.workId]
        )).rows[0];
        if (!work) return res.status(404).json({ error: 'Work not found' });
        if (work.author_id !== req.user.userId) return res.status(403).json({ error: 'Not your work' });

        const from = parseInt(req.query.from, 10);
        if (isNaN(from) || from < 1) return res.status(400).json({ error: 'from must be >= 1' });

        const removed = (await db.query(
            `DELETE FROM work_pages WHERE work_id = $1 AND page_no >= $2 RETURNING file_name`,
            [req.params.workId, from]
        )).rows;
        for (const r of removed) {
            fs.unlink(path.join(MANGA_PAGES_DIR, req.params.workId, r.file_name), () => {});
        }
        res.json({ success: true, deleted: removed.length });
    } catch (error) {
        console.error('Delete work pages error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/:workId/pages
 * ページ一覧（番号・章タイトル）。閲覧権限が必要
 */
router.get('/:workId/pages', authenticate, async (req, res) => {
    try {
        const check = await checkPageReadAccess(req.params.workId, req.user.userId, req.user.role);
        if (check.error === 404) return res.status(404).json({ error: 'Work not found' });
        if (check.error === 403) return res.status(403).json({ error: 'Purchase required', price: check.price });

        const rows = (await db.query(
            `SELECT page_no, chapter_title FROM work_pages WHERE work_id = $1 ORDER BY page_no`,
            [req.params.workId]
        )).rows;
        res.json({
            success: true,
            access: check.access,
            title: check.work.title,
            authorName: check.work.author_name,
            totalPages: rows.length,
            pages: rows.map(r => ({ pageNo: r.page_no, chapterTitle: r.chapter_title }))
        });
    } catch (error) {
        console.error('List work pages error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/:workId/pages/:pageNo/image
 * ページ画像の本体。閲覧権限が必要
 */
router.get('/:workId/pages/:pageNo/image', authenticate, async (req, res) => {
    try {
        const check = await checkPageReadAccess(req.params.workId, req.user.userId, req.user.role);
        if (check.error === 404) return res.status(404).json({ error: 'Work not found' });
        if (check.error === 403) return res.status(403).json({ error: 'Purchase required', price: check.price });

        const pageNo = parseInt(req.params.pageNo, 10);
        const row = (await db.query(
            `SELECT file_name FROM work_pages WHERE work_id = $1 AND page_no = $2`,
            [req.params.workId, pageNo]
        )).rows[0];
        if (!row) return res.status(404).json({ error: 'Page not found' });
        const p = path.join(MANGA_PAGES_DIR, req.params.workId, row.file_name);
        if (!fs.existsSync(p)) return res.status(404).json({ error: 'Page file missing' });
        res.setHeader('Cache-Control', 'private, max-age=3600');
        res.sendFile(p);
    } catch (error) {
        console.error('Serve work page error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * GET /api/works/:workId/preview/pages/:pageNo/image
 * 試し読みのページ画像。**ログイン不要**。
 * 見せるのは先頭 previewPageCount ページぶんだけで、それ以降は 403。
 * （認証つきの /pages/:pageNo/image に「試し読みなら通す」分岐を足すのではなく、
 *   別の入口にしてある。購入者向けの経路に例外を作らないため）
 */
router.get('/:workId/preview/pages/:pageNo/image', async (req, res) => {
    try {
        const work = (await db.query(
            `SELECT content_type, preview_percent, is_adult, age_rating
               FROM works WHERE work_id = $1 AND status = 'published'`,
            [req.params.workId]
        )).rows[0];
        if (!work || work.content_type !== 'manga') {
            return res.status(404).json({ error: 'Work not found' });
        }
        if (work.is_adult || work.age_rating === '18') {
            return res.status(403).json({ error: 'Not available', code: 'PREVIEW_AGE_RESTRICTED' });
        }
        const percent = work.preview_percent === null || work.preview_percent === undefined
            ? 10 : Number(work.preview_percent);
        const pages = (await db.query(
            `SELECT page_no, file_name FROM work_pages WHERE work_id = $1 ORDER BY page_no`,
            [req.params.workId]
        )).rows;
        const shown = previewPageCount(pages.length, percent);

        const pageNo = parseInt(req.params.pageNo, 10);
        // ページ番号は連番でない場合がある（差し替え等）ので、並び順の位置で判定する
        const index = pages.findIndex(p => Number(p.page_no) === pageNo);
        if (index < 0) return res.status(404).json({ error: 'Page not found' });
        if (index >= shown) {
            return res.status(403).json({ error: 'Purchase required', code: 'PREVIEW_LIMIT' });
        }

        const p = path.join(MANGA_PAGES_DIR, req.params.workId, pages[index].file_name);
        if (!fs.existsSync(p)) return res.status(404).json({ error: 'Page file missing' });
        // 誰でも同じ画像なので共有キャッシュに置いてよい（1時間）
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.sendFile(p);
    } catch (error) {
        console.error('Serve preview page error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * POST /api/works
 * Create new work (authenticated)
 */
/**
 * 「この作品は○○の翻訳版」の指定を検証して、実際に保存する値を返す。
 *
 * - 未指定・空 → null（原作あつかい）
 * - 自分の作品でなければ 400（他人の作品の版として並んでしまうのを防ぐ）
 * - 自分自身は指せない
 * - 指定先がすでに翻訳版なら、その大元に付け替える（版の集まりが枝分かれしないように）
 */
async function resolveOriginalWork(originalWorkId, userId, selfWorkId) {
    const id = String(originalWorkId || '').trim();
    if (!id) return null;
    if (selfWorkId && id === String(selfWorkId)) {
        const err = new Error('A work cannot be a translation of itself');
        err.status = 400;
        throw err;
    }
    const found = await db.query(
        'SELECT work_id, author_id, original_work_id FROM works WHERE work_id = $1',
        [id]
    );
    const row = found.rows[0];
    if (!row || String(row.author_id) !== String(userId)) {
        const err = new Error('The original work was not found among your works');
        err.status = 400;
        throw err;
    }
    // 版を1つ選んでも、行き着く先はその本の原作。翻訳を選んでも同じ組にまとまる
    const rootId = row.original_work_id ? String(row.original_work_id) : String(row.work_id);
    // 自分の翻訳版を選ぶと、たどった先が自分自身になる。
    // そのまま通すと「自分の翻訳版」になり、版の一覧から本人が消える
    if (selfWorkId && rootId === String(selfWorkId)) {
        const err = new Error('A work cannot be a translation of itself');
        err.status = 400;
        throw err;
    }
    return rootId;
}

router.post('/', authenticate, async (req, res) => {
    try {
        const {
            title,
            authorName,
            description,
            synopsis,
            content,
            originalLanguage,
            language,
            contentType,
            genre,
            tags,
            price,
            isFree,
            coverImage,
            isAdult,
            isAiGenerated,
            aiToolsUsed,
            previewPercent,
            currency,
            status,
            aiTextUsage,
            aiCoverUsage,
            aiTranslationUsage,
            needsTranslationReview,
            ageRating,
            contentWarnings,
            originalWorkId,
            seriesId,
            episodeNo,
            publishAt
        } = req.body;

        // Whitelist currency and publish status
        const SUPPORTED_CURRENCIES = ['USD', 'JPY', 'EUR', 'GBP', 'KRW', 'CNY', 'BRL', 'SAR'];
        const workCurrency = SUPPORTED_CURRENCIES.includes((currency || '').toUpperCase())
            ? currency.toUpperCase() : 'USD';
        const workStatus = status === 'published' ? 'published' : 'draft';
        // content_type is a DB enum: only 'text' | 'manga' | 'art'
        const workContentType = ['text', 'manga', 'art'].includes(contentType) ? contentType : 'text';
        // AI disclosure levels
        const AI_LEVELS = ['none', 'assisted', 'generated', 'full_ai', 'na'];
        const aiLevel = (v) => AI_LEVELS.includes(v) ? v : 'none';
        // 'proofread'（AI校正＝自分で書き、AIで誤字や表現を直した）は本文の欄だけにある区分
        const aiText = aiTextUsage === 'proofread' ? 'proofread' : aiLevel(aiTextUsage);
        const aiCover = aiLevel(aiCoverUsage);
        const aiTranslation = aiLevel(aiTranslationUsage);
        // 対象年齢。'18'は方針上まだ受け付けない（露骨な性的描写は禁止）ため
        // 全年齢に丸める。解禁する時はここと works_age_rating_check を見直す
        const rating = normalizeAgeRating(ageRating);
        const warnings = normalizeWarnings(contentWarnings);
        // 作品ごとの著者表示名。空ならNULL＝アカウントのpen_nameを使う
        const workAuthorName = (authorName || '').trim().slice(0, 150) || null;

        // 翻訳元の指定。自分の作品だけを指せる（他人の作品にぶら下げられないように）。
        // 翻訳元がさらに翻訳版だった場合は、その大元に付け替えて版の集まりを1つに保つ
        const originalId = await resolveOriginalWork(originalWorkId, req.user.userId, null);

        // 連載の話として登録する場合の連載と話数。自分の連載だけを指せる
        const workSeriesId = (await resolveSeries(seriesId, req.user.userId)) || null;
        const workEpisodeNo = workSeriesId ? await resolveEpisodeNo(workSeriesId, episodeNo, null) : null;
        // 予約公開。状態は下書きのまま日時だけ入れておき、時刻が来たら scripts/publish-scheduled.js が公開する。
        // いますぐ公開するときは予約は意味が無いので捨てる
        const scheduledAt = workStatus === 'draft' ? (readSchedule(publishAt) || null) : null;

        // AIが主に書いた作品は、公開できる数に上限がある（config/publishLimits.js）。
        // 予約も「公開する」に数える（予約の時点で断らないと、当日になって公開されず連載が止まる）
        if (countsTowardAiLimit(scheduledAt ? 'published' : workStatus, aiText, originalId)) {
            const refused = await checkAiPublishLimit(req.user.userId, null);
            if (refused) return res.status(refused.status).json(refused.body);
        }

        // Calculate word count
        const textContent = content || '';
        const wordCount = textContent.replace(/\s+/g, ' ').trim().split(/\s+/).length;
        const pageCount = Math.ceil(wordCount / 250);

        // Resolve collaborators (editor/translator) BEFORE any write so a
        // typo'd email fails the publish cleanly with a 400
        let resolvedCollabs = [];
        try {
            resolvedCollabs = await resolveCollaborators(req.body.collaborators, req.user.userId);
        } catch (collabError) {
            const payload = collaboratorErrorResponse(collabError);
            if (payload) return res.status(400).json(payload);
            throw collabError;
        }

        // Work + collaborators must be created atomically
        const client = await db.pool.connect();
        let work;
        try {
            await client.query('BEGIN');
            const result = await client.query(
                `INSERT INTO works (
                    author_id, title, description, synopsis, content,
                    original_language, language, content_type, genre, tags,
                    price, is_free, cover_image, is_adult,
                    is_ai_generated, ai_tools_used, preview_percent,
                    word_count, page_count, currency, status,
                    ai_text_usage, ai_cover_usage, ai_translation_usage,
                    age_rating, content_warnings, author_name, original_work_id, needs_translation_review,
                    published_at, series_id, episode_no, publish_at
                 ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33)
                 RETURNING *`,
                [
                    req.user.userId,
                    title,
                    description || '',
                    synopsis || '',
                    content || '',
                    originalLanguage || 'ja',
                    language || originalLanguage || 'ja',
                    workContentType,
                    genre || 'general',
                    tags || [],
                    price || 0,
                    isFree || false,
                    coverImage || null,
                    rating === '18',   // is_adult は一覧除外に使われているので同期させる
                    isAiGenerated || (aiText !== 'none' && aiText !== 'proofread') || false,   // AI校正だけの作品は「AIが書いた」に数えない
                    aiToolsUsed || null,
                    // 0（試し読みなし）を選べるようにするため || は使わない
                    normalizePreviewPercent(previewPercent) === null ? 10 : normalizePreviewPercent(previewPercent),
                    wordCount,
                    pageCount,
                    workCurrency,
                    workStatus,
                    aiText,
                    aiCover,
                    aiTranslation,
                    rating,
                    JSON.stringify(warnings),
                    workAuthorName,
                    originalId,
                    needsTranslationReview === true,
                    // 公開した日。あとで削除しても残り、AIが主に書いた作品の上限
                    // （config/publishLimits.js）が「消して出し直す」で抜けられないようにする
                    workStatus === 'published' ? new Date() : null,
                    workSeriesId,
                    workEpisodeNo,
                    scheduledAt
                ]
            );
            work = result.rows[0];
            const newCollabs = await syncWorkCollaborators(client, work.work_id, resolvedCollabs, work, req.user.userId);
            await client.query('COMMIT');
            notifyNewCollaborators(newCollabs, work.title); // 非同期・失敗しても本処理に影響なし
        } catch (txError) {
            await client.query('ROLLBACK');
            throw txError;
        } finally {
            client.release();
        }

        // 連載の話をいま公開したなら、フォローしている人に知らせる（非同期・失敗しても本処理に影響なし）
        // （連載の話の翻訳版も、その言語を使っているフォロワーに知らせる。どちらでもなければ何もしない）
        if (work.status === 'published') announceEpisode(work.work_id);

        res.status(201).json({
            success: true,
            message: 'Work created successfully',
            work
        });
    } catch (error) {
        console.error('Create work error:', error);
        res.status(error.status || 500).json({ error: error.message, code: error.code });
    }
});

/**
 * PUT /api/works/:workId
 * Update work (authenticated, author only)
 */
router.put('/:workId', authenticate, async (req, res) => {
    try {
        // Check if user is the author
        const checkResult = await db.query(
            'SELECT author_id, status, ai_text_usage, original_work_id, series_id, episode_no, publish_at FROM works WHERE work_id = $1',
            [req.params.workId]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Work not found' });
        }

        if (checkResult.rows[0].author_id !== req.user.userId) {
            return res.status(403).json({ error: 'Not authorized to edit this work' });
        }

        const {
            title, authorName, description, synopsis, content, genre, tags,
            price, status, isFree, coverImage, isAdult,
            isAiGenerated, aiToolsUsed, previewPercent, currency,
            aiTextUsage, aiCoverUsage, aiTranslationUsage,
            needsTranslationReview,
            ageRating, contentWarnings, originalWorkId, language,
            seriesId, episodeNo, publishAt
        } = req.body;

        const SUPPORTED_CURRENCIES = ['USD', 'JPY', 'EUR', 'GBP', 'KRW', 'CNY', 'BRL', 'SAR'];
        const workCurrency = SUPPORTED_CURRENCIES.includes((currency || '').toUpperCase())
            ? currency.toUpperCase() : null;
        // 本文の言語。編集画面で選び直せる（以前は送られてきても捨てていて、
        // 言語を間違えて公開すると直す手段がなかった）。知らない値は無視＝既存のまま
        const WORK_LANGS = ['en', 'ja', 'zh', 'zh-TW', 'es', 'fr', 'de', 'ko', 'ar', 'pt', 'it'];
        const workLanguage = WORK_LANGS.includes(language) ? language : null;
        // 送られてこなければ既存値のまま（COALESCE）
        const rating = ageRating === undefined ? null : normalizeAgeRating(ageRating);
        const warnings = contentWarnings === undefined ? null : JSON.stringify(normalizeWarnings(contentWarnings));
        const AI_LEVELS = ['none', 'assisted', 'generated', 'full_ai', 'na'];
        const aiLevel = (v) => AI_LEVELS.includes(v) ? v : null; // null = keep existing
        // 'proofread'（AI校正＝自分で書き、AIで誤字や表現を直した）は本文の欄だけにある区分
        const aiText = aiTextUsage === 'proofread' ? 'proofread' : aiLevel(aiTextUsage);
        const aiCover = aiLevel(aiCoverUsage);
        const aiTranslation = aiLevel(aiTranslationUsage);
        // 著者表示名: 送られてこなければ既存のまま。空文字で送られたら「未設定に戻す」
        const workAuthorName = authorName === undefined
            ? null
            : String(authorName || '').trim().slice(0, 150);
        // 翻訳元: 送られてこなければ既存のまま。空文字なら紐づけを外す
        const originalId = originalWorkId === undefined
            ? undefined
            : await resolveOriginalWork(originalWorkId, req.user.userId, req.params.workId);

        // AIが主に書いた作品の上限（config/publishLimits.js）。
        // この編集で「数に入る作品」に変わるときだけ確かめる（すでに数に入っている作品の手直しは止めない）
        const before = checkResult.rows[0];
        const afterStatus = status || before.status;

        // 連載と話数。送られてこなければ今のまま、空で送られたら連載から外す
        const seriesNew = await resolveSeries(seriesId, req.user.userId);
        const afterSeries = seriesNew === undefined ? before.series_id : seriesNew;
        let episodeNew;   // undefined = 今のまま
        if (!afterSeries) {
            if (before.episode_no !== null) episodeNew = null;
        } else if (episodeNo !== undefined && episodeNo !== null && episodeNo !== '') {
            episodeNew = await resolveEpisodeNo(afterSeries, episodeNo, req.params.workId);
        } else if (afterSeries !== before.series_id || before.episode_no === null) {
            // 連載に入れた（または移した）のに話数の指定が無いときは、最後の話の次にする
            episodeNew = await resolveEpisodeNo(afterSeries, undefined, req.params.workId);
        }

        // 予約公開。下書きの間だけ意味がある。公開中・公開する編集では予約を消す。
        // 送られてこなければ今のまま、空で送られたら予約を取り消す
        const scheduleNew = afterStatus === 'draft' ? readSchedule(publishAt) : null;
        const afterSchedule = scheduleNew === undefined ? before.publish_at : scheduleNew;

        {
            const afterAi = aiText || before.ai_text_usage;
            const afterOriginal = originalId === undefined ? before.original_work_id : originalId;
            // 予約も「公開する」に数える（予約の時点で断る。登録のときと同じ）
            const effective = (st, scheduled) => (st === 'draft' && scheduled) ? 'published' : st;
            if (countsTowardAiLimit(effective(afterStatus, afterSchedule), afterAi, afterOriginal)
                && !countsTowardAiLimit(effective(before.status, before.publish_at), before.ai_text_usage, before.original_work_id)) {
                const refused = await checkAiPublishLimit(req.user.userId, req.params.workId);
                if (refused) return res.status(refused.status).json(refused.body);
            }
        }

        // Calculate word count if content changed
        let wordCount = null;
        let pageCount = null;
        if (content) {
            wordCount = content.replace(/\s+/g, ' ').trim().split(/\s+/).length;
            pageCount = Math.ceil(wordCount / 250);
        }

        const result = await db.query(
            `UPDATE works
             SET title = COALESCE($1, title),
                 description = COALESCE($2, description),
                 synopsis = COALESCE($3, synopsis),
                 content = COALESCE($4, content),
                 genre = COALESCE($5, genre),
                 tags = COALESCE($6, tags),
                 price = COALESCE($7, price),
                 status = COALESCE($8, status),
                 is_free = COALESCE($9, is_free),
                 cover_image = COALESCE($10, cover_image),
                 is_ai_generated = COALESCE($12, is_ai_generated),
                 ai_tools_used = COALESCE($13, ai_tools_used),
                 preview_percent = COALESCE($14, preview_percent),
                 word_count = COALESCE($15, word_count),
                 page_count = COALESCE($16, page_count),
                 currency = COALESCE($18, currency),
                 ai_text_usage = COALESCE($19, ai_text_usage),
                 ai_cover_usage = COALESCE($20, ai_cover_usage),
                 ai_translation_usage = COALESCE($21, ai_translation_usage),
                 age_rating = COALESCE($22, age_rating),
                 content_warnings = COALESCE($23::jsonb, content_warnings),
                 author_name = COALESCE($24, author_name),
                 needs_translation_review = COALESCE($27::boolean, needs_translation_review),
                 -- 投稿画面は original_language にも同じ値を入れている。そろっている間は一緒に動かす
                 -- （AI翻訳などで別の値が入っている版の original_language は触らない）。
                 -- 右辺の language は更新前の値
                 original_language = CASE WHEN $28::text IS NOT NULL AND (language IS NULL OR original_language = language)
                                          THEN $28 ELSE original_language END,
                 language = COALESCE($28, language),
                 -- 紐づけは「外す」操作もあるためCOALESCEでは扱えない。
                 -- $25 が真のときだけ $26 の値（NULL可）で置き換える
                 original_work_id = CASE WHEN $25::boolean THEN $26::uuid ELSE original_work_id END,
                 -- 連載・話数・予約日時も「外す／取り消す」があるので同じ書き方
                 series_id = CASE WHEN $29::boolean THEN $30::uuid ELSE series_id END,
                 episode_no = CASE WHEN $31::boolean THEN $32::int ELSE episode_no END,
                 publish_at = CASE WHEN $33::boolean THEN $34::timestamptz ELSE publish_at END,
                 is_adult = CASE WHEN $22 IS NULL THEN COALESCE($11, is_adult) ELSE ($22 = '18') END,
                 updated_at = CURRENT_TIMESTAMP,
                 published_at = CASE
                     WHEN $8 = 'published' AND published_at IS NULL THEN CURRENT_TIMESTAMP
                     ELSE published_at
                 END
             WHERE work_id = $17
             RETURNING *`,
            [
                title, description, synopsis, content, genre, tags,
                price, status, isFree, coverImage, isAdult,
                isAiGenerated, aiToolsUsed, normalizePreviewPercent(previewPercent),
                wordCount, pageCount, req.params.workId, workCurrency,
                aiText, aiCover, aiTranslation, rating, warnings, workAuthorName,
                originalId !== undefined, originalId === undefined ? null : originalId,
                needsTranslationReview === undefined ? null : (needsTranslationReview === true),
                workLanguage,
                seriesNew !== undefined, seriesNew === undefined ? null : seriesNew,
                episodeNew !== undefined, episodeNew === undefined ? null : episodeNew,
                scheduleNew !== undefined, scheduleNew === undefined ? null : scheduleNew
            ]
        );

        // 連載の話がこの編集で公開されたなら、フォローしている人に知らせる
        // （すでに知らせた話は announceEpisode が飛ばす。非同期・失敗しても本処理に影響なし）
        if (result.rows[0] && result.rows[0].status === 'published') {
            announceEpisode(req.params.workId);
        }

        // Sync collaborators only when the client sent the field
        // (older clients that omit it keep the existing collaborators)
        if (Object.prototype.hasOwnProperty.call(req.body, 'collaborators')) {
            let resolvedCollabs;
            try {
                resolvedCollabs = await resolveCollaborators(req.body.collaborators, req.user.userId);
            } catch (collabError) {
                const payload = collaboratorErrorResponse(collabError);
                if (payload) return res.status(400).json(payload);
                throw collabError;
            }
            const client = await db.pool.connect();
            try {
                await client.query('BEGIN');
                const newCollabs = await syncWorkCollaborators(client, req.params.workId, resolvedCollabs, result.rows[0], req.user.userId);
                await client.query('COMMIT');
                notifyNewCollaborators(newCollabs, result.rows[0].title); // 非同期・失敗しても本処理に影響なし
            } catch (txError) {
                await client.query('ROLLBACK');
                throw txError;
            } finally {
                client.release();
            }
        }

        res.json({
            success: true,
            message: 'Work updated successfully',
            work: result.rows[0]
        });
    } catch (error) {
        console.error('Update work error:', error);
        // 翻訳元の指定が不正な場合など、原因が利用者側にあるものは400で返す
        res.status(error.status || 500).json({ error: error.message, code: error.code });
    }
});

/**
 * DELETE /api/works/:workId
 * Delete work (authenticated, author only)
 */
router.delete('/:workId', authenticate, async (req, res) => {
    try {
        // Check if user is the author
        const checkResult = await db.query(
            'SELECT author_id FROM works WHERE work_id = $1',
            [req.params.workId]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({ error: 'Work not found' });
        }

        if (checkResult.rows[0].author_id !== req.user.userId) {
            return res.status(403).json({ error: 'Not authorized to delete this work' });
        }

        // 翻訳者・編集者が参加している作品は、著者だけの判断ではすぐに消せない（規約 第4.3条）。
        //   翻訳者が訳した翻訳版 … 翻訳者の同意があるときだけ
        //   編集者が参加した作品 … 編集者の同意があるとき、または公開から1年後に30日前の通知
        // 同意や通知の確認は運営が手で行う（まだ仕組みを作っていない）ので、ここでは止めて案内だけ返す。
        // 以前は確認なしで消せて、相手の取り分が黙って止まった
        const collaborators = await db.query(
            `SELECT DISTINCT role FROM work_collaborators
             WHERE work_id = $1 AND status = 'active' AND user_id <> $2`,
            [req.params.workId, req.user.userId]
        );
        if (collaborators.rows.length > 0) {
            return res.status(409).json({
                code: 'HAS_COLLABORATORS',
                roles: collaborators.rows.map(r => r.role),
                error: 'This work has a translator or editor, so it cannot be deleted right away. Please contact us through the contact form.'
            });
        }

        // Soft delete (change status to deleted)
        await db.query(
            `UPDATE works SET status = 'deleted', updated_at = CURRENT_TIMESTAMP,
                    deleted_at = COALESCE(deleted_at, CURRENT_TIMESTAMP)
             WHERE work_id = $1`,
            [req.params.workId]
        );

        res.json({
            success: true,
            message: 'Work deleted successfully'
        });
    } catch (error) {
        console.error('Delete work error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

/**
 * 読んでいた場所（端末をまたいで引き継ぐ）
 *
 * 覚えるのは段落の番号。ページ番号は文字サイズや画面の大きさで変わるので、
 * 別の端末では別の場所を指してしまう。
 */
router.get('/:workId/position', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT block_index, page, percent, updated_at
             FROM reading_positions WHERE user_id = $1 AND work_id = $2`,
            [req.user.userId, req.params.workId]
        );
        const row = result.rows[0];
        res.json({
            success: true,
            position: row ? {
                blockIndex: row.block_index,
                page: row.page,
                percent: row.percent,
                updatedAt: row.updated_at
            } : null
        });
    } catch (error) {
        console.error('Get reading position error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

router.put('/:workId/position', authenticate, async (req, res) => {
    try {
        const { blockIndex, page, percent } = req.body;
        const num = (v, max) => {
            const n = parseInt(v, 10);
            return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
        };
        await db.query(
            `INSERT INTO reading_positions (user_id, work_id, block_index, page, percent, updated_at)
             VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
             ON CONFLICT (user_id, work_id) DO UPDATE
               SET block_index = EXCLUDED.block_index,
                   page = EXCLUDED.page,
                   percent = EXCLUDED.percent,
                   updated_at = CURRENT_TIMESTAMP`,
            [req.user.userId, req.params.workId,
             num(blockIndex, 2000000), num(page, 1000000), num(percent, 100)]
        );
        res.json({ success: true });
    } catch (error) {
        console.error('Save reading position error:', error);
        res.status(500).json({ error: require('../utils/internalError')(error) });
    }
});

module.exports = router;