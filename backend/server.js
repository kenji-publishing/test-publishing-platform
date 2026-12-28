/**
 * AuctLect Platform - Main Server
 * 
 * This is the entry point for the backend API server.
 * It sets up Express, connects to PostgreSQL, and defines all routes.
 */

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

// Fail fast if the JWT secret is missing. Without this, signing/verifying
// would either crash per-request or (with a hardcoded fallback) let anyone
// forge admin tokens. Refusing to start is the only safe behavior.
if (!process.env.JWT_SECRET) {
  console.error('❌ FATAL: JWT_SECRET is not set. Add it to backend/.env before starting the server.');
  process.exit(1);
}

// Import database connection
const db = require('./config/database');
const { RATES: CURRENCY_RATES, currencyForCountry } = require('./config/currencies');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const workRoutes = require('./routes/works');
const translationRoutes = require('./routes/translations');
const paymentRoutes = require('./routes/payments');
const aiTranslationRoutes = require('./routes/ai-translation');
const aiEditorRoutes = require('./routes/ai-editor');
const aiToolsRoutes = require('./routes/ai-tools');
const agreementRoutes = require('./routes/agreements');
const notificationRoutes = require('./routes/notifications');
const authMagicRoutes = require('./routes/auth-magic');
const moderationRoutes = require('./routes/moderation');
const revenueRoutes = require('./routes/revenue');
const messagesRoutes = require('./routes/messages');
const interactionsRoutes = require('./routes/interactions');
const adminRoutes = require('./routes/admin');
const financeRoutes = require('./routes/finance');
const payoutRoutes = require('./routes/payouts');
const inquiryRoutes = require('./routes/inquiries');
const reportRoutes = require('./routes/reports');
const dmcaRoutes = require('./routes/dmca');
const translationQueueRoutes = require('./routes/translation-queue');
const translatorMarketplaceRoutes = require('./routes/translator-marketplace');
const editorDirectoryRoutes = require('./routes/editors');
const readerFeedbackRoutes = require('./routes/reader-feedback');
const supportRoutes = require('./routes/support');
const analyticsRoutes = require('./routes/analytics');
const draftRoutes = require('./routes/drafts');
const seriesRoutes = require('./routes/series');

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Make db pool available to routes
app.set('db', db.pool);

// 何で作られているかを名乗らない（X-Powered-By: Express を出さない）
app.disable('x-powered-by');

// ブラウザ向けの安全ヘッダー（APIと /uploads の応答に付く。画面のHTMLは nginx 側で付ける）
//   nosniff          … 中身を推測して別の種類として開かせない
//   X-Frame-Options  … よそのサイトの枠の中に表示させない（だまして押させる手口の対策）
//   Referrer-Policy  … 外のサイトへ移るとき、見ていたページのURLを渡さない
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:8000',
  credentials: true
}));

// Stripe webhook needs raw body for signature verification
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }));

// SESの不達通知（SNS）。署名の検証に生の本文が要るので、JSONパーサより前に登録する。
// SNSは Content-Type: text/plain で送ってくることがあり、express.json では読めない
const sesWebhookRoutes = require('./routes/ses-webhook');
app.use('/api/ses', sesWebhookRoutes);

