/**
 * Magic Link Authentication Routes
 * Handles passwordless login with account recovery options
 */

const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { sendEmail, templates } = require('../config/email');
const { loginLimiter, registerLimiter, emailRequestLimiter } = require('../middleware/rateLimits');
const { authenticate } = require('../middleware/auth');

// Configuration
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8000';
const MAGIC_LINK_EXPIRY = 15 * 60 * 1000; // 15 minutes
const BACKUP_CODE_COUNT = 10;
const MAX_RECOVERY_ATTEMPTS = 3;
const LOCKOUT_DURATION = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Generate a secure random token
 */
function generateToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Generate backup codes
 */
function generateBackupCodes(count = BACKUP_CODE_COUNT) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
    const part3 = crypto.randomBytes(2).toString('hex').toUpperCase();
    codes.push(`${part1}-${part2}-${part3}`);
  }
  return codes;
}

/**
 * Hash a value (for tokens, codes, answers)
 */
async function hashValue(value) {
  return bcrypt.hash(value.toLowerCase().trim(), 10);
}

/**
 * Verify a hashed value
 */
async function verifyHash(value, hash) {
  return bcrypt.compare(value.toLowerCase().trim(), hash);
}

/**
 * POST /api/auth-magic/register — 2026-11-28 に閉じた。
 *
 * 送られてきた role を確かめずに保存していたため、role: 'admin' で登録して
 * 確認メールのリンクを押すと管理者になれた。画面からは使われていない古い入口。
 * 登録は /api/auth/register（役割を author/translator/editor/reader に限定）だけにする。
 * 復活させないこと。
 */
router.post('/register', (req, res) => {
  res.status(410).json({ error: 'This endpoint has been retired. Please register at /api/auth/register.' });
});

/**
 * POST /api/auth-magic/login
 * Request a magic link for login
 */
router.post('/login', emailRequestLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const userResult = await db.query(
      `SELECT user_id, email, first_name, email_verified FROM users
       WHERE email = $1 AND account_status = 'active'`,
      [String(email).toLowerCase()]
    );

    if (userResult.rows.length === 0) {
      return res.json({ 
        success: true, 
        message: 'If this email is registered, a login link will be sent.' 
      });
    }

    const user = userResult.rows[0];

    const token = generateToken();
    const tokenHash = await hashValue(token);
    const expiresAt = new Date(Date.now() + MAGIC_LINK_EXPIRY);

    await db.query(
      'UPDATE magic_links SET is_used = TRUE WHERE user_id = $1 AND is_used = FALSE',
      [user.user_id]
    );

    await db.query(
      'INSERT INTO magic_links (user_id, token_hash, expires_at, link_type) VALUES ($1, $2, $3, $4)',
      [user.user_id, tokenHash, expiresAt, 'login']
    );

    const loginLink = `${FRONTEND_URL}/pages/magic-login.html?token=${token}&email=${encodeURIComponent(email)}`;

    await sendEmail(
      email,
      'Your AuctLect Login Link',
      `Click here to log in:\n${loginLink}\n\nThis link expires in 15 minutes.\n\nIf you didn't request this, please ignore this email.`,
      `<h2>Log in to AuctLect</h2>
       <p>Click the button below to log in:</p>
       <a href="${loginLink}" style="background: #8B7355; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;">Log In to AuctLect</a>
       <p style="color: #666; font-size: 14px;">This link expires in 15 minutes.</p>
       <p style="color: #666; font-size: 14px;">If you didn't request this, please ignore this email.</p>`
    );

    res.json({
      success: true,
      message: 'If this email is registered, a login link will be sent.'
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal error' });
  }
});

/**
 * POST /api/auth-magic/verify
 * Verify a magic link token and log in
 */
