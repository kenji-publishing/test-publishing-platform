/**
 * 連載（シリーズ）
 * 画面: pages/series.html（読者が見る連載のページ）・pages/my-series.html（作家の管理）
 *
 * 連載は入れ物で、各話は works の行（works.series_id / episode_no）。
 * 各話の登録・編集・予約・購入は works.js と payments.js のまま。ここは入れ物とフォローだけを扱う。
 *
 * 「だれの操作か」は必ず req.user.userId から取る。
 */

const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const internalError = require('../utils/internalError');
const { UUID_RE } = require('../services/seriesService');

const MAX_SERIES_PER_USER = 50;
const CADENCES = ['daily', 'every2days', 'weekly', 'biweekly', 'monthly', 'quarterly', 'irregular'];
const STATUSES = ['ongoing', 'hiatus', 'completed'];
const LANGS = ['en', 'ja', 'zh', 'zh-TW', 'es', 'fr', 'de', 'ko', 'ar', 'pt', 'it'];
const COVER_RE = /^\/uploads\/covers\/[A-Za-z0-9._-]+$/;

const AUTHOR_NAME_SQL = `COALESCE(u.pen_name, NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), ''))`;

// 受け取った値を確かめて、保存する値にそろえる。partial=true は編集（送られた項目だけ）
function readBody(body, partial) {
    const out = {};
    if (!partial || body.title !== undefined) {
        const title = typeof body.title === 'string' ? body.title.trim().slice(0, 300) : '';
        if (!title) return { error: 'Title is required', code: 'SERIES_TITLE_REQUIRED' };
        out.title = title;
    }
    if (!partial || body.description !== undefined) {
        out.description = typeof body.description === 'string' ? body.description.trim().slice(0, 5000) : '';
    }
    if (body.coverImage !== undefined) {
        // 表紙は /api/works/upload-cover が返した場所だけを受け付ける（外のURLを置かせない）
        out.cover_image = (typeof body.coverImage === 'string' && COVER_RE.test(body.coverImage)) ? body.coverImage : null;
    }
    if (!partial || body.language !== undefined) {
        out.language = LANGS.includes(body.language) ? body.language : 'ja';
    }
    if (!partial || body.cadence !== undefined) {
        out.cadence = CADENCES.includes(body.cadence) ? body.cadence : 'irregular';
    }
    if (!partial || body.status !== undefined) {
        out.status = STATUSES.includes(body.status) ? body.status : 'ongoing';
    }
    if (body.nextEpisodeAt !== undefined) {
        // 「次回の予定」は約束の目安。空なら消す。過去の日時は意味が無いので消す
        const d = body.nextEpisodeAt ? new Date(body.nextEpisodeAt) : null;
        out.next_episode_at = (d && !isNaN(d.getTime()) && d.getTime() > Date.now()) ? d : null;
    }
    return out;
}

function toSeries(r) {
    return {
        id: r.series_id, title: r.title, description: r.description, coverImage: r.cover_image,
        language: r.language, cadence: r.cadence, status: r.status,
        // 予約済みの話があればその日時、無ければ作家が手で入れた予定（過ぎていれば出さない）
        nextEpisodeAt: r.next_scheduled_at || (r.next_episode_at && new Date(r.next_episode_at) > new Date() ? r.next_episode_at : null),
        nextIsScheduled: !!r.next_scheduled_at,
        manualNextEpisodeAt: r.next_episode_at || null,
        createdAt: r.created_at, updatedAt: r.updated_at
    };
}

const NEXT_SCHEDULED_SQL = `(SELECT MIN(w.publish_at) FROM works w
      WHERE w.series_id = s.series_id AND w.status = 'draft' AND w.publish_at > NOW())`;

/**
 * GET /api/series/mine — 自分の連載の一覧（話の数つき）
 */
