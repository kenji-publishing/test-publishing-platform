/**
 * User Routes
 *
 * Handles user profile management, settings, and self-service features
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const db = require('../config/database');
const { sendEmail } = require('../config/email');
const { createNotification } = require('../services/notificationService');
const { encryptField, decryptPayoutDetails } = require('../services/fieldCrypto');

// 共通の認証を使う（停止・退会アカウントのトークンを弾く）。
// 以前はこのファイルだけ独自の認証で、停止したアカウントでも受取口座の画面に入れた
const { authenticate } = require('../middleware/auth');

/**
 * GET /api/users/profile
 * Get user's own profile
 */
router.get('/profile', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.user_id, u.email, u.first_name, u.last_name, u.pen_name as display_name,
              u.country_code, u.bio, u.profile_image_url as avatar_url, u.verified,
              u.created_at, u.email_verified, u.preferred_language,
              array_agg(DISTINCT ur.role_type) as roles
       FROM users u
       LEFT JOIN user_roles ur ON u.user_id = ur.user_id AND ur.is_active = true
       WHERE u.user_id = $1
       GROUP BY u.user_id`,
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

/**
 * PUT /api/users/profile
 * Update user profile
 */
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { first_name, last_name, display_name, bio, preferred_language } = req.body;

    // ペンネームは「空にする＝本名で出す」という意思表示なので、空欄はNULLとして扱う。
    // 空文字のまま保存すると COALESCE(pen_name, 本名) が空文字を返し、
    // 作品ページの著者名が空白になる（本名に戻らない）
    const penName = (typeof display_name === 'string' && display_name.trim() === '')
      ? null
      : display_name;
    const clearPen = typeof display_name === 'string' && display_name.trim() === '';

    const result = await db.query(
      `UPDATE users
       SET first_name = COALESCE($1, first_name),
           last_name = COALESCE($2, last_name),
           pen_name = CASE WHEN $7::boolean THEN NULL ELSE COALESCE($3, pen_name) END,
           bio = COALESCE($4, bio),
           preferred_language = COALESCE($5, preferred_language),
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $6
       RETURNING user_id, email, first_name, last_name, pen_name AS display_name,
                 country_code, bio, profile_image_url AS avatar_url, verified,
                 created_at, email_verified, preferred_language`,
      [first_name, last_name, penName, bio, preferred_language, req.user.userId, clearPen]
    );
    // 返す列は GET /profile と同じ形にそろえる。RETURNING * だとパスワードのハッシュまで画面に返していた

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

// ===== プロフィール写真 =====
// ナビバーのアイコンに出す公開情報なので uploads/avatars/ に置き、/uploads/avatars/ で配信する
// （server.js の PUBLIC_UPLOAD_DIRS）。画面側で 512px の JPEG に縮めてから送ってくる
// （撮影場所などの写真の付帯情報もそこで落ちる）。
// 種類はファイル先頭のバイトで確かめる。拡張子や Content-Type は送り手が自由に偽れるので、
// それを信じると、画像のふりをした HTML を公開フォルダに置かれてしまう
const AVATAR_DIR = path.join(__dirname, '..', 'uploads', 'avatars');
fs.mkdirSync(AVATAR_DIR, { recursive: true });
const avatarUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

function avatarImageType(buf) {
  if (buf.length > 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// 古い写真のファイルを消す。avatars/ の中のものだけ（名前だけ取り出すので他の場所には届かない）
function removeAvatarFile(url) {
  if (typeof url !== 'string' || !url.startsWith('/uploads/avatars/')) return;
  fs.unlink(path.join(AVATAR_DIR, path.basename(url)), () => {});
}

/**
 * POST /api/users/avatar  （multipart, 項目名 avatar）
 * プロフィール写真を保存して、新しいURLを返す。ファイル名は毎回変えるので、
 * ブラウザに古い写真が残ることはない
 */
router.post('/avatar', authenticate, (req, res, next) => {
  avatarUpload.single('avatar')(req, res, err => {
    if (!err) return next();
    const tooLarge = err.code === 'LIMIT_FILE_SIZE';
    res.status(400).json({ error: tooLarge ? 'File too large' : 'Upload failed', code: tooLarge ? 'TOO_LARGE' : 'UPLOAD_FAILED' });
  });
}, async (req, res) => {
  let written = null;
  try {
    if (!req.file) return res.status(400).json({ error: 'No file', code: 'NO_FILE' });
    const ext = avatarImageType(req.file.buffer);
    if (!ext) return res.status(400).json({ error: 'Unsupported image type', code: 'BAD_TYPE' });

    const name = `${req.user.userId}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    written = path.join(AVATAR_DIR, name);
    fs.writeFileSync(written, req.file.buffer);
    const url = `/uploads/avatars/${name}`;

    const old = (await db.query('SELECT profile_image_url FROM users WHERE user_id = $1', [req.user.userId])).rows[0];
    await db.query('UPDATE users SET profile_image_url = $1, updated_at = CURRENT_TIMESTAMP WHERE user_id = $2',
      [url, req.user.userId]);
    if (old) removeAvatarFile(old.profile_image_url);
    res.json({ success: true, avatar_url: url });
  } catch (error) {
    if (written) fs.unlink(written, () => {});
    console.error('Avatar upload error:', error);
    res.status(500).json({ error: 'Failed to save photo', code: 'SAVE_FAILED' });
  }
});

