-- 066: 削除された作品を、30日後に片付けられるようにする
--
-- 作品の削除は status='deleted' にするだけで、本文・表紙・マンガのページは
-- いつまでもサーバーに残っていた。プライバシーポリシー（6.1 投稿コンテンツ：削除から30日）
-- を守るため、scripts/retention.js が30日後に中身を消す。その目印になる2つの列を足す。
--
--   deleted_at         … 著者が削除した日時（ここから30日を数える）
--   content_removed_at … 中身を片付けた日時（片付け済みの目印。2度目は対象から外れる）
--
-- 購入した読者がいる作品は片付けない（利用規約 第4.3条(a)・第4.4条: 読み続けられる）。
-- 行そのものは残す（通報・取引の記録と、AI作品の公開数の数え方が works を見ているため）。
--
-- すでに削除済みの作品は、最後に更新された日時を削除日とみなす。
-- 何度流しても安全。

ALTER TABLE works ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP;
ALTER TABLE works ADD COLUMN IF NOT EXISTS content_removed_at TIMESTAMP;

UPDATE works
   SET deleted_at = COALESCE(updated_at, CURRENT_TIMESTAMP)
 WHERE status = 'deleted' AND deleted_at IS NULL;
