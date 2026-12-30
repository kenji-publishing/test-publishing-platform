# AuctLect Platform - Project Guide

## Overview
多言語対応の出版プラットフォーム。作家・翻訳者・編集者・読者をつなぐWebアプリケーション。
ユーザー（kenji）はIT初心者。日本語で会話すること。

- **サービス名: AuctLect**（旧名 Publisher。ドメイン取得不可のため2026年6月に改名）
- **運営会社: K's Publisher Ltd**（登記上の会社名はPublisherのまま。変更しないこと）
- バックエンド内部識別子（publisher_db, publisher-backend, デモ用@publisher.comメール等）は互換性のため旧名のまま

## Tech Stack
- **Frontend:** HTML, CSS (Bootstrap 5.3), vanilla JavaScript (フレームワーク不使用)
- **Backend:** Node.js + Express (backend/ ディレクトリ)
- **Database:** PostgreSQL
- **Payments:** Stripe + PayPal
- **AI Translation:** Anthropic Claude API
- **Fonts:** Noto Sans JP / Noto Serif JP (Google Fonts)
- **Icons:** Font Awesome 6.4.0

## i18n (国際化) - 10言語対応
EN, JA, ZH, ES, FR, DE, KO, AR, PT, IT

### 翻訳システム（大規模改修済み）
- **i18n.js** - 翻訳エンジン。`js/lang/*.json` から翻訳データを読み込み、`data-i18n` 属性で自動適用
- **js/lang/*.json** - 各言語の翻訳データ（10ファイル: en.json〜it.json）
- **js/lang/*.js** - フォールバック用翻訳データ（file://プロトコルでJSON読込不可時に使用）
- **navbar.js** - ナビバーとフッターを動的生成。ナビバー翻訳も内蔵
- 新言語追加: JSONファイル1つ + JSファイル1つ + i18n.js/navbar.jsに言語コード追加

### 削除済み（旧システム）
- ~~language-switcher.js~~ → i18n.js に置き換え
- ~~translations-base.js~~ → JSON に置き換え
- ~~header-notification.js~~ → Messages に統合
- ~~各ページのインラインuiTextナビバーキー~~ → navbar.js に統合

### 特殊なページ（lang-contentパターン）
Privacy Policy, Terms, Content Guidelines, Copyright Policy, Confirm Delete, Revenue Sharing は `data-lang` 属性のlang-contentブロックで各言語の全文を保持。`showLanguageContent()` + `languageChanged` イベントで切替。

### navbar.js グローバル関数
`js/navbar.js` が全ページ共通のナビバー・フッターを動的生成:
- `renderNavbar(options)` - ナビバーHTML生成（activePage指定可能）
- `renderFooter(options)` - フッターHTML生成
- `getCurrentLanguage()` - 現在の言語コード取得
- `getL(obj)` - 多言語オブジェクトから現在言語の値を取得
- `toggleUserDropdown(e)` - ユーザードロップダウン切替
- `handleLogout()` - ログアウト処理
- `loadUserInfo()` - ユーザー情報読込・表示
- `updateNavText()` - ナビバーテキスト更新
- `updateMessageBadge()` - 未読メッセージバッジ更新
- `detectPathPrefix()` - URLからパスプレフィックス自動判定

## Navbar構成
```
Browse | Library | Dashboard | Tools ▼ | Support ▼ | Messages
                                │           │
                                ├─ Upload Work
                                ├─ My Series（連載の管理）
                                ├─ ──────────
                                ├─ Manga Translator
                                ├─ Manga Editor
                                ├─ Novel Translator
                                ├─ AI Editor
                                ├─ Translation Status
                                ├─ Find Translators
                                └─ Find Editors
                                            │
                                            ├─ FAQ
                                            └─ Troubleshooting
```
- Home、Contact、My Tickets は削除済み
- Upload は Tools ドロップダウン内に移動
- Messages はナビバー項目（通知タブ統合済み）
- ベルアイコンは削除済み（Messagesに統合）

## Revenue Distribution (収益分配)
| パターン | Author | Translator | Editor | Platform |
|---|---|---|---|---|
| 自国語・自分で編集 | 70% | - | - | 30% |
| 自国語・編集者あり | 60% | - | 10% | 30% |
| 多国語・翻訳者+編集者 | 40% | 20% | 10% | 30% |
| 多国語・AI翻訳 | 70% | - | - | 30% |

## CSS構成（大規模改修済み）
```
css/
├── variables.css      # 色・フォント・サイズの変数一元管理
├── style-new.css      # メインスタイル
├── components.css     # ボタン・カード・モーダル等の共通パーツ
├── navbar.css         # ナビバー・フッター共通CSS
└── mobile-fixes.css   # モバイル修正
```

## Project Structure
```
test-publishing-platform/
├── index.html              # ランディングページ
├── favicon.svg             # ブランドカラー #8B7355 白セリフ "A"
├── CLAUDE.md               # このファイル
├── css/
│   ├── variables.css       # CSS変数（色・フォント・サイズ）
│   ├── style-new.css       # メインスタイル
│   ├── components.css      # 共通コンポーネント
│   ├── navbar.css          # ナビバー・フッターCSS
│   └── mobile-fixes.css    # モバイル修正
├── js/
│   ├── navbar.js           # ナビバー・フッター動的生成 + 翻訳
│   ├── i18n.js             # 翻訳エンジン
│   └── lang/               # 翻訳ファイル (10言語 JSON+JS)
├── pages/
│   ├── dashboard.html      # ダッシュボード (Analytics+コラボレーション)
│   ├── browse.html         # 作品ブラウズ
│   ├── library.html        # マイライブラリ
│   ├── my-works.html       # 自作品一覧
│   ├── messages.html       # メッセージ + 通知タブ
│   ├── profile.html        # プロフィール
│   ├── upload.html         # 作品アップロード (価格設定+AI明記+コラボ指定)
│   ├── editor.html         # テキストエディター（下書きはアカウントに自動保存・複数可）
│   ├── start-writing.html  # はじめて本を書く人へ（何を書くか・お題12個・4つの手順・AIと一緒に書く＋決まり）。文はページ内の SW_TEXT（11言語）
│   ├── essay-call-2027.html # エッセイ募集 第1回（海外に住む日本人向け・日本語だけ・2027-02-01〜03-31）。応募の目印はタグ「海外暮らし2027」。このページを見た人には upload.html に「応募する」の行が出る（`essayCall2027`）。入口は index.html と start-writing.html（日本語のときだけ・締め切りで自動的に消える）。期日は deadlines.js
│   ├── work-detail.html    # 作品詳細 (翻訳/編集依頼ボタン)
│   ├── series.html         # 連載のページ（読者が見る。話の一覧・フォロー）
│   ├── my-series.html      # 連載の管理（作家。連載を作る・話の予約・まとめて予約）
│   ├── agreements.html     # 同意書 (3テンプレート+期限+進捗報告)
│   ├── manga-translator.html  # マンガ翻訳ウィザード
│   ├── manga-editor.html      # マンガエディター（テキスト編集）
│   ├── novel-translator.html  # 小説翻訳ウィザード
│   ├── ai-editor.html         # AI校正・校閲ウィザード
│   ├── notifications.html  # 通知センター（14種類）
│   ├── checkout.html       # 決済 (Stripe/PayPal)
│   ├── support/            # FAQ, トラブルシューティング
│   ├── feedback/           # フィードバック
│   ├── translators/        # 翻訳者一覧・登録
│   ├── editors/            # 編集者一覧
│   └── admin/              # 管理者向け
│   ├── login.html          # ログイン
│   ├── magic-login.html    # メールでログイン（パスワード不要）
│   ├── reset-password.html # パスワードの再設定（magic-loginとは別物）
│   ├── revenue-sharing.html # 収益分配の説明
│   ├── confirm-delete.html # 退会の最終確認
│   ├── support/            # FAQ, トラブルシューティング
│   ├── feedback/           # フィードバック
│   ├── translators/        # 翻訳者一覧・登録
│   ├── editors/            # 編集者一覧
│   └── admin/              # 管理者向け
├── backend/
│   ├── server.js           # Express サーバー
│   ├── routes/             # API ルート
│   │   ├── drafts.js       # 書きかけの下書きの保存（本人だけ・1人100件まで）
│   │   ├── series.js       # 連載（入れ物）とフォロー。各話の登録・予約は works.js
│   │   └── ses-webhook.js  # SESの不達通知を受ける（署名検証あり）
│   ├── services/           # 通知・収益分配・OSS申告・SNS署名検証
│   │   └── fieldCrypto.js  # 受取口座の暗号化（鍵は.envのPAYOUT_ENC_KEYだけ。DB・バックアップには入らない）
│   ├── middleware/         # 認証ミドルウェア (authenticate/authorize)
│   ├── migrations/         # SQL マイグレーション
│   ├── scripts/
│   │   ├── oss-return.js   # EU OSS 四半期申告用データの書き出し
│   │   ├── encrypt-payout-details.js # 暗号化前の口座データの一括暗号化（実行済み・何度でも安全）
│   │   ├── deadline-reminders.js # 期日が近づいたらメール（OSS申告・確認書・更新など）
│   │   ├── publish-scheduled.js # 予約の時刻が来た作品を公開する（5分おき・--dry-runで対象だけ表示）
│   │   └── retention.js    # 保存期限を過ぎた個人情報と、削除された作品の中身の片付け（毎日・--dry-runで件数だけ）
│   └── config/             # DB, メール, 収益, VAT税率
│       ├── vatRates.js     # VAT税率表（電子書籍＋標準税率）。成人向けの分岐あり
│       ├── retention.js    # **個人情報の保存期限の一覧**。プライバシーポリシーの期間と揃えること
│       └── deadlines.js    # 期日の一覧。**期日を足す・済んだら DONE に id を足す**のはここ
├── deploy/                 # 本番サーバーに置くもの
│   ├── nginx-auctlect.conf # 本体（certbotが443ブロックを追記済み。cpだけで上書きしない）
│   ├── nginx-hooks.conf    # hooks.auctlect.com（Cloudflareを通さないwebhook専用）
│   ├── backup-db.sh        # 日次バックアップ（毎日 02:30 UTC）→ S3の消せない置き場にも送る
│   ├── aws-setup-backup-bucket.sh # S3 Object Lock の置き場づくり（CloudShellで1回だけ・実行済み）
│   └── health-check.sh     # 健康診断（毎日 02:40 UTC・基準超過時のみ通知）
└── services/
    └── emailService.js     # フロントエンドメールサービス
```

## 運用の仕組み（本番で動いているもの）
| 何 | いつ | 通知先 |
|---|---|---|
| DBバックアップ（`backup-db.sh`） | 毎日 02:30 UTC | 失敗時のみ info@auctlect.com |
| ↳ 同じDB＋作品ファイルをS3へ（30日間**だれにも消せない**） | 毎日 02:30 UTC | 失敗時のみ info@auctlect.com |
| 健康診断（`health-check.sh`） | 毎日 02:40 UTC | 基準超過時のみ（HTTPS証明書の残り日数も見る） |
| **期日のお知らせ（`deadline-reminders.js`）** | 毎日 07:00 UTC | 期日の30/14/7/3/1/0日前・申告は期限後も毎日 → info@auctlect.com |
| Lightsailスナップショット | 毎日 03:00 UTC | — |
| 個人情報の片付け（`retention.js`） | 毎日 03:20 UTC | 2日止まったら健康診断が知らせる（ログ `~/backups/retention.log`） |
| 予約公開（`publish-scheduled.js`） | 5分おき | 1時間止まったら健康診断が知らせる（ログ `~/backups/publish-scheduled.log`） |
| 月次の控えをkenjiさんのPCへ | 毎月1日 | 定期タスク |
| メール不達の検知 | 随時 | 管理者＋info@auctlect.com |

- **メールは 受信=Microsoft 365 / 送信=AWS SES**。`mail.auctlect.com` のDNSは送信用で、消すと通知が止まる
- **EUのVATは登録済み・EU圏へ販売できる**（2026-08-10発効。アイルランドの non-Union OSS、
  登録番号 EU372102380）。`VAT_REGISTERED = true`、税率は28か国ぶん確定済み。
  **四半期申告が必要（売上ゼロでも必須）。初回はQ3 2026、期限 2026-10-31**
- **英国のVATは別で、まだ未登録**（課税売上高が閾値未満）。`UK_VAT_REGISTERED = false` の間、
  英国内の販売は税率0。**この2つを混同しないこと**
- **S3の控え**: バケット `auctlect-backups-223133989302`（ロンドン・COMPLIANCE 30日・31日目に自動削除）。
  サーバーの鍵（IAM `auctlect-backup-writer`、`aws --profile auctlect-backup`）は**置くだけ**で、読む・消すはできない。
  取り出すときはAWSコンソールのS3画面から。ロックは取り消せないので、大きなファイルを誤って置かないこと
- **受取口座の口座番号・支店・追加情報・住所は暗号化して保存**（`user_payout_details` と支払い控え `payout_items.details_snapshot`）。
  読み書きは必ず `services/fieldCrypto.js` を通すこと（直接SQLで入れると平文が混ざる）。
  鍵 `PAYOUT_ENC_KEY` を失うと読めなくなり、受取人に登録し直してもらうことになる。**鍵を作り直さないこと**
- **本人確認（書類の受け付け）は2026-10に廃止**（使われていなかった。migration 062で表も削除）。パスポート等は預からない方針。
  `users.verified`（応募者一覧の✓・管理者が手動で付ける）は別物で残っている。`uploads/verification/` は念のため server.js と nginx で404のまま
- **`/uploads/` でそのまま配信するのは `covers/` と `illustrations/` だけ**（server.js の `PUBLIC_UPLOAD_DIRS`・許可リスト）。
  マンガのページ（`manga-pages/`）と翻訳依頼の原稿（`manga-orders/`・`manga-staging/`）は404で、
  権限を確かめるAPI（`/api/works/:id/pages/:n/image`・試し読みは `/preview/pages/:n/image`・`/api/ai-tools/orders/:id/page/:n`）からだけ返す。
  新しい置き場を作るときは、公開してよいものだけ `PUBLIC_UPLOAD_DIRS` に足すこと
- **プロフィール写真**は `uploads/avatars/`（公開。ナビバー右上のアイコンに出る）。画面側で512pxのJPEGに縮めて `POST /api/users/avatar`、サーバーは先頭バイトで画像か確かめる。
  送信・表示は navbar.js の `uploadProfilePhoto()` / `showNavAvatar()`。退会と同時に写真ファイルは消える
- **「だれの操作か」は必ず `req.user.userId`（`middleware/auth.js` の `authenticate`）から取る。** 本文やURLの `userId` を信じないこと。
  `authenticate` は毎回DBで「有効なアカウントか・いまの役割」を確かめる（トークンに書かれた role は使わない）。ルートごとに独自の認証を書かないこと
- **`/api/auth-magic/register` と `/recover/*` は2026-11-28に閉じた（410）。** role を確かめずに保存していて管理者になれた／秘密の質問でメールを書き換えられた。復活させないこと。
  登録は `/api/auth/register` だけ、復旧はパスワード再設定とメールでログインだけ
- **確認メールは登録した人の言語で送る**（文は `backend/config/verifyEmailText.js`・11言語）。**パスワード再設定・メールでログイン・退会の確認と完了のメールも同じ**（`backend/config/authEmailText.js`。画面の言語 `lang` を優先し、無ければアカウントの言語）。リンクに `&lang=` が付き、開いた先の verify-email.html もその言語で出る。
  登録画面・ログイン画面・確認ページの案内は各ページ内の `REG_TEXT` / `LOGIN_TEXT` / `V_TEXT`。文を足すときは11言語とも揃えること
- **退会（アカウントの削除）は、申し込んだだけでは消えない**: 設定画面で申し込む → 確認メールのリンク（24時間）→ confirm-delete.html でボタンを押す、で初めて消える。
  申し込みのあとの案内は account-settings.html の `DEL_TEXT`（11言語・削除の欄に残る）。「個人データの削除リクエスト」は別物（アカウントは残り、運営が30日以内に手で対応）
- **500の応答に `error.message` を入れない。** `require('../utils/internalError')(error)` を使う（本番は決まった文だけ返し、中身は pm2 のログへ）
- **よく出るエラー文は、利用者の言語で出る**（2026-12-22）。サーバーの文は英語のままで、`backend/config/errorCodes.js` の表が目印（`code`）を付け、
  navbar.js が応答を読むところ（`Response.prototype.json`）で `API_ERROR_TEXT` の文に差し替える＝各ページは直さなくてよい。
  足すときは ①errorCodes.js に「英語の文 → 目印」 ②navbar.js の `API_ERROR_TEXT` に11言語。**画面側で `data.error` を英語の文と比べる書き方はしないこと**（差し替わっている。比べるなら `data.code`）
- **削除された作品は、30日後に中身を片付ける**（`retention.js` の最後の規則・`DELETED_WORK_DAYS`・migration 066 の `works.deleted_at` / `content_removed_at`）。
  消すのは本文・説明・表紙・挿絵・マンガのページ。行と題名は残す。**お金を払って買った読者（贈られた人を含む）がいる作品は消さない**（規約4.3(a)・4.4）。
  無料で入手しただけの人（`purchases.payment_method = 'free'`）は購入者に数えず、削除後は読めない（規約4.3）。作品を `deleted` にするときは必ず `deleted_at` も入れること
- **パスワードを変えると、それより前のログインはすべて切れる**（`users.password_changed_at`・migration 063）。変更した本人には新しい証明を返し、画面が保存し直す
- **外部の部品（別のCDN・Stripe.js など）をページに足すときは、`deploy/nginx-auctlect.conf` の `$site_csp` にも足す。** 足し忘れるとその部品だけ黙って読み込まれない。
  ローカルでは `.claude/csp-test.txt` に同じ文を置くと確認用サーバーが同じ制限を掛ける
- nginx は Cloudflare 以外から来た `CF-Connecting-IP`・`CF-IPCountry` を捨てる（`deploy/nginx-auctlect.conf` の geo）。`/api/health` の geo が unavailable になったら、まずCloudflareのIP一覧が古くないか確かめる
- **テキストエディターの下書きはアカウントに保存**（表 `manuscript_drafts`・API `/api/drafts`・migration 065）。作品（works）とは別物で、本人しか読めない。
  一覧は My Works の「書きかけの下書き」。ブラウザにも写しを置き（`editorDraft:<userId>`、未ログインは `editorDraft`）、`dirty` が付いた写しは次に開いたとき送り直す。
  画面に入れる前に必ず editor.html の `cleanHtml()` を通すこと。退会と同時に消える。
  **制作の流れ**: エディター →「AI校正」→ ai-editor.html（`aiEditorHandoff`）→「テキストエディターで開く」で**新しい下書き**として戻る（`editorImport`。元の下書きは残す）→「公開」→ upload.html
- **制裁の対象国（ロシア・ベラルーシ・イラン・キューバ・北朝鮮・シリアなど21か国）へは売らない・払わない**（`backend/config/sanctions.js`。一覧はWiseが名指しした国）。
  作家への支払いに使うWiseが、該当国にサービスを提供する事業者の口座を止めるため。購入・無料で入手・AI翻訳や校正の注文は入口で451（`blockSanctionedRegion`）、
  受取口座は登録時に断り、月次の支払いでも `blocked_region` として払わない。**お金を受け取る入口を新しく作ったら、同じ門番を付けること**。
  国はCloudflareの `cf-ipcountry` で見る（分からないときは通す）。すり抜けは決済後にカードの国で確かめて info@ にメール。画面の文は navbar.js の `apiErrorText()`
- **AIが主に書いた作品（本文が「AI生成」「完全AI生成」）は、1人30日で3作品まで**（`backend/config/publishLimits.js`・2026-12-19）。
  「AI不使用」「AI校正」「AIアシスト」・翻訳版（`original_work_id` あり）・下書きは数えない。公開後に消した作品は数える（`works.published_at` で見る）。
  門番は works.js の登録（POST）と編集（PUT）の両方。断るときは429＋目印 `AI_PUBLISH_LIMIT`、画面の文は navbar.js の `apiErrorText()`。
  **数字を変えたらコンテンツガイドライン8番（10言語）と start-writing.html の `SW_TEXT`（r2・11言語）も直すこと**
- **本文のAI使用の区分は5つ**: `none`（AI不使用）/ `proofread`（**AI校正**＝自分で書き、AIで誤字や表現を直した・2026-12-28に追加）/ `assisted`（AIアシスト＝執筆の途中でAIの助け）/ `generated` / `full_ai`。
  `proofread` は本文の欄だけ（表紙・翻訳には無い）。AIエディターの結果から、またはAI校正を通した下書きから公開の画面へ来ると、最初から「AI校正」が選ばれる（下書きの目印はブラウザの `editorAiProofread`）。
  読者には「本文 AI校正」の札で出る（navbar.js の `AI_BADGE_LEVELS.proof`）。**区分の名前を変えたら、upload.html の `uiText`・`js/lang/*`・コンテンツガイドライン8番・FAQ（migration 067）・start-writing.html の r2 も直すこと**
- **連載（2026-12-28）は「入れ物」で、各話はいまの作品（works）1つ**（表 `series`・`works.series_id` / `episode_no`・migration 068）。
  各話は無料か単品で売る（先払い・月額は作らない＝kenjiさん決定）。購入・試し読み・翻訳・収益分配・削除の決まりは作品のまま。
  連載を消しても話は消えず、単独の作品として残る。フォローは `series_follows`（退会と同時に消える）。
  新しい話が公開されると、フォローしている人に**その人の言語で**通知（メールは希望者だけ）。文は `backend/config/seriesText.js`（11言語）。
  知らせるのは `services/seriesService.js` の `announceEpisode()` だけ（`works.episode_announced_at` で二重に送らない）。
  画面の文は **`js/series-common.js` 1か所**（11言語・series.html / my-series.html / upload / work-detail / my-works / browse / reader / library が使う）
  フォローした連載は、ライブラリーのタブ「フォロー中の連載」に並ぶ（`library.html?tab=serials` で直接開ける・API `/api/series/following`）
- **予約公開は「下書きのまま `works.publish_at` に日時」**。状態の種類は増やしていない（＝「公開中だけ出す」既存の絞り込みはそのまま正しい）。
  時刻が来たら `publish-scheduled.js` が公開する。中身が無い作品・AI作品の上限に当たる作品は公開せず、予約を取り消して作家に知らせる。
  予約は1年先まで。**公開中にする・連載から外すなどの編集では `publish_at` を必ず空にする**（works.js の PUT がしている）。
  AIが主に書いた作品の上限は**連載でも1話＝1作品として数える**＝AIが書いた連載は30日で3話まで（2026-12-28 kenjiさん決定。予約の時点でも確かめる）。数え方を変えるならガイドライン8番も直すこと
- **連載の話の翻訳版は、連載には入れない**（`works.series_id` は原作の話だけ）。翻訳版は `original_work_id` で原作の話にひも付いているので、それを通して同じ連載につなぐ＝表も列も足していない。
  連載のページは `series.html?id=…&lang=en` でその言語の翻訳版に差し替わる（`/api/series/:id?lang=`。翻訳版の無い話は原文のまま `originalOnly`）。`?lang=` が無ければ画面の言語で頼み、翻訳版が無ければ原文。
  作品ページの帯・一覧のカード（`series_lang`）・読み終わりの「次の話」は、**同じ言語の翻訳版どうし**でつながる。「この作品はどの連載の第何話か」は `/api/series/ref/:workId`（リーダー用。作品ページのAPIは閲覧数を数えるので使わない）。
  翻訳版が公開されたときの通知は、フォローしている人のうち**その言語を使っている人にだけ**（原作の話は全員に）。- **連載の題名とあらすじは、作家が言語ごとに登録できる**（表 `series_translations`・migration 069・連載の管理のいちばん下「ほかの言語の題名とあらすじ」・API `PUT/DELETE /api/series/:id/translations/:lang`）。
  自動では翻訳しない。登録が無い言語では原文のまま出る。その言語の話の翻訳版がまだ無くても、題名とあらすじだけは読者の言語で出る（`?lang=` に原文の言語を名指ししたときは原文）。
  作品ページの帯・一覧のカード・フォロー中の連載・新しい話の通知も、登録があればその言語の題名を使う
- **ログインが要る操作でログイン画面へ送るときは、navbar.js の `goToLogin()` を使う**（`location.href = 'login.html'` と書くと、ログイン後にダッシュボードへ出てしまう）。
  元のページは `returnAfterLogin` に入り、login.html（パスワード・Google）と magic-login.html が読んで戻す。`login.html?redirect=` でも受け取る。**戻り先はこのサイトの中だけ**（`safeReturnUrl()`。外のアドレスは捨てる）
  **新規登録のあとも戻る**（2026-12-29）: 登録のとき元のページの道筋（`returnTo`）を送り、確認メールのリンクに `&next=` で付く（別の端末でメールを開いても戻れる）。
  verify-email.html と Google での登録は navbar.js の `returnAfterLoginUrl()` で確かめてから移動する。サーバー側の検査は auth.js の `safeReturnPath()`。確認メールの再送には付かない（ダッシュボードへ出る）
- **mobile-fixes.css は 768px 以下で、すべてのリンクを `inline-flex` にする**（`a:not(.navbar-brand)`）。
  リンクの中に複数行を積みたいときは `a.クラス名 { display: block }` と書く（クラスだけでは負けて横1行に詰まる）
- 管理者アカウントは2つ（Google と Microsoft）。片方を失っても運営できるようにしてある

## Key Conventions
- ナビバー・フッターは navbar.js が動的生成（38ページ共通）
- 各ページは `<div id="navbar-container"></div>` と `<div id="footer-container"></div>` のみ記述
- 各ページ固有のCSSはインライン `<style>` ブロックで記述
- copyright: `&copy; 2025 AuctLect`
- デモモード: バックエンド未接続時にダミーデータで動作
- RTL対応: アラビア語選択時に `dir="rtl"` を設定
- 変更完了後は毎回 Git Commit + Push する

## アセットのキャッシュ（?v= バージョン付け）
CSS/JS/画像を更新したとき、読者のブラウザが古いファイルを使い続けないようにする仕組み。

**フロントエンドのファイル（HTML/CSS/JS/翻訳）を変更したら、コミット前に必ず実行:**
```
node tools/bump-assets.js          # 全HTMLの ?v= を今の日時に付け直す
node tools/bump-assets.js --check  # 付け忘れがないか確認（変更しない）
```
- HTML は常に no-cache、`?v=` 付きアセットは1年キャッシュ（nginx: `map $arg_v`）
- `?v=` 無しのリクエストは今までどおり毎回確認するので、付け忘れても固まらない
- 翻訳JSON（js/lang/*.json）はHTMLに書かれていないため、i18n.js が
  自分の script src に付いた `?v=` を読み取ってJSONにも引き継ぐ（`_assetVersion`）
- **i18n.js の `_detectBasePath()` は script src の文字列置換でパスを作る。**
  クエリを外さずに置換すると `js/lang/?v=...` になり全翻訳が壊れる（対策済み・削除しないこと）

## Common Pitfalls
- ナビバーの変更は navbar.js の1箇所のみ。各ページのHTMLを直接編集しないこと
- **ナビバーの折りたたみは `xl`（1200px）**。`lg`(992px) ではない（2026-08-27に変更）。
  ログイン時は項目が7つあり、1行に必要な幅は 英語1190 / 仏語1244 / **独語1276px**。
  Bootstrapの `.container` は1140pxで頭打ちなので、`.navbar > .container` だけ広げてある。
  **ブレークポイントは navbar.js・navbar.css・mobile-fixes.css・各ページのインライン
  「Pattern C」CSS（31ファイル）の4か所に散っている。変えるときは全部揃えること**
- **ナビの `flex-wrap` を `nowrap` に戻さないこと。** 入りきらない分が画面外で切り取られ、
  言語セレクタに触れなくなる（実際に起きた）。折り返して2行になる方が、消えるよりよい
- 新言語追加時、Privacy/Terms等のlang-contentページは手動でコンテンツブロック追加が必要
- i18n.js の languageChanged イベントの detail は `{ language: 'ja' }` 形式
- ページ固有の getL() が残っているページ（library, reader, my-works等）は削除しないこと
- **同じ文言が4か所にあることがある。1か所直しても読み込み順で古い方が勝つ。**
  ① ページ内の `uiText`（getL経由） ② `js/lang/*.json` ③ `js/lang/*.js`（フォールバック）
  ④ HTMLの `data-i18n` 既定値。文言を変えたら4つとも grep して揃えること
  （例: upload.html の `aiDisclosureDesc`）
- **`getL()` の値は `textContent` で入ることが多い。** `&mdash;` 等のHTML実体を書くと
  そのまま文字として表示される。実体ではなく実際の文字（—、’）を使うこと
- 言語の保存キーは **`preferredLanguage`**（`language` ではない）
- 古い language-switcher.js / translations-base.js は削除済み。復活させないこと