router.post('/verify', loginLimiter, async (req, res) => {
  try {
    const { token, email } = req.body;

    if (!token || !email) {
      return res.status(400).json({ error: 'Token and email are required' });
    }

    const userResult = await db.query(
      `SELECT user_id, email, first_name, last_name, role FROM users
       WHERE email = $1 AND account_status = 'active'`,
      [String(email).toLowerCase()]
    );

    if (userResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired link' });
    }

    const user = userResult.rows[0];

    // パスワード再設定リンク(reset_password)はここでは受け付けない。
    // 受け付けると「再設定用に送ったリンクでそのままログインできる」ことになり、
    // 用途の分離（ログイン用リンク／再設定用リンク）が崩れるため
    const linkResult = await db.query(
      `SELECT link_id, token_hash, link_type FROM magic_links
       WHERE user_id = $1 AND is_used = FALSE AND expires_at > NOW()
         AND link_type <> 'reset_password'
       ORDER BY created_at DESC LIMIT 1`,
      [user.user_id]
    );

    if (linkResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired link' });
    }

    const link = linkResult.rows[0];

    const isValid = await verifyHash(token, link.token_hash);
    if (!isValid) {
      return res.status(400).json({ error: 'Invalid or expired link' });
    }

    await db.query(
      'UPDATE magic_links SET is_used = TRUE, used_at = NOW() WHERE link_id = $1',
      [link.link_id]
    );

    if (link.link_type === 'verify_email') {
      await db.query(
        'UPDATE users SET email_verified = TRUE WHERE user_id = $1',
        [user.user_id]
      );
    }

    const jwtToken = jwt.sign(
      { userId: user.user_id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      token: jwtToken,
      user: {
        userId: user.user_id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role
      }
    });

  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ error: 'Internal error' });
  }
});

/**
 * /api/auth-magic/recover/* — 2026-11-28 に閉じた。
 *
 * 「秘密の質問」3つに答えるだけでメールアドレスを書き換えられ（＝乗っ取り）、
 * 回数制限のない入口もあった。秘密の質問は今の基準では本人確認として認められていない。
 * アカウントの復旧は「パスワードの再設定」（/api/auth/forgot-password）と
 * 「メールでログイン」（/api/auth-magic/login）で行う。復活させないこと。
 */
router.all('/recover/*', (req, res) => {
  res.status(410).json({ error: 'Account recovery by backup code or security questions has been retired. Please use password reset.' });
});

/**
 * POST /api/auth-magic/backup-codes/regenerate
 * Generate new backup codes (requires authentication)
 */
router.post('/backup-codes/regenerate', authenticate, async (req, res) => {
  try {
    const decoded = req.user;

    await db.query('DELETE FROM backup_codes WHERE user_id = $1', [decoded.userId]);

    const backupCodes = generateBackupCodes();
    for (const code of backupCodes) {
      const codeHash = await hashValue(code);
      await db.query(
        'INSERT INTO backup_codes (user_id, code_hash) VALUES ($1, $2)',
        [decoded.userId, codeHash]
      );
    }

    res.json({
      success: true,
      message: 'New backup codes generated',
      backupCodes: backupCodes
    });

  } catch (error) {
    console.error('Regenerate backup codes error:', error);
    res.status(500).json({ error: 'Internal error' });
  }
});

/**
 * GET /api/auth-magic/backup-codes/count
 * Get remaining backup code count (requires authentication)
 */
router.get('/backup-codes/count', async (req, res) => {
  try {
    // Try session auth first
    let userId = null;
    
    if (req.session && req.session.userId) {
      userId = req.session.userId;
    } else {
      // Try JWT auth
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = decoded.userId;
      }
    }
    
    if (!userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const result = await db.query(
      'SELECT COUNT(*) as count FROM backup_codes WHERE user_id = $1 AND is_used = FALSE',
      [userId]
    );

    res.json({
      success: true,
      count: parseInt(result.rows[0].count)
    });

  } catch (error) {
    console.error('Get backup code count error:', error);
    // Return 0 if table doesn't exist
    res.json({ success: true, count: 0 });
  }
});

module.exports = router;