router.get('/mine', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT s.*, ${NEXT_SCHEDULED_SQL} AS next_scheduled_at,
                    (SELECT COUNT(*)::int FROM works w WHERE w.series_id = s.series_id AND w.status = 'published') AS published_count,
                    (SELECT COUNT(*)::int FROM works w WHERE w.series_id = s.series_id AND w.status = 'draft' AND w.publish_at IS NOT NULL) AS scheduled_count,
                    (SELECT COUNT(*)::int FROM works w WHERE w.series_id = s.series_id AND w.status = 'draft' AND w.publish_at IS NULL) AS draft_count,
                    (SELECT COUNT(*)::int FROM series_follows f WHERE f.series_id = s.series_id) AS follower_count
               FROM series s WHERE s.author_id = $1
              ORDER BY s.updated_at DESC`,
            [req.user.userId]);
        res.json({
            series: result.rows.map(r => Object.assign(toSeries(r), {
                publishedCount: r.published_count, scheduledCount: r.scheduled_count,
                draftCount: r.draft_count, followerCount: r.follower_count
            })),
            limit: MAX_SERIES_PER_USER
        });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * GET /api/series/mine/:id — 自分の連載1つ（下書き・予約中の話も含む）
 */
router.get('/mine/:id', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    try {
        const s = await db.query(
            `SELECT s.*, ${NEXT_SCHEDULED_SQL} AS next_scheduled_at,
                    (SELECT COUNT(*)::int FROM series_follows f WHERE f.series_id = s.series_id) AS follower_count
               FROM series s WHERE s.series_id = $1 AND s.author_id = $2`,
            [req.params.id, req.user.userId]);
        if (s.rows.length === 0) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
        const eps = await db.query(
            `SELECT work_id, title, episode_no, status, publish_at, published_at, price, currency, is_free,
                    content_type, word_count, updated_at
               FROM works
              WHERE series_id = $1 AND author_id = $2 AND status IN ('draft', 'published')
              ORDER BY episode_no NULLS LAST, created_at`,
            [req.params.id, req.user.userId]);
        const trs = await db.query(
            'SELECT language, title, description FROM series_translations WHERE series_id = $1 ORDER BY language',
            [req.params.id]);
        res.json({
            series: Object.assign(toSeries(s.rows[0]), { followerCount: s.rows[0].follower_count }),
            // ほかの言語の題名とあらすじ（作家が登録したもの）
            translations: trs.rows,
            episodes: eps.rows.map(e => ({
                workId: e.work_id, title: e.title, episodeNo: e.episode_no,
                // 画面に出す状態: published=公開中 / scheduled=予約中 / draft=下書き
                state: e.status === 'published' ? 'published' : (e.publish_at ? 'scheduled' : 'draft'),
                publishAt: e.publish_at, publishedAt: e.published_at,
                price: e.price, currency: e.currency, isFree: e.is_free,
                contentType: e.content_type, wordCount: e.word_count, updatedAt: e.updated_at
            }))
        });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * GET /api/series/following — 自分がフォローしている連載
 */
router.get('/following', authenticate, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT s.*, ${NEXT_SCHEDULED_SQL} AS next_scheduled_at, f.email_enabled,
                    ${AUTHOR_NAME_SQL} AS author_name,
                    -- 読者の画面の言語（?lang=）の題名が登録されていれば、それを出す
                    (SELECT st.title FROM series_translations st
                      WHERE st.series_id = s.series_id AND LOWER(st.language) = LOWER($2)) AS local_title,
                    (SELECT COUNT(*)::int FROM works w WHERE w.series_id = s.series_id AND w.status = 'published') AS published_count,
                    (SELECT MAX(w.published_at) FROM works w WHERE w.series_id = s.series_id AND w.status = 'published') AS last_published_at,
                    (SELECT COALESCE(w.cover_image, w.cover_image_url) FROM works w
                      WHERE w.series_id = s.series_id AND w.status = 'published'
                      ORDER BY w.episode_no NULLS LAST, w.published_at LIMIT 1) AS first_cover
               FROM series_follows f
               JOIN series s ON s.series_id = f.series_id
               JOIN users u ON u.user_id = s.author_id
              WHERE f.user_id = $1 AND u.account_status = 'active'
              ORDER BY last_published_at DESC NULLS LAST`,
            [req.user.userId, typeof req.query.lang === 'string' ? req.query.lang.slice(0, 10) : '']);
        res.json({
            series: result.rows.map(r => Object.assign(toSeries(r), {
                authorName: r.author_name, publishedCount: r.published_count,
                lastPublishedAt: r.last_published_at, emailEnabled: r.email_enabled,
                coverImage: r.cover_image || r.first_cover || null,
                title: r.local_title || r.title
            }))
        });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * POST /api/series — 連載を作る
 */
