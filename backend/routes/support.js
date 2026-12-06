// =============================================
// Phase 8: Support System API
// FAQ・問い合わせチケット管理
// Phase 8E: 自動メール応答追加
// Phase 12-4e: 多言語対応強化
// =============================================

const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { sendEmail, templates, getCategoryLabel } = require('../config/email');

// ---------------------------------------------
// ヘルパー関数
// ---------------------------------------------

/**
 * チケット番号を生成
 * 形式: TKT-YYYYMMDD-XXXX
 */
function generateTicketNumber() {
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    const random = Math.floor(1000 + Math.random() * 9000);
    return `TKT-${dateStr}-${random}`;
}

/**
 * 認証チェック（ログイン必須のエンドポイント用）
 */
function requireAuth(req, res, next) {
    if (!req.session || !req.session.user) {
        return res.status(401).json({ 
            success: false, 
            error: 'ログインが必要です' 
        });
    }
    next();
}

/**
 * 管理者チェック
 */
function requireAdmin(req, res, next) {
    if (!req.session || !req.session.user) {
        return res.status(401).json({ 
            success: false, 
            error: 'ログインが必要です' 
        });
    }
    if (req.session.user.role !== 'admin') {
        return res.status(403).json({ 
            success: false, 
            error: '管理者権限が必要です' 
        });
    }
    next();
}

/**
 * チケット機能は閉じてある（2026-12-06）。
 * この機能はセッション前提で書かれていて、今のログイン方式（Bearerトークン）では必ず401になり、
 * 画面（support/tickets.html）は見本のチケットを本物のように出していた。
 * さらに POST /tickets はログイン不要で、指定されたアドレスへ受付メールを送れてしまった
 * （だれでも AuctLect の名前で他人にメールを送らせることができた）。
 * 本物の問い合わせは /api/inquiries（routes/inquiries.js）。復活させるなら middleware/auth.js の
 * authenticate に書き直してから。FAQ（/faq...）はこのまま使っている。
 */
router.use(['/tickets', '/admin/tickets'], (req, res) => {
    res.status(410).json({ success: false, error: 'The ticket system is closed. Please use the contact form.' });
});

/**
 * メール送信ログを記録
 */
async function logEmail(recipientEmail, recipientUserId, emailType, subject, ticketId, status, errorMessage = null) {
    try {
        await db.query(`
            INSERT INTO email_logs (recipient_email, recipient_user_id, email_type, subject, ticket_id, status, error_message)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [recipientEmail, recipientUserId, emailType, subject, ticketId, status, errorMessage]);
    } catch (error) {
        console.error('Email log error:', error);
    }
}

/**
 * カテゴリに関連するFAQを取得
 */
async function getRelatedFaqs(category, limit = 3) {
    try {
        const result = await db.query(`
            SELECT f.id, f.question_ja, f.question_en, f.answer_ja
            FROM category_faq_mapping cfm
            JOIN faq_items f ON cfm.faq_id = f.id
            WHERE cfm.ticket_category = $1 AND f.is_active = true
            ORDER BY cfm.priority DESC, f.view_count DESC
            LIMIT $2
        `, [category, limit]);
        return result.rows;
    } catch (error) {
        console.error('Get related FAQs error:', error);
        return [];
    }
}

/**
 * ユーザー情報を取得
 */
async function getUserInfo(userId) {
    if (!userId) return null;
    try {
        const result = await db.query(`
            SELECT user_id, email, first_name, last_name, 
                   COALESCE(first_name || ' ' || last_name, email) as display_name
            FROM users WHERE user_id = $1
        `, [userId]);
        return result.rows[0] || null;
    } catch (error) {
        console.error('Get user info error:', error);
        return null;
    }
}

// =============================================
// FAQ関連API（公開）
// =============================================

/**
 * FAQカテゴリ一覧取得
 * GET /api/support/faq/categories
 * 多言語対応: 全言語カラムを返す
 */
router.get('/faq/categories', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT 
                c.*,
                COUNT(f.id) as item_count
            FROM faq_categories c
            LEFT JOIN faq_items f ON c.id = f.category_id AND f.is_active = true
            WHERE c.is_active = true
            GROUP BY c.id
            ORDER BY c.display_order ASC
        `);

        res.json({
            success: true,
            categories: result.rows
        });
    } catch (error) {
        console.error('FAQカテゴリ取得エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'カテゴリの取得に失敗しました' 
        });
    }
});

/**
 * FAQ一覧取得（カテゴリ別）
 * GET /api/support/faq?category_id=1
 * 多言語対応: カテゴリ名も全言語返す
 */
