-- 068: 連載（シリーズ）・予約公開・フォロー
--
-- 連載 = 入れ物。各話 = いまの「作品」（works）1つ。
-- 各話が works の行のままなので、購入・試し読み・リーダー・翻訳・収益分配・削除の決まりは
-- 何も変えずにそのまま使える（各話は無料か単品で売る。先払い・月額は作らない）。
--
-- ・series           … 連載そのもの（題名・説明・表紙・更新の間隔・状態）
-- ・works.series_id  … この作品が属する連載（無ければ単独の作品）
-- ・works.episode_no … 連載の中での話数
-- ・works.publish_at … 予約公開の日時。**状態は draft のまま**この列に日時を入れておき、
--                      時刻が来たら scripts/publish-scheduled.js が published に変える。
--                      状態の種類を増やさないので、「公開中だけ出す」既存の絞り込みはそのまま正しい
-- ・works.episode_announced_at … フォローしている人に知らせた日時（二重に知らせないための印）
-- ・series_follows   … だれがどの連載をフォローしているか
--
-- 何度流しても安全。

CREATE TABLE IF NOT EXISTS series (
    series_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id       UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title           VARCHAR(300) NOT NULL,
    description     TEXT NOT NULL DEFAULT '',
    cover_image     VARCHAR(500),
    language        VARCHAR(10) NOT NULL DEFAULT 'ja',
    -- 更新の間隔（作家の約束。自動で話が出るわけではない）
    cadence         VARCHAR(20) NOT NULL DEFAULT 'irregular'
                    CHECK (cadence IN ('daily', 'every2days', 'weekly', 'biweekly', 'monthly', 'quarterly', 'irregular')),
    -- ongoing=連載中 / hiatus=お休み中 / completed=完結
    status          VARCHAR(20) NOT NULL DEFAULT 'ongoing'
                    CHECK (status IN ('ongoing', 'hiatus', 'completed')),
    -- 作家が手で入れる「次回の予定」。予約済みの話があれば、そちらの日時を優先して見せる
    next_episode_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_series_author ON series (author_id, updated_at DESC);

ALTER TABLE works ADD COLUMN IF NOT EXISTS series_id UUID REFERENCES series(series_id) ON DELETE SET NULL;
ALTER TABLE works ADD COLUMN IF NOT EXISTS episode_no INTEGER;
ALTER TABLE works ADD COLUMN IF NOT EXISTS publish_at TIMESTAMPTZ;
ALTER TABLE works ADD COLUMN IF NOT EXISTS episode_announced_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_works_series ON works (series_id, episode_no) WHERE series_id IS NOT NULL;
-- 予約公開の処理が数分おきに見る（予約のある下書きだけ）
CREATE INDEX IF NOT EXISTS idx_works_publish_at ON works (publish_at) WHERE publish_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS series_follows (
    series_id     UUID NOT NULL REFERENCES series(series_id) ON DELETE CASCADE,
    user_id       UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    -- 新しい話をメールでも受け取るか（既定は画面の通知だけ）
    email_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (series_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_series_follows_user ON series_follows (user_id);

-- 本番ではアプリ用の利用者（auctlect）と表の持ち主が違うことがある（migration 053 と同じ理由）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auctlect') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON series, series_follows TO auctlect;
    END IF;
END $$;
