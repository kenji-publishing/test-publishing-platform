#!/bin/bash
# サーバーの健康診断。
#
# 目的は「kenjiさんが毎日どこかを見に行かなくていい」ようにすること。
# ふだんは何も送らず、基準を超えたときだけメールで知らせる。
# 毎日届く正常メールは、すぐ読まれなくなって意味を失うため。
#
# 判定結果は常に health-latest.txt に残すので、月次の報告時に数字を拾える。

set -uo pipefail

BACKUP_DIR="/home/ubuntu/backups"
UPLOADS="/home/ubuntu/auctlect/backend/uploads"
STATE="$BACKUP_DIR/health-latest.txt"
NOTIFY="/home/ubuntu/auctlect/backend/health-notify.js"
ENV_FILE="/home/ubuntu/auctlect/backend/.env"

mkdir -p "$BACKUP_DIR"

getenv() {
  sed -n "s/^$1=//p" "$ENV_FILE" | head -1 | tr -d '\r' \
    | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'$/\1/"
}

# ---- 測る ----
DISK_PCT=$(df --output=pcent / | tail -1 | tr -dc '0-9')
DISK_FREE=$(df -h --output=avail / | tail -1 | tr -d ' ')
MEM_AVAIL=$(free -m | awk '/^Mem:/{print $7}')
UPLOADS_MB=$(du -sm "$UPLOADS" 2>/dev/null | cut -f1)
UPLOADS_H=$(du -sh "$UPLOADS" 2>/dev/null | cut -f1)

export PGPASSWORD="$(getenv DB_PASSWORD)"
DB_HOST="$(getenv DB_HOST)"; DB_USER="$(getenv DB_USER)"; DB_NAME="$(getenv DB_NAME)"
PSQL="psql -h $DB_HOST -U $DB_USER -d $DB_NAME -tAc"

DB_MB=$($PSQL "SELECT round(pg_database_size(current_database())/1048576.0);" 2>/dev/null || echo 0)
TX30=$($PSQL "SELECT count(*) FROM transactions WHERE created_at > NOW() - INTERVAL '30 days';" 2>/dev/null || echo 0)