router.get('/faq', async (req, res) => {
    try {
        const { category_id } = req.query;
        
        // 全言語のカテゴリ名を取得
        let query = `
            SELECT 
                f.*,
                c.name_ja as category_name_ja,
                c.name_en as category_name_en,
                c.name_zh as category_name_zh,
                c.name_es as category_name_es,
                c.name_fr as category_name_fr,
                c.name_de as category_name_de,
                c.name_ko as category_name_ko,
                c.name_ar as category_name_ar,
                c.name_pt as category_name_pt,
                c.name_it as category_name_it
            FROM faq_items f
            JOIN faq_categories c ON f.category_id = c.id
            WHERE f.is_active = true AND c.is_active = true
        `;
        const params = [];

        if (category_id) {
            params.push(category_id);
            query += ` AND f.category_id = $${params.length}`;
        }

        query += ' ORDER BY f.category_id, f.display_order ASC';

        const result = await db.query(query, params);

        res.json({
            success: true,
            faqs: result.rows
        });
    } catch (error) {
        console.error('FAQ取得エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'FAQの取得に失敗しました' 
        });
    }
});

/**
 * FAQ検索
 * GET /api/support/faq/search?q=パスワード
 * 多言語対応: 全言語で検索、カテゴリ名も全言語返す
 */
router.get('/faq/search', async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim().length < 2) {
            return res.status(400).json({ 
                success: false, 
                error: '検索キーワードは2文字以上入力してください' 
            });
        }

        const searchTerm = `%${q.trim()}%`;

        const result = await db.query(`
            SELECT 
                f.*,
                c.name_ja as category_name_ja,
                c.name_en as category_name_en,
                c.name_zh as category_name_zh,
                c.name_es as category_name_es,
                c.name_fr as category_name_fr,
                c.name_de as category_name_de,
                c.name_ko as category_name_ko,
                c.name_ar as category_name_ar,
                c.name_pt as category_name_pt,
                c.name_it as category_name_it
            FROM faq_items f
            JOIN faq_categories c ON f.category_id = c.id
            WHERE f.is_active = true AND c.is_active = true
            AND (
                f.question_ja ILIKE $1 OR
                f.question_en ILIKE $1 OR
                f.question_zh ILIKE $1 OR
                f.question_es ILIKE $1 OR
                f.question_fr ILIKE $1 OR
                f.question_de ILIKE $1 OR
                f.question_ko ILIKE $1 OR
                f.question_ar ILIKE $1 OR
                f.question_pt ILIKE $1 OR
                f.answer_ja ILIKE $1 OR
                f.answer_en ILIKE $1 OR
                f.answer_zh ILIKE $1 OR
                f.answer_es ILIKE $1 OR
                f.answer_fr ILIKE $1 OR
                f.answer_de ILIKE $1 OR
                f.answer_ko ILIKE $1 OR
                f.answer_ar ILIKE $1 OR
                f.answer_pt ILIKE $1 OR
                f.keywords ILIKE $1
            )
            ORDER BY f.view_count DESC, f.display_order ASC
            LIMIT 20
        `, [searchTerm]);

        res.json({
            success: true,
            query: q,
            faqs: result.rows
        });
    } catch (error) {
        console.error('FAQ検索エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: '検索に失敗しました' 
        });
    }
});

/**
 * FAQ詳細取得（閲覧数カウント付き）
 * GET /api/support/faq/:id
 */
router.get('/faq/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // 閲覧数をインクリメント
        const result = await db.query(`
            UPDATE faq_items 
            SET view_count = view_count + 1
            WHERE id = $1 AND is_active = true
            RETURNING *
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'FAQが見つかりません' 
            });
        }

        res.json({
            success: true,
            faq: result.rows[0]
        });
    } catch (error) {
        console.error('FAQ詳細取得エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'FAQの取得に失敗しました' 
        });
    }
});

/**
 * FAQの「役に立った」投票
 * POST /api/support/faq/:id/vote
 */
router.post('/faq/:id/vote', async (req, res) => {
    try {
        const { id } = req.params;
        const { helpful } = req.body; // true: 役に立った, false: 役に立たなかった

        const column = helpful ? 'helpful_count' : 'not_helpful_count';
        
        const result = await db.query(`
            UPDATE faq_items 
            SET ${column} = ${column} + 1
            WHERE id = $1 AND is_active = true
            RETURNING helpful_count, not_helpful_count
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'FAQが見つかりません' 
            });
        }

        res.json({
            success: true,
            message: 'フィードバックありがとうございます',
            helpful_count: result.rows[0].helpful_count,
            not_helpful_count: result.rows[0].not_helpful_count
        });
    } catch (error) {
        console.error('FAQ投票エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: '投票に失敗しました' 
        });
    }
});

// =============================================
// チケット関連API（ユーザー向け）
// =============================================

/**
 * チケット作成
 * POST /api/support/tickets
 * ログインユーザーまたはゲストが問い合わせ可能
 */
