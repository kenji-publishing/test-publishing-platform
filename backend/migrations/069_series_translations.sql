-- 069: 連載の題名とあらすじの翻訳
--
-- 連載（series）の題名とあらすじは、連載を作った言語で1つだけだった。
-- 話の翻訳版を別の言語で読む読者にも連載の題名が分かるよう、言語ごとの題名とあらすじを作家が登録できるようにする。
-- 話の本文の翻訳（works.original_work_id）とは別物。ここに入るのは連載の題名とあらすじだけ。
-- 連載を消すと一緒に消える。何度実行しても同じ結果になる。

CREATE TABLE IF NOT EXISTS series_translations (
    series_id   UUID NOT NULL REFERENCES series(series_id) ON DELETE CASCADE,
    language    VARCHAR(10) NOT NULL,
    title       VARCHAR(300) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (series_id, language)
);

-- 本番ではアプリ用の利用者（auctlect）と表の持ち主が違うことがある（migration 053 と同じ理由）
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'auctlect') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON series_translations TO auctlect;
    END IF;
END $$;
