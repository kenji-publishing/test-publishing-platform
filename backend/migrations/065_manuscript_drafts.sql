-- 065: 書きかけの原稿（下書き）をアカウントに保存する
--
-- テキストエディター（pages/editor.html）の下書きは、これまでブラウザの中
-- （localStorage）に1つだけ保存していた。別の端末で続きが書けず、
-- 閲覧データを消すと原稿も消え、2作目を書くと1作目が上書きされた。
-- サーバーに置き、1人で複数の下書きを持てるようにする。
--
-- ・公開された作品（works）とは別物。だれにも公開されず、本人だけが読める。
-- ・1人あたりの件数と1件の大きさは routes/drafts.js で制限している。
-- ・退会すると同時に消す（routes/users.js）。利用者が消えた場合に備えて CASCADE も付ける。
--
-- 何度流しても安全。

CREATE TABLE IF NOT EXISTS manuscript_drafts (
    draft_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title        VARCHAR(300) NOT NULL DEFAULT '',
    content_html TEXT NOT NULL DEFAULT '',
    char_count   INTEGER NOT NULL DEFAULT 0,
    excerpt      VARCHAR(200) NOT NULL DEFAULT '',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_manuscript_drafts_user
    ON manuscript_drafts (user_id, updated_at DESC);