router.post('/tickets', async (req, res) => {
    try {
        const { 
            category, 
            subject, 
            message,
            guest_email,
            guest_name,
            related_work_id,
            related_order_id
        } = req.body;

        // バリデーション
        if (!category || !subject || !message) {
            return res.status(400).json({ 
                success: false, 
                error: 'カテゴリ、件名、内容は必須です' 
            });
        }

        // ゲストの場合はメールアドレス必須
        const userId = req.session?.user?.user_id || null;
        if (!userId && !guest_email) {
            return res.status(400).json({ 
                success: false, 
                error: 'メールアドレスを入力してください' 
            });
        }

        const ticketNumber = generateTicketNumber();

        // チケット作成
        const result = await db.query(`
            INSERT INTO support_tickets (
                ticket_number, user_id, guest_email, guest_name,
                category, subject, initial_message,
                related_work_id, related_order_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *
        `, [
            ticketNumber, userId, guest_email, guest_name,
            category, subject, message,
            related_work_id || null, related_order_id || null
        ]);

        const ticket = result.rows[0];

        // 最初のメッセージをticket_messagesにも追加
        await db.query(`
            INSERT INTO ticket_messages (ticket_id, sender_id, sender_type, message)
            VALUES ($1, $2, $3, $4)
        `, [ticket.id, userId, userId ? 'user' : 'guest', message]);

        // =============================================
        // Phase E: 自動メール送信
        // =============================================
        const recipientEmail = userId ? (await getUserInfo(userId))?.email : guest_email;
        const userName = userId ? (await getUserInfo(userId))?.display_name : guest_name;
        const categoryLabel = getCategoryLabel(category);

        if (recipientEmail) {
            // カテゴリに関連するFAQを取得
            const relatedFaqs = await getRelatedFaqs(category, 3);

            let emailTemplate;
            if (relatedFaqs.length > 0) {
                // 関連FAQがある場合
                emailTemplate = templates.ticketReceivedWithFaq(
                    userName, ticketNumber, subject, categoryLabel, relatedFaqs
                );
            } else {
                // 関連FAQがない場合
                emailTemplate = templates.ticketReceived(
                    userName, ticketNumber, subject, categoryLabel
                );
            }

            const emailResult = await sendEmail(
                recipientEmail,
                emailTemplate.subject,
                emailTemplate.text,
                emailTemplate.html
            );

            // ログ記録
            await logEmail(
                recipientEmail, userId, 'ticket_received',
                emailTemplate.subject, ticket.id,
                emailResult.success ? 'sent' : 'failed',
                emailResult.error
            );
        }

        res.status(201).json({
            success: true,
            message: 'お問い合わせを受け付けました',
            ticket: {
                id: ticket.id,
                ticket_number: ticket.ticket_number,
                status: ticket.status
            }
        });
    } catch (error) {
        console.error('チケット作成エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'お問い合わせの送信に失敗しました' 
        });
    }
});

/**
 * 自分のチケット一覧取得
 * GET /api/support/tickets
 */
router.get('/tickets', requireAuth, async (req, res) => {
    try {
        const userId = req.session.user.user_id;
        const { status } = req.query;

        let query = `
            SELECT 
                t.*,
                (SELECT COUNT(*) FROM ticket_messages tm 
                 WHERE tm.ticket_id = t.id AND tm.is_read = false 
                 AND tm.sender_type = 'admin') as unread_count
            FROM support_tickets t
            WHERE t.user_id = $1
        `;
        const params = [userId];

        if (status && status !== 'all') {
            params.push(status);
            query += ` AND t.status = $${params.length}`;
        }

        query += ' ORDER BY t.last_message_at DESC';

        const result = await db.query(query, params);

        res.json({
            success: true,
            tickets: result.rows
        });
    } catch (error) {
        console.error('チケット一覧取得エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'チケットの取得に失敗しました' 
        });
    }
});

/**
 * チケット詳細取得
 * GET /api/support/tickets/:id
 */
router.get('/tickets/:id', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.session.user.user_id;
        const isAdmin = req.session.user.role === 'admin';

        // チケット取得
        let ticketQuery = `
            SELECT t.*, u.first_name || ' ' || u.last_name as user_name
            FROM support_tickets t
            LEFT JOIN users u ON t.user_id = u.user_id
            WHERE t.id = $1
        `;
        
        // 管理者でなければ自分のチケットのみ
        if (!isAdmin) {
            ticketQuery += ' AND t.user_id = $2';
        }

        const ticketResult = await db.query(
            ticketQuery, 
            isAdmin ? [id] : [id, userId]
        );

        if (ticketResult.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'チケットが見つかりません' 
            });
        }

        const ticket = ticketResult.rows[0];

        // メッセージ取得
        let messagesQuery = `
            SELECT 
                m.*,
                u.first_name || ' ' || u.last_name as sender_name
            FROM ticket_messages m
            LEFT JOIN users u ON m.sender_id = u.user_id
            WHERE m.ticket_id = $1
        `;
        
        // 管理者でなければ内部メモは非表示
        if (!isAdmin) {
            messagesQuery += ' AND m.is_internal_note = false';
        }
        
        messagesQuery += ' ORDER BY m.created_at ASC';

        const messagesResult = await db.query(messagesQuery, [id]);

        // ユーザー側のメッセージを既読にする
        if (!isAdmin) {
            await db.query(`
                UPDATE ticket_messages 
                SET is_read = true
                WHERE ticket_id = $1 AND sender_type = 'admin'
            `, [id]);
        }

        res.json({
            success: true,
            ticket: ticket,
            messages: messagesResult.rows
        });
    } catch (error) {
        console.error('チケット詳細取得エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'チケットの取得に失敗しました' 
        });
    }
});