/**
 * DELETE /api/users/avatar
 * プロフィール写真を外す（アイコンは元の人の形に戻る）
 */
router.delete('/avatar', authenticate, async (req, res) => {
  try {
    const old = (await db.query('SELECT profile_image_url FROM users WHERE user_id = $1', [req.user.userId])).rows[0];
    await db.query('UPDATE users SET profile_image_url = NULL, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1',
      [req.user.userId]);
    if (old) removeAvatarFile(old.profile_image_url);
    res.json({ success: true, avatar_url: null });
  } catch (error) {
    console.error('Avatar delete error:', error);
    res.status(500).json({ error: 'Failed to remove photo', code: 'SAVE_FAILED' });
  }
});

/**
 * GET /api/users/payout-details
 * 収益の受取口座（本人のみ）。未登録なら payout: null
 */
router.get('/payout-details', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT method, account_holder, beneficiary_address, bank_country, account_currency, bank_name,
              branch_info, account_number, account_type, extra_info, allow_small_payout, updated_at
       FROM user_payout_details WHERE user_id = $1`,
      [req.user.userId]
    );
    res.json({ payout: decryptPayoutDetails(result.rows[0]) || null });
  } catch (error) {
    console.error('Get payout details error:', error);
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

/**
 * GET /api/users/payout-status
 * 「受取口座の登録を促すべきか」だけを返す軽い判定。
 *
 * 収益が出ているのに口座が未登録だと、支払いは繰り越されるだけで著者には何も伝わらない。
 * 著者から見ると「売れた通知は来るのに振り込まれない」状態になるので、
 * ダッシュボードで気づけるようにする。口座の中身は返さない（必要なのは有無だけ）。
 */
router.get('/payout-status', authenticate, async (req, res) => {
  try {
    const hasDetails = (await db.query(
      'SELECT 1 FROM user_payout_details WHERE user_id = $1 LIMIT 1',
      [req.user.userId]
    )).rows.length > 0;

    // 未払いの取り分があるか（支払い済みのものは payout_run_id が入る）
    const earned = (await db.query(
      `SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS rows
         FROM revenue_splits
        WHERE recipient_id = $1 AND payout_run_id IS NULL`,
      [req.user.userId]
    )).rows[0];

    res.json({
      hasDetails,
      hasEarnings: Number(earned.rows) > 0 && Number(earned.total) > 0,
      needsSetup: !hasDetails && Number(earned.total) > 0
    });
  } catch (error) {
    // 判定できないときは促さない。誤った催促は「登録したのにまた言われる」となり信用を落とす
    console.error('Get payout status error:', error.message);
    res.json({ hasDetails: true, hasEarnings: false, needsSetup: false });
  }
});

/**
 * GET /api/users/earnings-summary
 * ダッシュボードに出す「自分の取り分」の合計。本人の分だけを返す。
 *
 * 売上の正は revenue_splits（購入のたびに取り分を1行ずつ記録。返金はマイナス行で打ち消す）。
 * 以前のダッシュボードは author_analytics_daily を読んでいたが、この表に書き込む処理は
 * どこにも無く、売れても「総収益 ¥0」のままだった（2026-11-21）。
 *
 * 通貨は混ぜない（1作品1通貨。円の本とドルの本があれば2行になる）。
 *   totals: 通貨ごとの合計と、まだ支払われていない額（payout_run_id が空のもの）
 *   byWork: 作品ごと・通貨ごとの合計と、売れた回数（返金ぶんは差し引く）
 */
router.get('/earnings-summary', authenticate, async (req, res) => {
  try {
    const totals = (await db.query(
      `SELECT COALESCE(currency, 'USD') AS currency,
              COALESCE(SUM(amount), 0) AS total,
              COALESCE(SUM(amount) FILTER (WHERE payout_run_id IS NULL), 0) AS unpaid
         FROM revenue_splits
        WHERE recipient_id = $1
        GROUP BY COALESCE(currency, 'USD')
        ORDER BY SUM(amount) DESC`,
      [req.user.userId]
    )).rows;

    const byWork = (await db.query(
      `SELECT rs.work_id, w.title, COALESCE(rs.currency, 'USD') AS currency,
              COALESCE(SUM(rs.amount), 0) AS total,
              COUNT(*) FILTER (WHERE rs.amount > 0) - COUNT(*) FILTER (WHERE rs.amount < 0) AS sales
         FROM revenue_splits rs
         LEFT JOIN works w ON w.work_id = rs.work_id
        WHERE rs.recipient_id = $1
        GROUP BY rs.work_id, w.title, COALESCE(rs.currency, 'USD')
        ORDER BY SUM(rs.amount) DESC
        LIMIT 100`,
      [req.user.userId]
    )).rows;

    res.json({
      totals: totals.map(r => ({ currency: r.currency, total: Number(r.total), unpaid: Number(r.unpaid) })),
      byWork: byWork.map(r => ({
        workId: r.work_id, title: r.title, currency: r.currency,
        total: Number(r.total), sales: Math.max(0, Number(r.sales))
      }))
    });
  } catch (error) {
    console.error('Get earnings summary error:', error.message);
    res.status(500).json({ error: 'Failed to load earnings', code: 'EARNINGS_LOAD_FAILED' });
  }
});

/**
 * PUT /api/users/payout-details
 * 受取口座の登録・更新（upsert）。月次の手動送金（Wise一括）の宛先になる
 */
router.put('/payout-details', authenticate, async (req, res) => {
  try {
    const { account_holder, beneficiary_address, bank_country, account_currency, bank_name,
            branch_info, account_number, account_type, extra_info, allow_small_payout } = req.body;
    const required = { account_holder, bank_country, account_currency, bank_name, account_number };
    for (const [key, value] of Object.entries(required)) {
      if (!value || !String(value).trim()) {
        return res.status(400).json({ error: `${key} is required` });
      }
    }
    const currency = String(account_currency).trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency)) {
      return res.status(400).json({ error: 'Invalid currency code' });
    }
    // 制裁の対象国の口座へは払えない（Wiseが送らない・送ろうとすると当社の口座が止まる）。
    // 登録の時点で断る。理由と一覧は config/sanctions.js
    const { blockedCountryOf, payoutDetailsBlocked, REGION_BLOCK_BODY } = require('../config/sanctions');
    const blockedBy = blockedCountryOf(req) ? 'visitor_country'
      : payoutDetailsBlocked({ bank_country, account_number, account_currency: currency });
    if (blockedBy) {
      console.warn(`Payout details refused (region): user=${req.user.userId} reason=${blockedBy}`);
      return res.status(451).json({ ...REGION_BLOCK_BODY, code: 'PAYOUT_REGION_NOT_SUPPORTED',
        error: 'We cannot send payouts to bank accounts in this country or region.' });
    }
    // 日本円の口座は、銀行コード4桁・支店コード3桁・口座種別が無いとWiseで送れない
    // （名前だけ書かれると、送金ファイルのその列が空になる）。画面でも同じ確認をしている
    if (currency === 'JPY') {
      const half = (v) => String(v || '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xFEE0));
      const group = (v, len) => new RegExp(`(^|[^0-9])[0-9]{${len}}([^0-9]|$)`).test(half(v));
      if (!group(bank_name, 4)) return res.status(400).json({ error: 'bank_name must include the 4-digit bank code' });
      if (!group(branch_info, 3)) return res.status(400).json({ error: 'branch_info must include the 3-digit branch code' });
      if (!account_type) return res.status(400).json({ error: 'account_type is required for JPY accounts' });
    }
    const clip = (v, n) => {
      if (v == null) return null;
      const s = String(v).trim();
      return s ? s.slice(0, n) : null;
    };
    // 口座番号などは暗号化して保存（services/fieldCrypto.js）。長さの制限は暗号化の前に掛ける
    const secret = (v, n) => encryptField(clip(v, n));
    await db.query(
      `INSERT INTO user_payout_details
         (user_id, method, account_holder, beneficiary_address, bank_country, account_currency, bank_name,
          branch_info, account_number, account_type, extra_info, allow_small_payout)
       VALUES ($1, 'bank', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       ON CONFLICT (user_id) DO UPDATE SET
         account_holder = EXCLUDED.account_holder,
         beneficiary_address = EXCLUDED.beneficiary_address,
         bank_country = EXCLUDED.bank_country,
         account_currency = EXCLUDED.account_currency,
         bank_name = EXCLUDED.bank_name,
         branch_info = EXCLUDED.branch_info,
         account_number = EXCLUDED.account_number,
         account_type = EXCLUDED.account_type,
         extra_info = EXCLUDED.extra_info,
         allow_small_payout = EXCLUDED.allow_small_payout,
         updated_at = CURRENT_TIMESTAMP`,
      [req.user.userId, clip(account_holder, 200), secret(beneficiary_address, 300), clip(bank_country, 60), currency,
       clip(bank_name, 200), secret(branch_info, 200), secret(account_number, 120),
       clip(account_type, 20), secret(extra_info, 300), !!allow_small_payout]
    );
    res.json({ success: true });
  } catch (error) {
    console.error('Save payout details error:', error);
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

/**
 * PUT /api/users/notifications
 * Update notification settings
 */
router.put('/notifications', authenticate, async (req, res) => {
  try {
    const {
      notify_updates,
      notify_comments,
      notify_sales,
      notify_translation,
      notify_marketing
    } = req.body;

    // Check if notification_settings column exists, if not use json
    const result = await db.query(
      `UPDATE users
       SET notification_settings = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $2
       RETURNING user_id`,
      [
        JSON.stringify({
          updates: notify_updates,
          comments: notify_comments,
          sales: notify_sales,
          translation: notify_translation,
          marketing: notify_marketing
        }),
        req.user.userId
      ]
    );

    res.json({
      success: true,
      message: 'Notification settings updated'
    });
  } catch (error) {
    // If notification_settings column doesn't exist, just return success
    // (settings will be implemented later)
    res.json({
      success: true,
      message: 'Notification settings updated'
    });
  }
});

/**
 * GET /api/users/purchases
 * Get user's purchase history
 */
router.get('/purchases', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
        p.purchase_id as id,
        p.work_id,
        w.title as work_title,
        w.cover_image,
        w.cover_image_url,
        w.language,
        w.original_language,
        COALESCE(NULLIF(w.author_name, ''), u.pen_name, u.first_name || ' ' || u.last_name) as author_name,
        p.amount,
        p.currency,
        p.payment_method,
        p.payment_status,
        p.created_at as purchased_at,
        p.transaction_id,
        COALESCE(NULLIF(g_from.pen_name, ''), TRIM(g_from.first_name || ' ' || g_from.last_name)) as gift_from,
        g.message as gift_message
       FROM purchases p
       LEFT JOIN works w ON p.work_id = w.work_id
       LEFT JOIN users u ON w.author_id = u.user_id
       -- プレゼントで受け取った作品には贈り主を添える（ライブラリで🎁表示）
       LEFT JOIN gifts g ON g.work_id = p.work_id AND g.recipient_id = p.user_id AND g.status = 'delivered'
       LEFT JOIN users g_from ON g_from.user_id = g.sender_id
       WHERE p.user_id = $1
         -- 無料で入手した作品は、著者が削除したらライブラリからも外す（もう読めないため）。
         -- お金を払って買った作品は、削除後も残る
         AND (w.status IS DISTINCT FROM 'deleted' OR p.payment_method IS DISTINCT FROM 'free')
       ORDER BY p.created_at DESC
       LIMIT 50`,
      [req.user.userId]
    );

    res.json({
      success: true,
      purchases: result.rows
    });
  } catch (error) {
    // If purchases table doesn't exist, return empty
    res.json({
      success: true,
      purchases: []
    });
  }
});

