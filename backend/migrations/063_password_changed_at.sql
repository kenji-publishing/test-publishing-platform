-- 063: パスワードを変えた時刻
--
-- ログインの証明（トークン）は7日間有効。パスワードを変えても、それより前に
-- 発行された証明がそのまま使えると、「盗まれたかもしれないので変えた」のに
-- 盗んだ側は使い続けられる。変えた時刻を残し、それより古い証明を
-- middleware/auth.js の authenticate が断る。
--
-- 何度流しても安全。既存の行は NULL（＝これまでの証明はそのまま有効）。

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;