/**
 * チケットに返信
 * POST /api/support/tickets/:id/messages
 */
router.post('/tickets/:id/messages', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { message } = req.body;
        const userId = req.session.user.user_id;
        const isAdmin = req.session.user.role === 'admin';

        if (!message || message.trim().length === 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'メッセージを入力してください' 
            });
        }

        // チケット存在確認＆権限チェック
        const ticketCheck = await db.query(`
            SELECT t.*, u.email as user_email, u.first_name || ' ' || u.last_name as user_name
            FROM support_tickets t
            LEFT JOIN users u ON t.user_id = u.user_id
            WHERE t.id = $1
        `, [id]);

        if (ticketCheck.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'チケットが見つかりません' 
            });
        }

        const ticket = ticketCheck.rows[0];

        // 管理者でなければ自分のチケットのみ返信可能
        if (!isAdmin && ticket.user_id !== userId) {
            return res.status(403).json({ 
                success: false, 
                error: 'このチケットに返信する権限がありません' 
            });
        }

        // クローズ済みチケットには返信不可
        if (ticket.status === 'closed') {
            return res.status(400).json({ 
                success: false, 
                error: 'クローズ済みのチケットには返信できません' 
            });
        }

        // メッセージ追加
        const senderType = isAdmin ? 'admin' : 'user';
        const newMessage = await db.query(`
            INSERT INTO ticket_messages (ticket_id, sender_id, sender_type, message)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [id, userId, senderType, message.trim()]);

        // チケットのステータスと最終メッセージ日時を更新
        const newStatus = isAdmin ? 'waiting_user' : 'waiting_admin';
        await db.query(`
            UPDATE support_tickets 
            SET last_message_at = CURRENT_TIMESTAMP,
                status = CASE 
                    WHEN status = 'open' THEN 'in_progress'
                    WHEN status = 'resolved' THEN status
                    ELSE $2
                END,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
        `, [id, newStatus]);

        // =============================================
        // Phase E: 返信通知メール送信
        // =============================================
        if (isAdmin) {
            // 管理者が返信 → ユーザーに通知
            const recipientEmail = ticket.user_email || ticket.guest_email;
            const userName = ticket.user_name || ticket.guest_name;

            if (recipientEmail) {
                const replyPreview = message.trim().substring(0, 100);
                const emailTemplate = templates.ticketReply(
                    userName, ticket.ticket_number, ticket.subject, replyPreview
                );

                const emailResult = await sendEmail(
                    recipientEmail,
                    emailTemplate.subject,
                    emailTemplate.text,
                    emailTemplate.html
                );

                await logEmail(
                    recipientEmail, ticket.user_id, 'ticket_reply',
                    emailTemplate.subject, ticket.id,
                    emailResult.success ? 'sent' : 'failed',
                    emailResult.error
                );
            }
        } else {
            // ユーザーが返信 → 管理者に通知（サポートメール宛）
            const supportEmail = process.env.SUPPORT_EMAIL || 'support@publisher.local';
            const emailTemplate = templates.ticketUserReply(
                ticket.user_name || ticket.guest_name,
                ticket.ticket_number,
                ticket.subject,
                ticket.user_email || ticket.guest_email
            );

            await sendEmail(
                supportEmail,
                emailTemplate.subject,
                emailTemplate.text,
                emailTemplate.html
            );
        }

        res.status(201).json({
            success: true,
            message: '返信しました',
            ticket_message: newMessage.rows[0]
        });
    } catch (error) {
        console.error('チケット返信エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: '返信に失敗しました' 
        });
    }
});

/**
 * チケットをクローズ
 * POST /api/support/tickets/:id/close
 */
router.post('/tickets/:id/close', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.session.user.user_id;

        // チケット情報取得
        const ticketQuery = await db.query(`
            SELECT t.*, u.email as user_email, u.first_name || ' ' || u.last_name as user_name
            FROM support_tickets t
            LEFT JOIN users u ON t.user_id = u.user_id
            WHERE t.id = $1 AND t.user_id = $2 AND t.status != 'closed'
        `, [id, userId]);

        if (ticketQuery.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'チケットが見つからないか、既にクローズされています' 
            });
        }

        const ticket = ticketQuery.rows[0];

        // ステータス更新
        await db.query(`
            UPDATE support_tickets 
            SET status = 'closed', resolved_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
        `, [id]);

        // Phase E: クローズ通知メール
        const recipientEmail = ticket.user_email || ticket.guest_email;
        if (recipientEmail) {
            const emailTemplate = templates.ticketClosed(
                ticket.user_name || ticket.guest_name,
                ticket.ticket_number,
                ticket.subject
            );

            await sendEmail(
                recipientEmail,
                emailTemplate.subject,
                emailTemplate.text,
                emailTemplate.html
            );

            await logEmail(
                recipientEmail, ticket.user_id, 'ticket_closed',
                emailTemplate.subject, ticket.id, 'sent'
            );
        }

        res.json({
            success: true,
            message: 'チケットをクローズしました'
        });
    } catch (error) {
        console.error('チケットクローズエラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'クローズに失敗しました' 
        });
    }
});

/**
 * チケット満足度評価
 * POST /api/support/tickets/:id/rate
 */
router.post('/tickets/:id/rate', requireAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { rating, comment } = req.body;
        const userId = req.session.user.user_id;

        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ 
                success: false, 
                error: '評価は1〜5の間で入力してください' 
            });
        }

        // チケットが自分のもので、解決済みか確認
        const ticketCheck = await db.query(`
            SELECT * FROM support_tickets 
            WHERE id = $1 AND user_id = $2 AND status IN ('resolved', 'closed')
        `, [id, userId]);

        if (ticketCheck.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: '評価できるチケットが見つかりません' 
            });
        }

        // 評価を保存（既存があれば更新）
        await db.query(`
            INSERT INTO ticket_ratings (ticket_id, rating, comment)
            VALUES ($1, $2, $3)
            ON CONFLICT (ticket_id) DO UPDATE
            SET rating = $2, comment = $3, created_at = CURRENT_TIMESTAMP
        `, [id, rating, comment || null]);

        res.json({
            success: true,
            message: '評価ありがとうございます'
        });
    } catch (error) {
        console.error('チケット評価エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: '評価に失敗しました' 
        });
    }
});

// =============================================
// 管理者用API
// =============================================

/**
 * 管理者：チケット一覧取得
 * GET /api/support/admin/tickets
 */
router.get('/admin/tickets', requireAdmin, async (req, res) => {
    try {
        const { status, priority, assigned_to, category, page = 1, limit = 20 } = req.query;
        const offset = (page - 1) * limit;

        let query = `
            SELECT 
                t.*,
                u.first_name || ' ' || u.last_name as user_name,
                u.email as user_email,
                a.first_name || ' ' || a.last_name as assigned_name,
                (SELECT COUNT(*) FROM ticket_messages tm 
                 WHERE tm.ticket_id = t.id AND tm.is_read = false 
                 AND tm.sender_type = 'user') as unread_count
            FROM support_tickets t
            LEFT JOIN users u ON t.user_id = u.user_id
            LEFT JOIN users a ON t.assigned_to = a.user_id
            WHERE 1=1
        `;
        const params = [];

        if (status && status !== 'all') {
            params.push(status);
            query += ` AND t.status = $${params.length}`;
        }

        if (priority) {
            params.push(priority);
            query += ` AND t.priority = $${params.length}`;
        }

        if (assigned_to) {
            if (assigned_to === 'unassigned') {
                query += ' AND t.assigned_to IS NULL';
            } else {
                params.push(assigned_to);
                query += ` AND t.assigned_to = $${params.length}`;
            }
        }

        if (category) {
            params.push(category);
            query += ` AND t.category = $${params.length}`;
        }

        // カウント取得
        const countResult = await db.query(
            query.replace(/SELECT[\s\S]*?FROM/, 'SELECT COUNT(*) FROM'),
            params
        );
        const total = parseInt(countResult.rows[0].count);

        // データ取得
        query += ` ORDER BY 
            CASE t.priority 
                WHEN 'urgent' THEN 1 
                WHEN 'high' THEN 2 
                WHEN 'normal' THEN 3 
                ELSE 4 
            END,
            t.last_message_at DESC
        `;
        params.push(limit, offset);
        query += ` LIMIT $${params.length - 1} OFFSET $${params.length}`;

        const result = await db.query(query, params);

        res.json({
            success: true,
            tickets: result.rows,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        console.error('管理者チケット一覧エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'チケットの取得に失敗しました' 
        });
    }
});

/**
 * 管理者：チケット更新（ステータス・担当者・優先度）
 * PATCH /api/support/admin/tickets/:id
 */
router.patch('/admin/tickets/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { status, priority, assigned_to } = req.body;
        const adminId = req.session.user.user_id;

        // 現在のチケット情報を取得
        const currentTicket = await db.query(`
            SELECT t.*, u.email as user_email, u.first_name || ' ' || u.last_name as user_name
            FROM support_tickets t
            LEFT JOIN users u ON t.user_id = u.user_id
            WHERE t.id = $1
        `, [id]);

        if (currentTicket.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'チケットが見つかりません' 
            });
        }

        const ticket = currentTicket.rows[0];
        const oldStatus = ticket.status;

        const updates = [];
        const params = [id];
        let paramIndex = 2;

        if (status) {
            updates.push(`status = $${paramIndex++}`);
            params.push(status);
            if (status === 'resolved' || status === 'closed') {
                updates.push(`resolved_at = CURRENT_TIMESTAMP`);
            }
        }

        if (priority) {
            updates.push(`priority = $${paramIndex++}`);
            params.push(priority);
        }

        if (assigned_to !== undefined) {
            updates.push(`assigned_to = $${paramIndex++}`);
            params.push(assigned_to || null);
        }

        if (updates.length === 0) {
            return res.status(400).json({ 
                success: false, 
                error: '更新する項目がありません' 
            });
        }

        updates.push('updated_at = CURRENT_TIMESTAMP');

        const result = await db.query(`
            UPDATE support_tickets 
            SET ${updates.join(', ')}
            WHERE id = $1
            RETURNING *
        `, params);

        // システムメッセージを追加（ステータス変更時）
        if (status) {
            const statusLabels = {
                'open': '新規',
                'in_progress': '対応中',
                'waiting_user': 'お客様の返答待ち',
                'waiting_admin': 'サポートの対応待ち',
                'resolved': '解決済み',
                'closed': 'クローズ'
            };
            await db.query(`
                INSERT INTO ticket_messages (ticket_id, sender_id, sender_type, message)
                VALUES ($1, $2, 'system', $3)
            `, [id, adminId, `ステータスが「${statusLabels[status] || status}」に変更されました`]);

            // Phase E: ステータス変更時のメール通知
            const recipientEmail = ticket.user_email || ticket.guest_email;
            if (recipientEmail && status !== oldStatus) {
                let emailTemplate = null;

                if (status === 'resolved') {
                    // 解決済み → 満足度調査メール
                    emailTemplate = templates.ticketResolved(
                        ticket.user_name || ticket.guest_name,
                        ticket.ticket_number,
                        ticket.subject
                    );
                } else if (status === 'closed') {
                    // クローズ → クローズ通知
                    emailTemplate = templates.ticketClosed(
                        ticket.user_name || ticket.guest_name,
                        ticket.ticket_number,
                        ticket.subject
                    );
                }

                if (emailTemplate) {
                    const emailResult = await sendEmail(
                        recipientEmail,
                        emailTemplate.subject,
                        emailTemplate.text,
                        emailTemplate.html
                    );

                    await logEmail(
                        recipientEmail, ticket.user_id,
                        status === 'resolved' ? 'ticket_resolved' : 'ticket_closed',
                        emailTemplate.subject, ticket.id,
                        emailResult.success ? 'sent' : 'failed',
                        emailResult.error
                    );
                }
            }
        }

        res.json({
            success: true,
            message: 'チケットを更新しました',
            ticket: result.rows[0]
        });
    } catch (error) {
        console.error('管理者チケット更新エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: '更新に失敗しました' 
        });
    }
});

/**
 * 管理者：内部メモ追加
 * POST /api/support/admin/tickets/:id/notes
 */
router.post('/admin/tickets/:id/notes', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { message } = req.body;
        const adminId = req.session.user.user_id;

        if (!message || message.trim().length === 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'メモを入力してください' 
            });
        }

        const result = await db.query(`
            INSERT INTO ticket_messages (ticket_id, sender_id, sender_type, message, is_internal_note)
            VALUES ($1, $2, 'admin', $3, true)
            RETURNING *
        `, [id, adminId, message.trim()]);

        res.status(201).json({
            success: true,
            message: '内部メモを追加しました',
            note: result.rows[0]
        });
    } catch (error) {
        console.error('内部メモ追加エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'メモの追加に失敗しました' 
        });
    }
});

/**
 * 管理者：サポート統計
 * GET /api/support/admin/stats
 */
router.get('/admin/stats', requireAdmin, async (req, res) => {
    try {
        // ステータス別チケット数
        const statusStats = await db.query(`
            SELECT status, COUNT(*) as count
            FROM support_tickets
            GROUP BY status
        `);

        // 優先度別チケット数（未解決のみ）
        const priorityStats = await db.query(`
            SELECT priority, COUNT(*) as count
            FROM support_tickets
            WHERE status NOT IN ('resolved', 'closed')
            GROUP BY priority
        `);

        // カテゴリ別チケット数（今月）
        const categoryStats = await db.query(`
            SELECT category, COUNT(*) as count
            FROM support_tickets
            WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)
            GROUP BY category
        `);

        // 平均解決時間（過去30日）
        const avgResolutionTime = await db.query(`
            SELECT AVG(EXTRACT(EPOCH FROM (resolved_at - created_at)) / 3600) as avg_hours
            FROM support_tickets
            WHERE resolved_at IS NOT NULL
            AND resolved_at >= CURRENT_DATE - INTERVAL '30 days'
        `);

        // 平均満足度
        const avgRating = await db.query(`
            SELECT AVG(rating) as avg_rating, COUNT(*) as total_ratings
            FROM ticket_ratings
            WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
        `);

        // 今日の新規チケット数
        const todayTickets = await db.query(`
            SELECT COUNT(*) as count
            FROM support_tickets
            WHERE DATE(created_at) = CURRENT_DATE
        `);

        res.json({
            success: true,
            stats: {
                by_status: statusStats.rows,
                by_priority: priorityStats.rows,
                by_category: categoryStats.rows,
                avg_resolution_hours: parseFloat(avgResolutionTime.rows[0].avg_hours) || 0,
                avg_rating: parseFloat(avgRating.rows[0].avg_rating) || 0,
                total_ratings: parseInt(avgRating.rows[0].total_ratings) || 0,
                today_new_tickets: parseInt(todayTickets.rows[0].count) || 0
            }
        });
    } catch (error) {
        console.error('サポート統計エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: '統計の取得に失敗しました' 
        });
    }
});

// =============================================
// 定型文テンプレートAPI（Phase E）
// =============================================

/**
 * 管理者：定型文テンプレート一覧取得
 * GET /api/support/admin/templates
 */
router.get('/admin/templates', requireAdmin, async (req, res) => {
    try {
        const { category } = req.query;

        let query = `
            SELECT * FROM reply_templates
            WHERE is_active = true
        `;
        const params = [];

        if (category) {
            params.push(category);
            query += ` AND category = $${params.length}`;
        }

        query += ' ORDER BY usage_count DESC, name ASC';

        const result = await db.query(query, params);

        res.json({
            success: true,
            templates: result.rows
        });
    } catch (error) {
        console.error('テンプレート一覧エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'テンプレートの取得に失敗しました' 
        });
    }
});

/**
 * 管理者：定型文テンプレート作成
 * POST /api/support/admin/templates
 */
router.post('/admin/templates', requireAdmin, async (req, res) => {
    try {
        const { name, category, subject_template, body_template, variables } = req.body;
        const adminId = req.session.user.user_id;

        if (!name || !body_template) {
            return res.status(400).json({ 
                success: false, 
                error: 'テンプレート名と本文は必須です' 
            });
        }

        const result = await db.query(`
            INSERT INTO reply_templates (name, category, subject_template, body_template, variables, created_by)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [name, category, subject_template, body_template, variables || [], adminId]);

        res.status(201).json({
            success: true,
            message: 'テンプレートを作成しました',
            template: result.rows[0]
        });
    } catch (error) {
        console.error('テンプレート作成エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'テンプレートの作成に失敗しました' 
        });
    }
});

