/**
 * 公開できる作品数の上限
 *
 * AIが主に書いた作品（文章のAI利用が「AI生成」「完全AI生成」）は、
 * 1人あたり DAYS 日のあいだに MAX 作品まで公開できる。
 * 数分で作った作品が大量に並んで、人が書いた作品が埋もれるのを防ぐため（2026-12-19 kenjiさん決定）。
 *
 * 数えないもの:
 *   - 「AI不使用」「AIアシスト」（自分で書いてAIに直してもらった作品）
 *   - 翻訳版（original_work_id がある版。1つの作品を10言語で出しても1作品）
 *   - 下書き
 * 数えるもの:
 *   - 公開したあと削除・非公開にした作品（消して出し直すと上限を抜けられるため）
 *
 * 数字を変えたら pages/content-guidelines.html の8番（11言語）も直すこと。
 * 画面の文は navbar.js の API_ERROR_TEXT.AI_PUBLISH_LIMIT（数字はサーバーの応答から入る）。
 */
const db = require('./database');

const AI_PUBLISH_LIMIT = {
    LEVELS: ['generated', 'full_ai'],
    MAX: 3,
    DAYS: 30
};

function countsTowardAiLimit(status, aiTextUsage, originalWorkId) {
    return status === 'published'
        && AI_PUBLISH_LIMIT.LEVELS.includes(aiTextUsage)
        && !originalWorkId;
}

/**
 * この人がいま、AIが主に書いた作品をもう1つ公開してよいか。
 * excludeWorkId: 編集中の作品（自分自身を数えない）
 * 戻り値: null = よい ／ { status, body } = 断る応答
 */
async function checkAiPublishLimit(userId, excludeWorkId) {
    const result = await db.query(
        `SELECT COUNT(*)::int AS n,
                MIN(COALESCE(published_at, created_at)) AS oldest
           FROM works
          WHERE author_id = $1
            AND ai_text_usage = ANY($2::text[])
            AND original_work_id IS NULL
            AND (status = 'published' OR published_at IS NOT NULL)
            AND COALESCE(published_at, created_at) > NOW() - ($3::int * INTERVAL '1 day')
            AND ($4::uuid IS NULL OR work_id <> $4::uuid)`,
        [userId, AI_PUBLISH_LIMIT.LEVELS, AI_PUBLISH_LIMIT.DAYS, excludeWorkId || null]
    );
    const row = result.rows[0];
    if (row.n < AI_PUBLISH_LIMIT.MAX) return null;
    // いちばん古い1件が期間から外れる日＝次に公開できる日
    const nextDate = new Date(new Date(row.oldest).getTime() + AI_PUBLISH_LIMIT.DAYS * 86400000);
    return {
        status: 429,
        body: {
            error: `AI-generated works are limited to ${AI_PUBLISH_LIMIT.MAX} per ${AI_PUBLISH_LIMIT.DAYS} days.`,
            code: 'AI_PUBLISH_LIMIT',
            max: AI_PUBLISH_LIMIT.MAX,
            days: AI_PUBLISH_LIMIT.DAYS,
            nextDate: nextDate.toISOString().slice(0, 10)
        }
    };
}

module.exports = { AI_PUBLISH_LIMIT, countsTowardAiLimit, checkAiPublishLimit };