/**
 * GET /api/users/purchases/:purchaseId/receipt
 * Generate and display receipt HTML (can be printed as PDF by browser)
 */
router.get('/purchases/:purchaseId/receipt', authenticate, async (req, res) => {
  try {
    const { purchaseId } = req.params;
    const lang = req.query.lang || 'ja'; // Default to Japanese

    // Get purchase details
    const result = await db.query(
      `SELECT
        p.purchase_id,
        p.amount,
        p.currency,
        p.payment_method,
        p.created_at,
        p.transaction_id,
        w.title as work_title,
        u.email,
        u.first_name,
        u.last_name
       FROM purchases p
       LEFT JOIN works w ON p.work_id = w.work_id
       LEFT JOIN users u ON p.user_id = u.user_id
       WHERE p.purchase_id = $1 AND p.user_id = $2`,
      [purchaseId, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Purchase not found' });
    }

    const purchase = result.rows[0];

    // Generate receipt HTML using the receipt generator service
    const { generateReceiptHTML } = require('../services/receipt-generator');
    const receiptHtml = generateReceiptHTML(purchase, lang);

    // Send as HTML (can be printed as PDF by browser)
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(receiptHtml);

  } catch (error) {
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

/**
 * POST /api/users/data-deletion-request
 * 個人データの削除依頼（アカウントは残す）。自動では消さず、運営（info@auctlect.com）に届けて
 * 人が30日以内に対応する。運営に届かなかったときは「受け付けた」と返さない
 * （以前はこの受け口が無く、依頼がどこにも届かないのに画面だけ「受け付けました」と出ることがあった）。
 */
const DATA_DELETION_REASONS = ['no-longer-needed', 'privacy-concern', 'data-accuracy', 'other'];
const dataDeletionLastSent = new Map(); // userId -> 時刻。連打で運営の受信箱が埋まらないように（再起動で消えてよい）
router.post('/data-deletion-request', authenticate, async (req, res) => {
  try {
    const userId = req.user.userId;
    const last = dataDeletionLastSent.get(userId);
    if (last && Date.now() - last < 10 * 60 * 1000) {
      // 直前に同じ依頼が届いている。二重に送らず、受け付け済みとして返す
      return res.json({ success: true, alreadyReceived: true });
    }

    const u = (await db.query(
      'SELECT email, first_name, last_name FROM users WHERE user_id = $1', [userId]
    )).rows[0];
    if (!u) return res.status(404).json({ error: 'User not found' });

    const reason = DATA_DELETION_REASONS.includes(req.body && req.body.reason) ? req.body.reason : '(none)';
    const now = new Date();
    const due = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const ymd = d => d.toISOString().slice(0, 10);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const lines = [
      '利用者から「個人データの削除」の依頼が届きました（アカウントは残す依頼です）。',
      `対応期限: ${ymd(due)}（受付 ${ymd(now)} から30日）`,
      '',
      `ユーザーID: ${userId}`,
      `メール: ${u.email}`,
      `名前: ${u.first_name || ''} ${u.last_name || ''}`,
      `理由: ${reason}`,
      '',
      '対象: 氏名・住所・連絡先、閲覧・検索の履歴、Cookie関連、分析・トラッキングのデータ。',
      '残すもの: アカウント、購入した作品、投稿したコンテンツ。税務上の保存義務がある記録。',
      '対応が済んだら、本人にメールで知らせてください。'
    ];
    const sent = await sendEmail(
      'info@auctlect.com',
      `【要対応・期限 ${ymd(due)}】個人データ削除の依頼`,
      lines.join('\n'),
      `<div style="font-family: sans-serif;">${lines.map(l => l ? `<p style="margin:4px 0;">${esc(l)}</p>` : '<br>').join('')}</div>`
    );
    if (!sent.success) {
      return res.status(502).json({ success: false, error: 'Could not deliver the request. Please try again later or email info@auctlect.com.' });
    }
    dataDeletionLastSent.set(userId, Date.now());

    // 本人への控え（届かなくても依頼自体は運営に届いている）
    sendEmail(
      u.email,
      '個人データ削除のご依頼を受け付けました / We received your data deletion request - AuctLect',
      `${u.first_name || 'お客'}様\n\n個人データ削除のご依頼を受け付けました。${ymd(due)} までに対応し、完了しましたらメールでお知らせします。\nアカウント、購入した作品、投稿したコンテンツは残ります。\n心当たりがない場合は info@auctlect.com までご連絡ください。\n\n---\nWe received your request to delete your personal data. We will complete it by ${ymd(due)} and email you when it is done.\nYour account, purchased works and published content are kept.\nIf this was not you, contact info@auctlect.com.\n\nAuctLect`,
      `<div style="font-family: sans-serif; max-width: 600px;">
         <p>${esc(u.first_name || 'お客')}様</p>
         <p>個人データ削除のご依頼を受け付けました。<strong>${ymd(due)}</strong> までに対応し、完了しましたらメールでお知らせします。<br>アカウント、購入した作品、投稿したコンテンツは残ります。</p>
         <p style="color:#666;">心当たりがない場合は info@auctlect.com までご連絡ください。</p>
         <hr>
         <p>We received your request to delete your personal data. We will complete it by <strong>${ymd(due)}</strong> and email you when it is done. Your account, purchased works and published content are kept.</p>
         <p style="color:#666;">If this was not you, contact info@auctlect.com.</p>
       </div>`
    ).catch(() => {});

    console.log(`Data deletion request: user=${userId}, reason=${reason}, due=${ymd(due)}`);
    res.json({ success: true, dueDate: ymd(due) });
  } catch (error) {
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

/**
 * POST /api/users/delete-request
 * Request account deletion (sends confirmation email)
 */
router.post('/delete-request', authenticate, async (req, res) => {
  try {
    // Get user info
    const userResult = await db.query(
      'SELECT email, first_name FROM users WHERE user_id = $1',
      [req.user.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    // Generate deletion token
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Store deletion request
    await db.query(
      `INSERT INTO account_deletion_requests (user_id, token, expires_at)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE SET token = $2, expires_at = $3, created_at = CURRENT_TIMESTAMP`,
      [req.user.userId, token, expiresAt]
    );

    // Send confirmation email
    const deleteLink = `${process.env.FRONTEND_URL || 'http://localhost:8000'}/pages/confirm-delete.html?token=${token}`;

    await sendEmail(
      user.email,
      '【重要】アカウント削除の確認 - AuctLect',
      `${user.first_name || 'お客'}様\n\nアカウント削除のリクエストを受け付けました。\n\n削除を確定するには、以下のリンクをクリックしてください：\n${deleteLink}\n\nこのリンクは24時間有効です。\n\n心当たりがない場合は、このメールを無視してください。\n\nAuctLect サポートチーム`,
      `<h2>アカウント削除の確認</h2>
       <p>${user.first_name || 'お客'}様</p>
       <p>アカウント削除のリクエストを受け付けました。</p>
       <p>削除を確定するには、以下のボタンをクリックしてください：</p>
       <a href="${deleteLink}" style="background: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block; margin: 20px 0;">アカウントを削除する</a>
       <p style="color: #666;">このリンクは24時間有効です。</p>
       <p style="color: #666;">心当たりがない場合は、このメールを無視してください。</p>
       <hr>
       <p style="color: #999; font-size: 12px;">AuctLect サポートチーム</p>`
    );

    res.json({
      success: true,
      message: 'Deletion confirmation email sent'
    });

  } catch (error) {
    // If table doesn't exist, create it
    if (error.code === '42P01') {
      await db.query(`
        CREATE TABLE IF NOT EXISTS account_deletion_requests (
          id SERIAL PRIMARY KEY,
          user_id UUID NOT NULL UNIQUE REFERENCES users(user_id),
          token VARCHAR(64) NOT NULL,
          expires_at TIMESTAMP NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      // Retry
      return router.handle(req, res);
    }
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

/**
 * POST /api/users/confirm-delete
 * Confirm and execute account deletion
 */
router.post('/confirm-delete', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    // Verify token
    const result = await db.query(
      `SELECT user_id FROM account_deletion_requests
       WHERE token = $1 AND expires_at > NOW()`,
      [token]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired token' });
    }

    const userId = result.rows[0].user_id;

    // Get user email for final notification
    const userResult = await db.query(
      'SELECT email, first_name FROM users WHERE user_id = $1',
      [userId]
    );

    // 退会時の作品の扱いは、共同制作者がいるかどうかで分ける。
    //
    //  単独作品 → 非公開(archived)。支払先が失われたまま売れ続けるのを防ぐ。
    //             削除ではないので**購入済みの読者は引き続き読める**
    //             （works.jsのアクセス判定が購入済みを公開状態より優先する）
    //  共同制作作品 → **公開のまま販売を継続**。同意書「契約の終了」に
    //             「終了時点で既に公開されている翻訳作品は、指定された収益配分条件に
    //             基づき引き続き販売される」と定めており、著者の退会だけで
    //             翻訳者・編集者の取り分を止めるのは契約違反になるため。
    //             退会した著者の取り分も登録済みの口座へ通常どおり支払われる
    //             （payoutsはrevenue_splitsのみを見ておりログイン不要）
    const archived = (await db.query(
      `UPDATE works SET status = 'archived', updated_at = CURRENT_TIMESTAMP
       WHERE author_id = $1 AND status = 'published'
         AND NOT EXISTS (
           SELECT 1 FROM work_collaborators c
           WHERE c.work_id = works.work_id AND c.status = 'active' AND c.user_id <> $1
         )
       RETURNING work_id, title`,
      [userId]
    )).rows;

    // 販売を継続する共同制作作品。共同制作者には「継続する」ことを知らせる
    // （黙って著者が消えると、相手は何が起きたか分からないため）
    const kept = (await db.query(
      `SELECT DISTINCT w.work_id, w.title, c.user_id AS collaborator_id
       FROM works w
       JOIN work_collaborators c ON c.work_id = w.work_id
       WHERE w.author_id = $1 AND w.status = 'published'
         AND c.status = 'active' AND c.user_id <> $1`,
      [userId]
    )).rows;

    let notifiedCollaborators = 0;
    for (const k of kept) {
      try {
        await createNotification({
          userId: k.collaborator_id,
          type: 'system',
          title: '共同制作作品の著者が退会しました / The author of a work you worked on has left',
          message: `「${k.title}」の著者が退会しましたが、同意書に基づき販売と収益配分はこれまでどおり継続します。`,
          actionUrl: '/pages/dashboard.html',
          icon: 'fa-circle-info',
          email: {
            subject: `共同制作作品についてのお知らせ / ${k.title}`,
            lines: [
              `「${k.title}」の著者がAuctLectを退会しました。`,
              '同意書「契約の終了」の定めに従い、すでに公開されているこの作品は引き続き販売され、収益配分もこれまでどおりです。',
              'お手続きは必要ありません。'
            ],
            actionLabel: 'ダッシュボードを開く'
          }
        });
        notifiedCollaborators++;
      } catch (e) { console.error('Collaborator notice failed:', e.message); }
    }

    await db.query('DELETE FROM account_deletion_requests WHERE user_id = $1', [userId]);
    // 書きかけの原稿（下書き）は本人しか読めないもので、残す理由がないので退会と同時に消す
    await db.query('DELETE FROM manuscript_drafts WHERE user_id = $1', [userId]);
    // 連載のフォロー（だれが何を読んでいるかの記録）も残す理由がないので消す。
    // 本人の連載は、予約を取り消す（退会後に話が公開されないように）。連載のページは著者が退会すると出なくなる
    await db.query('DELETE FROM series_follows WHERE user_id = $1', [userId]);
    await db.query(`UPDATE works SET publish_at = NULL WHERE author_id = $1 AND publish_at IS NOT NULL`, [userId]);
    // プロフィール写真は公開の場所にあるので、退会と同時に消す（90日待つと、その間URLで見られてしまう）
    const avatar = (await db.query('SELECT profile_image_url FROM users WHERE user_id = $1', [userId])).rows[0];
    await db.query('UPDATE users SET account_status = $1, email = $2, deleted_at = NOW(), profile_image_url = NULL WHERE user_id = $3',
      ['deleted', `deleted_${userId}@deleted.local`, userId]);
    if (avatar) removeAvatarFile(avatar.profile_image_url);
    console.log(`Account deleted: user=${userId}, works archived=${archived.length}, works kept on sale=${kept.length}, collaborators notified=${notifiedCollaborators}`);

    // Send final confirmation
    if (userResult.rows.length > 0) {
      const user = userResult.rows[0];
      await sendEmail(
        user.email,
        'アカウント削除完了 - AuctLect',
        `${user.first_name || 'お客'}様\n\nアカウントの削除が完了しました。\n\nご利用いただきありがとうございました。\n\nAuctLect`,
        `<h2>アカウント削除完了</h2>
         <p>${user.first_name || 'お客'}様</p>
         <p>アカウントの削除が完了しました。</p>
         <p>ご利用いただきありがとうございました。</p>
         <p>AuctLect</p>`
      );
    }

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });

  } catch (error) {
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

/**
 * GET /api/users/:userId
 * Get public profile of any user
 */
/**
 * GET /api/users/lookup/by-identifier?identifier=<email or pen name>
 * メッセージの宛先解決用（要ログイン）。メールアドレスは完全一致のみ返す
 */
/**
 * GET /api/users/lookup/search?q=<部分文字列>
 * メッセージ宛先の候補検索（要ログイン）。
 * ペンネームは部分一致で検索できるが、メールアドレスは**完全一致のみ**
 * （部分一致を許すとメールアドレスの総当たり収集ができてしまうため）。
 */
router.get('/lookup/search', authenticate, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (q.length < 2) return res.json({ success: true, users: [] });
    const result = await db.query(
      // 氏名でも探せるようにする（ペンネーム未設定のアカウントは
      // display_nameが氏名になるため、氏名で引けないと事実上メール以外で辿れない）
      `SELECT user_id, COALESCE(NULLIF(pen_name, ''), TRIM(first_name || ' ' || last_name)) AS display_name
       FROM users
       WHERE (pen_name ILIKE '%' || $1 || '%'
              OR TRIM(first_name || ' ' || last_name) ILIKE '%' || $1 || '%'
              OR LOWER(email) = LOWER($1))
         AND account_status = 'active'
         AND user_id <> $2
       ORDER BY (LOWER(pen_name) = LOWER($1)) DESC, pen_name
       LIMIT 10`,
      [q, req.user.userId]
    );
    res.json({ success: true, users: result.rows });
  } catch (error) {
    console.error('User search error:', error);
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

router.get('/lookup/by-identifier', authenticate, async (req, res) => {
  try {
    const identifier = (req.query.identifier || '').trim();
    if (!identifier) return res.status(400).json({ error: 'identifier is required' });
    const result = await db.query(
      `SELECT user_id, COALESCE(pen_name, first_name || ' ' || last_name) AS display_name
       FROM users
       WHERE (LOWER(email) = LOWER($1) OR LOWER(pen_name) = LOWER($1))
         AND account_status = 'active'
       LIMIT 1`,
      [identifier]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ success: true, user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

router.get('/:userId', async (req, res) => {
  // ID の形でないもの（/avatar をそのまま開いた等）はDBに聞かずに404。エラーの記録を残さない
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(req.params.userId)) {
    return res.status(404).json({ error: 'User not found' });
  }
  try {
    const result = await db.query(
      // ログインなしで見られるので、ペンネームがある人の本名は返さない。
      // ペンネームが無い人は、氏名がそのままサイト上の表示名なので返す
      `SELECT u.user_id,
              CASE WHEN COALESCE(u.pen_name, '') = '' THEN u.first_name END AS first_name,
              CASE WHEN COALESCE(u.pen_name, '') = '' THEN u.last_name END AS last_name,
              u.pen_name,
              u.country_code, u.bio, u.profile_image_url, u.verified,
              array_agg(DISTINCT ur.role_type) as roles,
              COUNT(DISTINCT w.work_id) as work_count
       FROM users u
       LEFT JOIN user_roles ur ON u.user_id = ur.user_id AND ur.is_active = true
       LEFT JOIN works w ON w.author_id = u.user_id AND w.status = 'published'
       WHERE u.user_id = $1 AND u.account_status = 'active'
       GROUP BY u.user_id`,
      [req.params.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    res.status(500).json({ error: require('../utils/internalError')(error) });
  }
});

module.exports = router;