/**
 * 管理者：定型文テンプレート更新
 * PUT /api/support/admin/templates/:id
 */
router.put('/admin/templates/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, category, subject_template, body_template, variables, is_active } = req.body;

        const result = await db.query(`
            UPDATE reply_templates
            SET name = COALESCE($2, name),
                category = COALESCE($3, category),
                subject_template = COALESCE($4, subject_template),
                body_template = COALESCE($5, body_template),
                variables = COALESCE($6, variables),
                is_active = COALESCE($7, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `, [id, name, category, subject_template, body_template, variables, is_active]);

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'テンプレートが見つかりません' 
            });
        }

        res.json({
            success: true,
            message: 'テンプレートを更新しました',
            template: result.rows[0]
        });
    } catch (error) {
        console.error('テンプレート更新エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'テンプレートの更新に失敗しました' 
        });
    }
});

/**
 * 管理者：定型文テンプレート使用（使用回数インクリメント）
 * POST /api/support/admin/templates/:id/use
 */
router.post('/admin/templates/:id/use', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(`
            UPDATE reply_templates
            SET usage_count = usage_count + 1
            WHERE id = $1
            RETURNING *
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'テンプレートが見つかりません' 
            });
        }

        res.json({
            success: true,
            template: result.rows[0]
        });
    } catch (error) {
        console.error('テンプレート使用エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'エラーが発生しました' 
        });
    }
});

/**
 * 管理者：メール送信ログ取得
 * GET /api/support/admin/email-logs
 */
router.get('/admin/email-logs', requireAdmin, async (req, res) => {
    try {
        const { ticket_id, email_type, limit = 50 } = req.query;

        let query = `
            SELECT el.*, t.ticket_number
            FROM email_logs el
            LEFT JOIN support_tickets t ON el.ticket_id = t.id
            WHERE 1=1
        `;
        const params = [];

        if (ticket_id) {
            params.push(ticket_id);
            query += ` AND el.ticket_id = $${params.length}`;
        }

        if (email_type) {
            params.push(email_type);
            query += ` AND el.email_type = $${params.length}`;
        }

        params.push(limit);
        query += ` ORDER BY el.created_at DESC LIMIT $${params.length}`;

        const result = await db.query(query, params);

        res.json({
            success: true,
            logs: result.rows
        });
    } catch (error) {
        console.error('メールログ取得エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'ログの取得に失敗しました' 
        });
    }
});

// =============================================
// 管理者用FAQ管理API
// =============================================

/**
 * 管理者：FAQカテゴリ作成
 * POST /api/support/admin/faq/categories
 */
router.post('/admin/faq/categories', requireAdmin, async (req, res) => {
    try {
        const { name_ja, name_en, description_ja, description_en, icon, display_order } = req.body;

        if (!name_ja || !name_en) {
            return res.status(400).json({ 
                success: false, 
                error: 'カテゴリ名（日本語・英語）は必須です' 
            });
        }

        const result = await db.query(`
            INSERT INTO faq_categories (name_ja, name_en, description_ja, description_en, icon, display_order)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [name_ja, name_en, description_ja, description_en, icon || 'question-circle', display_order || 0]);

        res.status(201).json({
            success: true,
            message: 'カテゴリを作成しました',
            category: result.rows[0]
        });
    } catch (error) {
        console.error('FAQカテゴリ作成エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'カテゴリの作成に失敗しました' 
        });
    }
});