# 累計売上。通貨がJPY/USD/EUR…と混在するので、そのまま足すと意味のない数になる。
# ここでの目的は「専門家に相談すべき時期か」を測ることだけなので、
# おおよそのレートで£に換算する。会計の数字ではない。
# （為替は動くが、判断が数週間早いか遅いかの差にしかならない）
REV_GBP=$($PSQL "
  SELECT round(coalesce(sum(
    CASE upper(currency)
      WHEN 'GBP' THEN amount
      WHEN 'USD' THEN amount * 0.79
      WHEN 'EUR' THEN amount * 0.85
      WHEN 'JPY' THEN amount * 0.0052
      WHEN 'CNY' THEN amount * 0.11
      WHEN 'KRW' THEN amount * 0.00058
      WHEN 'BRL' THEN amount * 0.14
      WHEN 'CAD' THEN amount * 0.58
      WHEN 'AUD' THEN amount * 0.52
      WHEN 'AED' THEN amount * 0.21
      WHEN 'SAR' THEN amount * 0.21
      ELSE 0
    END
    * CASE transaction_type WHEN 'refund' THEN -1 ELSE 1 END
  ), 0))
  FROM transactions WHERE status = 'completed';" 2>/dev/null || echo 0)

# EU圏（27か国）の読者への販売。デジタル役務のEU向け販売はVATの論点が生じうるため、
# 1件でも発生したら知らせる。国が取れなかった取引は数えない（過小には出るが誤報はしない）。
EU_LIST="'AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'"
EU_N=$($PSQL "SELECT count(*) FROM transactions
  WHERE status='completed' AND transaction_type='purchase'
    AND buyer_country IN ($EU_LIST);" 2>/dev/null || echo 0)
EU_COUNTRIES=$($PSQL "SELECT coalesce(string_agg(DISTINCT buyer_country, ','), '-') FROM transactions
  WHERE status='completed' AND transaction_type='purchase'
    AND buyer_country IN ($EU_LIST);" 2>/dev/null || echo '-')
UNKNOWN_N=$($PSQL "SELECT count(*) FROM transactions
  WHERE status='completed' AND transaction_type='purchase' AND buyer_country IS NULL;" 2>/dev/null || echo 0)

# 公開中の作品数。トップページの見せ方を変える時期の判断に使う
WORKS_N=$($PSQL "SELECT count(*) FROM works WHERE status='published';" 2>/dev/null || echo 0)
unset PGPASSWORD

# HTTPSの証明書の残り日数。certbot が残り30日で自動更新するので、14日を切ったら更新が止まっている。
# hooks.auctlect.com は Cloudflare を通さないので、切れるとメール不達の通知（SES）が届かなくなる
CERT_INFO=""
CERT_WARN=""
for H in auctlect.com hooks.auctlect.com; do
  END=$(echo | timeout 10 openssl s_client -connect 127.0.0.1:443 -servername "$H" 2>/dev/null \
        | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2)
  if [ -n "$END" ]; then
    LEFT=$(( ( $(date -d "$END" +%s) - $(date +%s) ) / 86400 ))
    CERT_INFO="${CERT_INFO}${H} 残り${LEFT}日 "
    [ "$LEFT" -lt 14 ] && CERT_WARN="${CERT_WARN}${H}（残り${LEFT}日） "
  else
    CERT_INFO="${CERT_INFO}${H} 確認できず "
    CERT_WARN="${CERT_WARN}${H}（証明書を読めない） "
  fi
done

LATEST=$(ls -t "$BACKUP_DIR"/*.dump 2>/dev/null | head -1)
if [ -n "$LATEST" ]; then
  AGE_H=$(( ( $(date +%s) - $(stat -c %Y "$LATEST") ) / 3600 ))
else
  AGE_H=9999
fi

# ---- 判定 ----
# しきい値は「困る前に気づける」位置に置く。ぎりぎりで鳴らしても手遅れになる。
WARN=""
add() { WARN="${WARN}${1}"$'\n'; }

[ "$DISK_PCT" -ge 75 ] && add "・ディスクが ${DISK_PCT}% 埋まっています（残り ${DISK_FREE}）。作品ファイルをS3へ移すか、ディスクを大きくする時期です。"
[ "${MEM_AVAIL:-9999}" -lt 250 ] && add "・使えるメモリが ${MEM_AVAIL}MB まで減っています。データベースを別サーバーへ移す（管理型DB）検討時期です。"
[ "${DB_MB:-0}" -ge 2048 ] && add "・データベースが ${DB_MB}MB になりました。管理型DBへの移行を検討してください。"
[ "${TX30:-0}" -ge 300 ] && add "・直近30日の取引が ${TX30} 件（1日あたり10件超）。1日1回のバックアップでは、障害時に失う取引が無視できない量になります。管理型DB（5分刻みの巻き戻し）への移行時期です。"
[ "$AGE_H" -ge 72 ] && add "・最新のバックアップが ${AGE_H} 時間前のままです。日次バックアップが止まっている可能性があります。"
[ -n "$CERT_WARN" ] && add "・HTTPSの証明書の期限が近づいています: ${CERT_WARN}。自動更新（certbot）が止まっている可能性があります。切れるとサイトやメール不達の通知が止まります。"

# 期日のお知らせ（deadline-reminders.js）が最後に動いた日。2日以上止まっていたら知らせる
DL_STATE="$BACKUP_DIR/deadlines-last-run"
if [ -f "$DL_STATE" ]; then
  DL_AGE_H=$(( ( $(date +%s) - $(stat -c %Y "$DL_STATE") ) / 3600 ))
  [ "$DL_AGE_H" -ge 48 ] && add "・期日のお知らせ（申告・更新の期限チェック）が ${DL_AGE_H} 時間動いていません。"
fi

# 個人情報の片付け（retention.js）が最後に成功した日。止まると、プライバシーポリシーの保存期間を守れなくなる
RT_STATE="$BACKUP_DIR/retention-last-run"
if [ -f "$RT_STATE" ]; then
  RT_AGE_H=$(( ( $(date +%s) - $(stat -c %Y "$RT_STATE") ) / 3600 ))
  [ "$RT_AGE_H" -ge 48 ] && add "・個人情報の片付け（保存期限を過ぎたデータの削除）が ${RT_AGE_H} 時間成功していません。~/backups/retention.log を確認してください。"
fi

# 予約公開（publish-scheduled.js）が動いているか。5分おきに動くので、1時間止まっていたら知らせる。
# 止まると、作家が予約した連載の話が時刻になっても公開されない
PS_STATE="$BACKUP_DIR/publish-scheduled-last-run"
if [ -f "$PS_STATE" ]; then
  PS_AGE_M=$(( ( $(date +%s) - $(stat -c %Y "$PS_STATE") ) / 60 ))
  [ "$PS_AGE_M" -ge 60 ] && add "・予約公開の処理が ${PS_AGE_M} 分動いていません。予約された作品が公開されていない可能性があります。~/backups/publish-scheduled.log を確認してください。"
fi

# --- 作品が増えたときに、見せ方を変える時期の目安 ---
# トップページは「新着12件」だけを出している。作品が少ないうちはそれで全体像が見えるが、
# 増えると新しく出しただけの作品が上位を占め、良作が二度と浮かばなくなる。
# 50件は「新着12件が全体の1/4を切る」あたり。ここから並べ方の設計が意味を持ち始める。
[ "${WORKS_N:-0}" -ge 50 ] && add "・公開中の作品が ${WORKS_N} 件になりました。トップページは今も『新着12件』だけです。『新着 / 人気 / 編集部から』の3つに分ける時期です（人気は累計ではなく、反応を経過日数で割った値で並べること。累計だと古い作品が居座ります）。"
# 作品一覧は1回に100件ずつ読み込む。それを超えると101件目以降が一覧に出てこない
# （検索はサーバー側なので全件から探せるが、絞り込まずに眺める人には見えない）。
[ "${WORKS_N:-0}" -ge 100 ] && add "・公開中の作品が ${WORKS_N} 件になりました。作品一覧は一度に100件までしか読み込まないため、それ以降は『もっと見る』などの続き読み込みが必要です。"

# --- 専門家に相談する時期の目安 ---
# 金額のしきい値は「相談料を売上で賄えるようになったか」で決めている。
# 早すぎると払えず、遅すぎると手遅れになる。
[ "${EU_N:-0}" -ge 1 ] && add "・EU圏の読者への販売が発生しました（${EU_N}件 / ${EU_COUNTRIES}）。EU向けのデジタル販売はVATの論点が生じます。会計士に相談する時期です。HMRCとアイルランドへの照会結果が届いていれば、あわせて見てもらってください。"
[ "${REV_GBP:-0}" -ge 2000 ] && add "・累計売上が約£${REV_GBP}になりました。会計士への相談（£150〜£400程度）を売上で賄える水準です。"
[ "${REV_GBP:-0}" -ge 5000 ] && add "・同じく£5,000を超えました。利用規約・ガイドラインの弁護士レビュー（£750〜£2,500程度）も検討する時期です。"

# ---- 記録（月次報告で読む用） ----
{
  echo "点検日時: $(date -u '+%Y-%m-%d %H:%M UTC')"
  echo "ディスク: ${DISK_PCT}% 使用 / 残り ${DISK_FREE}"
  echo "メモリ空き: ${MEM_AVAIL}MB"
  echo "作品ファイル: ${UPLOADS_H}"
  echo "データベース: ${DB_MB}MB"
  echo "公開中の作品: ${WORKS_N}件"
  echo "直近30日の取引: ${TX30}件"
  echo "累計売上: 約£${REV_GBP}（概算・返金差引後）"
  echo "EU圏への販売: ${EU_N}件${EU_COUNTRIES:+ (${EU_COUNTRIES})}"
  echo "購入者の国が不明: ${UNKNOWN_N}件"
  echo "最新バックアップ: ${AGE_H}時間前"
  echo "HTTPS証明書: ${CERT_INFO}"
  echo "判定: $([ -z "$WARN" ] && echo '問題なし' || echo '要対応')"
} > "$STATE"

# ---- 基準を超えたときだけ知らせる ----
if [ -n "$WARN" ]; then
  # 同じ内容を毎日送らない。前回と同じ警告なら7日に1回だけ。
  SEEN="$BACKUP_DIR/.health-warned"
  HASH=$(echo "$WARN" | md5sum | cut -c1-8)
  PREV=$(cut -d' ' -f1 "$SEEN" 2>/dev/null || echo "")
  PREV_AT=$(cut -d' ' -f2 "$SEEN" 2>/dev/null || echo 0)
  NOW=$(date +%s)
  if [ "$HASH" != "$PREV" ] || [ $(( (NOW - PREV_AT) / 86400 )) -ge 7 ]; then
    (cd /home/ubuntu/auctlect/backend && node "$NOTIFY" "$WARN" "$(cat "$STATE")")
    echo "$HASH $NOW" > "$SEEN"
  fi
fi
