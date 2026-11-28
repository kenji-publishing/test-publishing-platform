/**
 * Authentication Middleware
 * 
 * Verifies JWT tokens and protects routes
 */

const jwt = require('jsonwebtoken');
const db = require('../config/database');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Verify JWT token from Authorization header
 *
 * トークンの署名だけでなく、毎回DBで「いまも有効なアカウントか」「いまの役割は何か」を確かめる。
 * トークンは7日間有効なので、署名だけを信じると
 *   - 停止・退会させたアカウントが最大7日使い続けられる
 *   - 管理者から外しても、古いトークンで管理者のままになる
 * 役割は必ずDBの値を使う（トークンに書かれた role は信用しない）。
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Authentication required',
        message: 'Please provide a valid token'
      });
    }

    const token = authHeader.split(' ')[1];

    // Verify token（方式を固定。別の方式で署名したトークンは受け付けない）
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });

    if (!decoded.userId || !UUID_RE.test(String(decoded.userId))) {
      return res.status(401).json({ error: 'Invalid token', message: 'The provided token is invalid' });
    }

    const result = await db.query(
      // password_changed_at は migration 063 で足した列。to_jsonb 経由で読むのは、
      // 列がまだ無いDBでも落ちないようにするため（ここが落ちると全員がログインできなくなる）
      `SELECT u.account_status, u.role,
              (to_jsonb(u)->>'password_changed_at')::timestamptz AS password_changed_at,
              (SELECT ur.role_type::text FROM user_roles ur
                WHERE ur.user_id = u.user_id AND ur.is_active = true LIMIT 1) AS role_type
       FROM users u WHERE u.user_id = $1`,
      [decoded.userId]
    );
    const account = result.rows[0];
    if (!account || account.account_status !== 'active') {
      return res.status(401).json({
        error: 'Account inactive',
        message: 'This account is no longer active. Please login again'
      });
    }

    // パスワードを変える前に発行された証明は使えない（盗まれた証明を、変更で無効にできるように）。
    // iat は秒単位なので、変更と同時に出した新しい証明を誤って断らないよう1秒の余裕を見る
    if (account.password_changed_at && decoded.iat &&
        decoded.iat * 1000 < new Date(account.password_changed_at).getTime() - 1000) {
      return res.status(401).json({
        error: 'Token expired',
        message: 'Your password was changed. Please login again'
      });
    }

    // Add user info to request（ログイン時と同じ順で役割を決める）
    req.user = { ...decoded, role: account.role || account.role_type || 'reader' };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired',
        message: 'Your session has expired. Please login again'
      });
    }

    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'The provided token is invalid'
      });
    }

    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication error' });
  }
};

/**
 * Check if user has specific role
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required'
      });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to access this resource'
      });
    }
    
    next();
  };
};

module.exports = {
  authenticate,
  authorize
};