/**
 * 管理者：FAQカテゴリ更新
 * PATCH /api/support/admin/faq/categories/:id
 */
router.patch('/admin/faq/categories/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name_ja, name_en, description_ja, description_en, icon, display_order, is_active } = req.body;

        const result = await db.query(`
            UPDATE faq_categories 
            SET name_ja = COALESCE($2, name_ja),
                name_en = COALESCE($3, name_en),
                description_ja = COALESCE($4, description_ja),
                description_en = COALESCE($5, description_en),
                icon = COALESCE($6, icon),
                display_order = COALESCE($7, display_order),
                is_active = COALESCE($8, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `, [id, name_ja, name_en, description_ja, description_en, icon, display_order, is_active]);

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'カテゴリが見つかりません' 
            });
        }

        res.json({
            success: true,
            message: 'カテゴリを更新しました',
            category: result.rows[0]
        });
    } catch (error) {
        console.error('FAQカテゴリ更新エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'カテゴリの更新に失敗しました' 
        });
    }
});

/**
 * 管理者：FAQ項目作成
 * POST /api/support/admin/faq
 */
router.post('/admin/faq', requireAdmin, async (req, res) => {
    try {
        const { 
            category_id, 
            question_ja, question_en, 
            answer_ja, answer_en,
            keywords,
            display_order
        } = req.body;

        if (!category_id || !question_ja || !question_en || !answer_ja || !answer_en) {
            return res.status(400).json({ 
                success: false, 
                error: 'カテゴリ、質問、回答（日本語・英語）は必須です' 
            });
        }

        const result = await db.query(`
            INSERT INTO faq_items (category_id, question_ja, question_en, answer_ja, answer_en, keywords, display_order)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
        `, [category_id, question_ja, question_en, answer_ja, answer_en, keywords, display_order || 0]);

        res.status(201).json({
            success: true,
            message: 'FAQを作成しました',
            faq: result.rows[0]
        });
    } catch (error) {
        console.error('FAQ作成エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'FAQの作成に失敗しました' 
        });
    }
});

