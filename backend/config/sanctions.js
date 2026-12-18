/**
 * 販売・支払いを受け付けない国の一覧（制裁の対象国）。
 *
 * なぜ要るか:
 *   作家への支払いに使っている Wise は、制裁の対象国にサービスを提供している事業者には
 *   口座を使わせない（利用規定 1条2項3.b／キューバは直接・間接とも不可）。2026-12-18 に
 *   「事業の運営国」の質問に答え、この方針に同意した。該当する国の読者に売ったり、
 *   該当する国の口座へ払ったりすると、Wise の口座を失い、作家への支払いが止まる。
 *
 * 一覧の出どころ:
 *   その質問で Wise が名指しした国・地域そのまま（2026-12-18）。英国の制裁法が全面的に
 *   禁じている国より広い（イラク・リビア・ベネズエラなども入っている）。Wise を使い続ける
 *   ことが目的なので、Wise の一覧に合わせてある。足す・外すときはこの表だけ直せばよい。
 *
 * 判定できないもの:
 *   クリミア・ドネツク・ルガンスクは国の記号がウクライナ（UA）と同じで、区別できない。
 *   ウクライナ全体を止めるのは行き過ぎなので、記号では止めていない。受取口座の「銀行の国」に
 *   その地名が書かれていた場合だけ止まる（下の NAMES）。
 *   VPN を使われると国の判定は外れる。決済のあとにカードの国でもう一度確かめ、
 *   該当したら info@auctlect.com に知らせる（routes/payments.js）。
 */

const BLOCKED = {
  AF: 'Afghanistan',
  BY: 'Belarus',
  BI: 'Burundi',
  CF: 'Central African Republic',
  TD: 'Chad',
  CG: 'Republic of the Congo',
  CD: 'Democratic Republic of the Congo',
  CU: 'Cuba',
  ER: 'Eritrea',
  IQ: 'Iraq',
  IR: 'Iran',
  LY: 'Libya',
  MM: 'Myanmar',
  KP: 'North Korea',
  SO: 'Somalia',
  SS: 'South Sudan',
  SD: 'Sudan',
  SY: 'Syria',
  RU: 'Russia',
  VE: 'Venezuela',
  YE: 'Yemen'
};

// 受取口座の「銀行の国」は自由入力。国名で書かれても拾えるようにする。
// 単語の切れ目で照合する（"Chad" が "Chadwick Street" に当たらないように）。
// 紛らわしい語は入れていない: "Niger"/"Nigeria" は対象外、"Congo" は両方とも対象なので1語で足りる
const NAMES = [
  'afghanistan', 'アフガニスタン',
  'belarus', 'byelorussia', 'ベラルーシ', 'беларусь', 'белоруссия',
  'burundi', 'ブルンジ',
  'central african republic', '中央アフリカ',
  'chad', 'tchad', 'チャド',
  'congo', 'コンゴ',
  'cuba', 'キューバ',
  'eritrea', 'エリトリア',
  'iraq', 'イラク', 'العراق',
  'iran', 'イラン', 'ایران',
  'libya', 'リビア', 'ليبيا',
  'myanmar', 'burma', 'ミャンマー',
  'north korea', 'dprk', "democratic people's republic of korea", '北朝鮮', '朝鮮民主主義人民共和国',
  'somalia', 'ソマリア',
  'south sudan', 'sudan', 'スーダン', 'السودان',
  'syria', 'シリア', 'سوريا',
  'russia', 'russian federation', 'ロシア', 'россия', 'российская федерация',
  'venezuela', 'ベネズエラ',
  'yemen', 'イエメン', 'اليمن',
  'crimea', 'クリミア', 'крым', 'sevastopol',
  'donetsk', 'ドネツク', 'донецк',
  'luhansk', 'lugansk', 'ルガンスク', 'ルハンスク', 'луганск'
];

// これらの国の通貨。いまの受取通貨の一覧には無いが、あとで足されても通らないようにしておく
const CURRENCIES = ['RUB', 'BYN', 'IRR', 'KPW', 'SYP', 'CUP', 'VES', 'VED', 'MMK', 'AFN', 'SDG', 'SSP',
  'YER', 'LYD', 'IQD', 'SOS', 'ERN', 'BIF', 'CDF'];

function isBlockedCountry(code) {
  const cc = String(code || '').trim().toUpperCase();
  return Object.prototype.hasOwnProperty.call(BLOCKED, cc);
}

/**
 * 訪問者の国（Cloudflare が付ける cf-ipcountry）で判定する。
 * 判定できないとき（ヘッダーが無い・XX・Tor の T1）は通す。ここで止めると、
 * ヘッダーが届かないだけで全世界の販売が止まる。取りこぼしは決済後の確認で拾う。
 */
function blockedCountryOf(req) {
  const cc = String((req && req.headers && req.headers['cf-ipcountry']) || '').trim().toUpperCase();
  return isBlockedCountry(cc) ? cc : null;
}

const isAsciiWord = (s) => /^[a-z' ]+$/.test(s);
function textNamesBlockedCountry(text) {
  const t = String(text || '').toLowerCase().normalize('NFKC');
  if (!t.trim()) return null;
  // 2文字の国記号だけが書かれた場合（"RU" など）
  const bare = t.trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(bare) && isBlockedCountry(bare)) return bare;
  for (const n of NAMES) {
    if (isAsciiWord(n)) {
      if (new RegExp('(^|[^a-z])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(t)) return n;
    } else if (t.includes(n)) {
      return n;
    }
  }
  return null;
}

/**
 * 受取口座が対象国のものかどうか。理由を返す（該当しなければ null）。
 * 見るもの: 銀行の国（必須の欄）・IBAN の先頭2文字・通貨。
 * 住所・銀行名・名義は見ない（"Cuba Street" のような通り名や人名で誤って止めてしまう）。
 */
function payoutDetailsBlocked(d) {
  if (!d) return null;
  const byCountry = textNamesBlockedCountry(d.bank_country);
  if (byCountry) return 'bank_country';
  const acct = String(d.account_number || '').replace(/\s/g, '').toUpperCase();
  if (/^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,}$/.test(acct) && isBlockedCountry(acct.slice(0, 2))) return 'iban';
  if (CURRENCIES.includes(String(d.account_currency || '').trim().toUpperCase())) return 'currency';
  return null;
}

// 画面が言語ごとの文に置き換えるための目印（code）。error は英語の予備
const REGION_BLOCK_BODY = {
  error: 'This service is not available in your country or region.',
  code: 'REGION_NOT_SUPPORTED'
};

/** 購入・注文の入口に付ける。対象国からの要求は 451 で断る */
function blockSanctionedRegion(req, res, next) {
  const cc = blockedCountryOf(req);
  if (!cc) return next();
  console.warn(`Region block: ${req.method} ${req.originalUrl} country=${cc} user=${(req.user && req.user.userId) || '-'}`);
  return res.status(451).json(REGION_BLOCK_BODY);
}

module.exports = {
  BLOCKED, isBlockedCountry, blockedCountryOf, textNamesBlockedCountry,
  payoutDetailsBlocked, blockSanctionedRegion, REGION_BLOCK_BODY
};