// Long manuscripts exceed the 100kb default; nginx caps requests at 15M
app.use(express.json({ limit: '15mb' }));
// よく出るエラー文に目印（code）を付ける。画面がそれを見て利用者の言語で出す（config/errorCodes.js）
app.use(require('./config/errorCodes').attachErrorCodes);
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// /uploads でそのまま配信するのは、だれに見られてもよい表紙と挿絵だけ（許可リスト）。
// それ以外は 404:
//   manga-pages/   販売中のマンガのページ → /api/works/:id/pages/:n/image（購入者・著者・管理者）
//                                         /api/works/:id/preview/pages/:n/image（試し読みの範囲だけ）
//   manga-orders/  翻訳を依頼された未公開の原稿 → /api/ai-tools/orders/:id/page/:n（依頼者・管理者）
//   manga-staging/ 依頼前の原稿の一時置き場
//   verification/  本人確認の書類（2026-10に廃止）
// 「隠す場所を並べる」形にすると、新しい置き場を作ったときに漏れるので、逆にしてある。
// static の根っこはフォルダごとに分けること。uploads/ を根にすると
// /uploads/covers/../manga-pages/... で隣のフォルダに抜けられる（実際に試して抜けた）。
// nginx 側でも同じ場所を 404 にしている（deploy/nginx-auctlect.conf）
// avatars/ はプロフィール写真（ナビバーのアイコン）。routes/users.js が中身を画像か確かめてから置く
const PUBLIC_UPLOAD_DIRS = ['covers', 'illustrations', 'avatars'];
for (const dir of PUBLIC_UPLOAD_DIRS) {
    app.use(`/uploads/${dir}`, express.static(path.join(__dirname, 'uploads', dir), {
        // 拡張子どおりの種類として扱わせる（中身を推測して HTML として開かせない）
        setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff')
    }));
}
app.use('/uploads', (req, res) => res.status(404).end());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/works', workRoutes);
app.use('/api/translations', translationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ai-translation', aiTranslationRoutes);
app.use('/api/ai-editor', aiEditorRoutes);
app.use('/api/ai-tools', aiToolsRoutes);
app.use('/api/agreements', agreementRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/auth-magic', authMagicRoutes);
app.use('/api/moderation', moderationRoutes);
app.use('/api/revenue', revenueRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/interactions', interactionsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/payouts', payoutRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dmca', dmcaRoutes);
app.use('/api/translation-queue', translationQueueRoutes);
app.use('/api/translators', translatorMarketplaceRoutes);
app.use('/api/editors', editorDirectoryRoutes);
app.use('/api/feedback', readerFeedbackRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/drafts', draftRoutes);
app.use('/api/series', seriesRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'AuctLect API is running',
    timestamp: new Date().toISOString(),
    database: db.pool ? 'connected' : 'disconnected',
    // EU圏の購入をこのヘッダーで止めているので、届かなくなったら気づけるようにする。
    // 国名そのものは出さない（訪問者の所在地を返す必要はない）
    geo: req.headers['cf-ipcountry'] ? 'available' : 'unavailable'
  });
});

// 訪問者の国と、その国の通貨・為替レート。
// 作品の値段に「自分の通貨だといくらか」を添えるためだけに使う。
// 請求は作品に設定された通貨のまま（ここでは金額を決めない）
app.get('/api/geo', (req, res) => {
  const country = (req.headers['cf-ipcountry'] || '').toUpperCase();
  // 国ごとに答えが変わるので、途中の経路に保存させない
  // （英国の読者向けの答えを米国の読者に返してしまわないように）
  res.set('Cache-Control', 'private, no-store');
  res.json({
    country: country || null,
    currency: currencyForCountry(country),
    rates: CURRENCY_RATES
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to AuctLect API',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      users: '/api/users',
      works: '/api/works',
      translations: '/api/translations',
      admin: '/api/admin',
      moderation: '/api/moderation',
      finance: '/api/finance',
      dmca: '/api/dmca',
      translationQueue: '/api/translation-queue',
      translators: '/api/translators',
      feedback: '/api/feedback',
      support: '/api/support',
      analytics: '/api/analytics'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.path}`
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  
  // 500番台は内部の事情（SQLやファイルの場所）が混ざるので、外には決まった文だけ返す
  const status = err.status || 500;
  res.status(status).json({
    error: status >= 500 && process.env.NODE_ENV !== 'development'
      ? 'Internal Server Error'
      : (err.message || 'Internal Server Error'),
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// VAT登録を有効にしたのに税率表が埋まっていない、という事故をここで止める。
// 決済のたびに気づくのでは遅い。起動しなければ必ず気づく。
const { assertRateTableComplete, VAT_REGISTERED, missingCountries } = require('./config/vatRates');
assertRateTableComplete();

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 AuctLect API Server is running!`);
  console.log(`📍 URL: http://localhost:${PORT}`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`💾 Database: ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}`);
  console.log(`🧾 VAT: ${VAT_REGISTERED
    ? '登録済み（税率表 完備）'
    : `未登録のため課税なし（税率表は残り ${missingCountries().length} か国が未確認）`}`);
  console.log(`\n📚 Available endpoints:`);
  console.log(`   - GET  /api/health`);
  console.log(`   - POST /api/auth/register`);
  console.log(`   - POST /api/auth/login`);
  console.log(`   - GET  /api/users/profile`);
  console.log(`   - GET  /api/works`);
  console.log(`   - GET  /api/admin/stats`);
  console.log(`   - GET  /api/admin/users`);
  console.log(`   - GET  /api/moderation/admin/works`);
  console.log(`   - GET  /api/finance/admin/stats`);
  console.log(`   - GET  /api/dmca/admin/stats`);
  console.log(`   - GET  /api/dmca/admin/reports`);
  console.log(`   - GET  /api/translation-queue/admin/stats`);
  console.log(`   - GET  /api/translation-queue/admin/requests`);
  console.log(`   - GET  /api/translators`);
  console.log(`   - GET  /api/translators/:profileId`);
  console.log(`   - POST /api/feedback`);
  console.log(`   - GET  /api/feedback/work/:workId`);
  console.log(`   - GET  /api/support/faq/categories`);
  console.log(`   - GET  /api/support/faq`);
  console.log(`   - POST /api/support/tickets`);
  console.log(`   - GET  /api/analytics/author/overview`);
  console.log(`   - GET  /api/analytics/admin/overview`);
  console.log(`\n✨ Press Ctrl+C to stop\n`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n🛑 Shutting down gracefully...');
  db.pool.end(() => {
    console.log('✅ Database connection closed');
    process.exit(0);
  });
});

module.exports = app;