/**
 * 管理者：FAQ項目更新
 * PATCH /api/support/admin/faq/:id
 */
router.patch('/admin/faq/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { 
            category_id, 
            question_ja, question_en, 
            answer_ja, answer_en,
            keywords,
            display_order,
            is_active
        } = req.body;

        const result = await db.query(`
            UPDATE faq_items 
            SET category_id = COALESCE($2, category_id),
                question_ja = COALESCE($3, question_ja),
                question_en = COALESCE($4, question_en),
                answer_ja = COALESCE($5, answer_ja),
                answer_en = COALESCE($6, answer_en),
                keywords = COALESCE($7, keywords),
                display_order = COALESCE($8, display_order),
                is_active = COALESCE($9, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $1
            RETURNING *
        `, [id, category_id, question_ja, question_en, answer_ja, answer_en, keywords, display_order, is_active]);

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'FAQが見つかりません' 
            });
        }

        res.json({
            success: true,
            message: 'FAQを更新しました',
            faq: result.rows[0]
        });
    } catch (error) {
        console.error('FAQ更新エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'FAQの更新に失敗しました' 
        });
    }
});

/**
 * 管理者：FAQ項目削除
 * DELETE /api/support/admin/faq/:id
 */
router.delete('/admin/faq/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(`
            DELETE FROM faq_items WHERE id = $1 RETURNING id
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false, 
                error: 'FAQが見つかりません' 
            });
        }

        res.json({
            success: true,
            message: 'FAQを削除しました'
        });
    } catch (error) {
        console.error('FAQ削除エラー:', error);
        res.status(500).json({ 
            success: false, 
            error: 'FAQの削除に失敗しました' 
        });
    }
});

module.exports = router;