router.post('/', authenticate, async (req, res) => {
    const d = readBody(req.body || {}, false);
    if (d.error) return res.status(400).json(d);
    try {
        // 件数の確認と追加を1文で行う（同時に2回押されても上限を超えない）
        const result = await db.query(
            `INSERT INTO series (author_id, title, description, cover_image, language, cadence, status, next_episode_at)
             SELECT $1, $2, $3, $4, $5, $6, $7, $8
              WHERE (SELECT COUNT(*) FROM series WHERE author_id = $1) < $9
             RETURNING *`,
            [req.user.userId, d.title, d.description, d.cover_image || null, d.language, d.cadence, d.status,
             d.next_episode_at || null, MAX_SERIES_PER_USER]);
        if (result.rows.length === 0) {
            return res.status(409).json({ error: 'Series limit reached', code: 'SERIES_LIMIT', limit: MAX_SERIES_PER_USER });
        }
        res.status(201).json({ series: toSeries(result.rows[0]) });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * PUT /api/series/:id — 連載の内容を直す（送られた項目だけ）
 */
router.put('/:id', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    const d = readBody(req.body || {}, true);
    if (d.error) return res.status(400).json(d);
    try {
        // 列の名前は readBody が決めたものだけ（利用者の入力は列名にならない）
        const cols = Object.keys(d);
        const sets = cols.map((c, i) => `${c} = $${i + 1}`).concat('updated_at = NOW()');
        const params = cols.map(c => d[c]).concat([req.params.id, req.user.userId]);
        const result = await db.query(
            `UPDATE series SET ${sets.join(', ')}
              WHERE series_id = $${cols.length + 1} AND author_id = $${cols.length + 2}
             RETURNING *`, params);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
        res.json({ series: toSeries(result.rows[0]) });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * DELETE /api/series/:id — 連載（入れ物）を消す。
 * 話は消さない。連載から外れて、単独の作品として残る
 * （買った読者が読み続けられる決まりを、ここで破らないため）。
 */
router.delete('/:id', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    const client = await db.pool.connect();
    try {
        await client.query('BEGIN');
        const own = await client.query(
            'SELECT 1 FROM series WHERE series_id = $1 AND author_id = $2 FOR UPDATE',
            [req.params.id, req.user.userId]);
        if (own.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
        }
        const detached = await client.query(
            'UPDATE works SET series_id = NULL, episode_no = NULL WHERE series_id = $1', [req.params.id]);
        await client.query('DELETE FROM series WHERE series_id = $1', [req.params.id]);   // フォローは CASCADE で消える
        await client.query('COMMIT');
        res.json({ success: true, detachedEpisodes: detached.rowCount });
    } catch (error) {
        await client.query('ROLLBACK');
        res.status(500).json({ error: internalError(error) });
    } finally {
        client.release();
    }
});

/**
 * PUT /api/series/:id/translations/:lang — 連載の題名とあらすじを、ほかの言語で登録する（作家だけ）
 * body: { title, description }
 * 話の本文の翻訳（各話の翻訳版）とは別。その言語で連載を見る読者に、この題名とあらすじが出る
 */
router.put('/:id/translations/:lang', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    const lang = LANGS.find(l => l.toLowerCase() === String(req.params.lang).toLowerCase());
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 300) : '';
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 5000) : '';
    if (!title) return res.status(400).json({ error: 'Title is required', code: 'SERIES_TITLE_REQUIRED' });
    try {
        const s = await db.query('SELECT language FROM series WHERE series_id = $1 AND author_id = $2', [req.params.id, req.user.userId]);
        if (s.rows.length === 0) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
        // 連載そのものの言語は、連載の編集で直す（ここに同じ言語を入れると、どちらが出るのか分からなくなる）
        if (!lang || lang === s.rows[0].language) return res.status(400).json({ error: 'Invalid language', code: 'SERIES_LANG_INVALID' });
        await db.query(
            `INSERT INTO series_translations (series_id, language, title, description) VALUES ($1, $2, $3, $4)
             ON CONFLICT (series_id, language) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, updated_at = NOW()`,
            [req.params.id, lang, title, description]);
        res.json({ translation: { language: lang, title, description } });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * DELETE /api/series/:id/translations/:lang — 登録した題名とあらすじを消す（作家だけ）
 */
router.delete('/:id/translations/:lang', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    try {
        const r = await db.query(
            `DELETE FROM series_translations st USING series s
              WHERE st.series_id = s.series_id AND s.series_id = $1 AND s.author_id = $2 AND LOWER(st.language) = LOWER($3)`,
            [req.params.id, req.user.userId, String(req.params.lang).slice(0, 10)]);
        res.json({ success: true, removed: r.rowCount });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * GET /api/series/ref/:workId — この作品がどの連載の第何話か（だれでも見られる・公開中の作品だけ）
 * 連載の話の翻訳版は連載に入っていないので、原作の話を通して答える（lang に翻訳版の言語が入る）。
 * リーダーが「次の話」を出すのに使う。作品ページのAPIは閲覧数を数えるので、それとは別にしてある。
 */
router.get('/ref/:workId', async (req, res) => {
    if (!UUID_RE.test(req.params.workId)) return res.json({ seriesId: null });
    try {
        const r = await db.query(
            `SELECT w.series_id, w.episode_no, w.language, o.series_id AS o_series_id, o.episode_no AS o_episode_no
               FROM works w
               LEFT JOIN works o ON o.work_id = w.original_work_id AND o.status = 'published' AND o.series_id IS NOT NULL
              WHERE w.work_id = $1 AND w.status = 'published'`, [req.params.workId]);
        const w = r.rows[0];
        if (!w || (!w.series_id && !w.o_series_id)) return res.json({ seriesId: null });
        if (w.series_id) return res.json({ seriesId: w.series_id, episodeNo: w.episode_no, lang: null });
        res.json({ seriesId: w.o_series_id, episodeNo: w.o_episode_no, lang: w.language || null });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * GET /api/series/:id — 連載のページ（だれでも見られる）。公開中の話だけを返す
 */
router.get('/:id', async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    try {
        const s = await db.query(
            `SELECT s.*, ${NEXT_SCHEDULED_SQL} AS next_scheduled_at,
                    ${AUTHOR_NAME_SQL} AS author_name,
                    (SELECT COUNT(*)::int FROM series_follows f WHERE f.series_id = s.series_id) AS follower_count
               FROM series s JOIN users u ON u.user_id = s.author_id
              WHERE s.series_id = $1 AND u.account_status = 'active'`,
            [req.params.id]);
        if (s.rows.length === 0) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
        const eps = await db.query(
            `SELECT w.work_id, w.title, w.episode_no, w.published_at, w.price, w.currency, w.is_free,
                    w.content_type, w.word_count, w.cover_image, w.cover_image_url, w.preview_percent,
                    NULLIF(w.author_name, '') AS work_author_name
               FROM works w
              WHERE w.series_id = $1 AND w.status = 'published'
                AND (w.is_adult = FALSE OR w.is_adult IS NULL)
              ORDER BY w.episode_no NULLS LAST, w.published_at`,
            [req.params.id]);
        const row = s.rows[0];
        // 作品ごとの著者表示名（ペンネーム）が付いていれば、連載の著者名にもそれを使う
        const penName = (eps.rows.find(e => e.work_author_name) || {}).work_author_name;

        // ---- 翻訳版 ----
        // 翻訳版は「原作の話」にひも付いた別の作品（works.original_work_id）。連載には入れず、ここで言語ごとにまとめて見せる。
        // ?lang=xx を付けると、その言語の翻訳版がある話は翻訳版に差し替える（無い話は原作のまま originalOnly: true）
        const epIds = eps.rows.map(e => e.work_id);
        const langRows = epIds.length === 0 ? { rows: [] } : await db.query(
            `SELECT t.language, COUNT(DISTINCT t.original_work_id)::int AS n
               FROM works t
              WHERE t.original_work_id = ANY($1::uuid[]) AND t.status = 'published'
                AND t.language IS NOT NULL AND t.language <> $2
              GROUP BY t.language ORDER BY n DESC, t.language`,
            [epIds, row.language || '']);
        const languages = [{ language: row.language, count: eps.rows.length, original: true }]
            .concat(langRows.rows.map(l => ({ language: l.language, count: l.n, original: false })));
        const wanted = typeof req.query.lang === 'string' ? req.query.lang : '';
        const viewLang = (langRows.rows.find(l => l.language.toLowerCase() === wanted.toLowerCase()) || {}).language || null;
        const translated = {};
        if (viewLang) {
            const tr = await db.query(
                `SELECT DISTINCT ON (t.original_work_id) t.original_work_id, t.work_id, t.title, t.published_at,
                        t.price, t.currency, t.is_free, t.content_type, t.word_count,
                        t.cover_image, t.cover_image_url, t.preview_percent
                   FROM works t
                  WHERE t.original_work_id = ANY($1::uuid[]) AND t.status = 'published' AND t.language = $2
                  ORDER BY t.original_work_id, t.published_at`,
                [epIds, viewLang]);
            tr.rows.forEach(t => { translated[t.original_work_id] = t; });
        }
        // 題名とあらすじ: その言語のものが登録されていれば差し替える（翻訳版の話が無くても、題名だけは読者の言語で出す）。
        // 原文の言語を名指しされたとき（?lang=ja）は原文のまま
        const titleLang = viewLang || (wanted && wanted.toLowerCase() !== String(row.language || '').toLowerCase() ? wanted.slice(0, 10) : null);
        const local = titleLang ? (await db.query(
            'SELECT title, description FROM series_translations WHERE series_id = $1 AND LOWER(language) = LOWER($2)',
            [req.params.id, titleLang])).rows[0] : null;
        const episodeRows = eps.rows.map(e => {
            const t = translated[e.work_id];
            if (t) return Object.assign({}, t, { episode_no: e.episode_no, original_id: e.work_id });
            return Object.assign({}, e, { original_only: !!viewLang });
        });
        res.json({
            series: Object.assign(toSeries(row), {
                authorId: row.author_id,
                authorName: penName || row.author_name,
                followerCount: row.follower_count,
                manualNextEpisodeAt: undefined,
                viewLanguage: viewLang || row.language,
                title: local ? local.title : row.title,
                description: local && local.description ? local.description : row.description,
                originalTitle: local ? row.title : undefined
            }),
            languages,
            episodes: episodeRows.map(e => ({
                workId: e.work_id, title: e.title, episodeNo: e.episode_no, publishedAt: e.published_at,
                originalWorkId: e.original_id || undefined, originalOnly: e.original_only || undefined,
                price: e.price, currency: e.currency,
                isFree: !!(e.is_free || e.price === null || Number(e.price) === 0),
                contentType: e.content_type, wordCount: e.word_count,
                coverImage: e.cover_image || e.cover_image_url || null,
                previewPercent: e.preview_percent
            }))
        });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * GET /api/series/:id/me — ログインしている人から見た状態
 * （フォローしているか・どの話を持っているか・自分の連載か）
 */
router.get('/:id/me', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    try {
        const s = await db.query('SELECT author_id FROM series WHERE series_id = $1', [req.params.id]);
        if (s.rows.length === 0) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
        const f = await db.query(
            'SELECT email_enabled FROM series_follows WHERE series_id = $1 AND user_id = $2',
            [req.params.id, req.user.userId]);
        const owned = await db.query(
            `SELECT DISTINCT p.work_id FROM purchases p JOIN works w ON w.work_id = p.work_id
              WHERE p.user_id = $1 AND p.payment_status = 'completed'
                AND (w.series_id = $2
                     OR w.original_work_id IN (SELECT e.work_id FROM works e WHERE e.series_id = $2))`,
            [req.user.userId, req.params.id]);
        res.json({
            isAuthor: s.rows[0].author_id === req.user.userId,
            following: f.rows.length > 0,
            emailEnabled: f.rows.length > 0 && f.rows[0].email_enabled,
            ownedWorkIds: owned.rows.map(r => r.work_id)
        });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * POST /api/series/:id/follow — フォローする／メールで受け取るかを変える
 * body: { email: true|false }
 */
router.post('/:id/follow', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    try {
        const s = await db.query('SELECT 1 FROM series WHERE series_id = $1', [req.params.id]);
        if (s.rows.length === 0) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
        const email = (req.body || {}).email === true;
        await db.query(
            `INSERT INTO series_follows (series_id, user_id, email_enabled) VALUES ($1, $2, $3)
             ON CONFLICT (series_id, user_id) DO UPDATE SET email_enabled = EXCLUDED.email_enabled`,
            [req.params.id, req.user.userId, email]);
        const n = await db.query('SELECT COUNT(*)::int AS n FROM series_follows WHERE series_id = $1', [req.params.id]);
        res.json({ following: true, emailEnabled: email, followerCount: n.rows[0].n });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * DELETE /api/series/:id/follow — フォローをやめる
 */
router.delete('/:id/follow', authenticate, async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Series not found', code: 'SERIES_NOT_FOUND' });
    try {
        await db.query('DELETE FROM series_follows WHERE series_id = $1 AND user_id = $2',
            [req.params.id, req.user.userId]);
        const n = await db.query('SELECT COUNT(*)::int AS n FROM series_follows WHERE series_id = $1', [req.params.id]);
        res.json({ following: false, emailEnabled: false, followerCount: n.rows[0].n });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

module.exports = router;
