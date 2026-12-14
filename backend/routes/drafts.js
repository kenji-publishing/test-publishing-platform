/**
 * 下書き（書きかけの原稿）の保存
 * 画面: pages/editor.html（書く）・pages/my-works.html（一覧）
 *
 * 下書きは本人だけのもの。どの操作も req.user.userId で絞り込む
 * （本文やURLの userId は見ない）。他人の下書きは「無い」と同じ 404 を返す。
 */

const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const internalError = require('../utils/internalError');

// 1人が持てる下書きの数と、1件の大きさ（HTMLの文字数）。
// 100万文字は長編小説の数倍。express.json の上限（15MB）より十分小さい。
const MAX_DRAFTS_PER_USER = 100;
const MAX_HTML_CHARS = 1000000;
const MAX_TITLE_CHARS = 300;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.use(authenticate);

// HTMLから文字だけを取り出す（文字数と一覧に出す冒頭のため。表示には使わない）
function plainText(html) {
    return String(html || '')
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
        .replace(/<(br|\/p|\/div|\/h[1-6]|\/li|\/blockquote)[^>]*>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
}

// 受け取った title / html を確かめて、保存する値にそろえる
function readBody(body) {
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, MAX_TITLE_CHARS) : '';
    const html = typeof body.html === 'string' ? body.html : '';
    if (html.length > MAX_HTML_CHARS) return { error: 'Draft is too long', code: 'DRAFT_TOO_LONG' };
    const text = plainText(html);
    return {
        title,
        html,
        charCount: text.replace(/\s/g, '').length,
        excerpt: text.replace(/\s+/g, ' ').trim().slice(0, 120)
    };
}

function toListItem(r) {
    return { id: r.draft_id, title: r.title, charCount: r.char_count, excerpt: r.excerpt,
             createdAt: r.created_at, updatedAt: r.updated_at };
}

/**
 * GET /api/drafts — 自分の下書きの一覧（本文は含めない）
 */
router.get('/', async (req, res) => {
    try {
        const result = await db.query(
            `SELECT draft_id, title, char_count, excerpt, created_at, updated_at
               FROM manuscript_drafts WHERE user_id = $1
              ORDER BY updated_at DESC`,
            [req.user.userId]);
        res.json({ drafts: result.rows.map(toListItem), limit: MAX_DRAFTS_PER_USER });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * GET /api/drafts/:id — 下書き1件（本文つき）
 */
router.get('/:id', async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Draft not found' });
    try {
        const result = await db.query(
            `SELECT draft_id, title, content_html, char_count, excerpt, created_at, updated_at
               FROM manuscript_drafts WHERE draft_id = $1 AND user_id = $2`,
            [req.params.id, req.user.userId]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Draft not found' });
        const r = result.rows[0];
        res.json({ draft: Object.assign(toListItem(r), { html: r.content_html }) });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * POST /api/drafts — 新しい下書きを作る
 */
router.post('/', async (req, res) => {
    const d = readBody(req.body || {});
    if (d.error) return res.status(413).json(d);
    try {
        // 件数の確認と追加を1文で行う（同時に2回押されても上限を超えない）
        const result = await db.query(
            `INSERT INTO manuscript_drafts (user_id, title, content_html, char_count, excerpt)
             SELECT $1, $2, $3, $4, $5
              WHERE (SELECT COUNT(*) FROM manuscript_drafts WHERE user_id = $1) < $6
             RETURNING draft_id, title, char_count, excerpt, created_at, updated_at`,
            [req.user.userId, d.title, d.html, d.charCount, d.excerpt, MAX_DRAFTS_PER_USER]);
        if (result.rows.length === 0) {
            return res.status(409).json({ error: 'Draft limit reached', code: 'DRAFT_LIMIT', limit: MAX_DRAFTS_PER_USER });
        }
        res.status(201).json({ draft: toListItem(result.rows[0]) });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * PUT /api/drafts/:id — 上書き保存
 */
router.put('/:id', async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Draft not found' });
    const d = readBody(req.body || {});
    if (d.error) return res.status(413).json(d);
    try {
        const result = await db.query(
            `UPDATE manuscript_drafts
                SET title = $1, content_html = $2, char_count = $3, excerpt = $4, updated_at = NOW()
              WHERE draft_id = $5 AND user_id = $6
             RETURNING draft_id, title, char_count, excerpt, created_at, updated_at`,
            [d.title, d.html, d.charCount, d.excerpt, req.params.id, req.user.userId]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Draft not found' });
        res.json({ draft: toListItem(result.rows[0]) });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

/**
 * DELETE /api/drafts/:id — 下書きを消す（元に戻せない）
 */
router.delete('/:id', async (req, res) => {
    if (!UUID_RE.test(req.params.id)) return res.status(404).json({ error: 'Draft not found' });
    try {
        const result = await db.query(
            'DELETE FROM manuscript_drafts WHERE draft_id = $1 AND user_id = $2',
            [req.params.id, req.user.userId]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'Draft not found' });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: internalError(error) });
    }
});

module.exports = router;
