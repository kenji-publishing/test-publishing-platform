/**
 * 連載まわりの共通処理
 *
 *  - announceEpisode(workId) … 連載の話が公開されたとき、フォローしている人に知らせる
 *  - publishDueWorks()       … 予約の時刻が来た作品を公開する（scripts/publish-scheduled.js から呼ぶ）
 *  - readSchedule() / resolveSeries() … works.js の登録・編集が使う入力の確かめ
 *
 * 予約公開の作品は、状態が draft のまま works.publish_at に日時が入っている。
 */
const db = require('../config/database');
const { createNotification } = require('./notificationService');
const { t } = require('../config/seriesText');
const { AI_PUBLISH_LIMIT, countsTowardAiLimit, checkAiPublishLimit } = require('../config/publishLimits');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// 予約できるのは「いまより後」で、1年先まで
const MAX_SCHEDULE_DAYS = 366;

function badRequest(message, code) {
    const e = new Error(message);
    e.status = 400;
    e.code = code;
    return e;
}

/**
 * 画面から来た予約日時を確かめる。
 *   undefined       … 送られていない（編集では「今のまま」）
 *   null / ''       … 予約を取り消す
 *   日時の文字列    … その日時（過去・1年より先は断る）
 * 戻り値: undefined | null | Date
 */
function readSchedule(value) {
    if (value === undefined) return undefined;
    if (value === null || value === '') return null;
    const d = new Date(value);
    if (isNaN(d.getTime())) throw badRequest('Invalid publish date', 'SCHEDULE_INVALID');
    const now = Date.now();
    if (d.getTime() <= now) throw badRequest('The publish date must be in the future', 'SCHEDULE_PAST');
    if (d.getTime() > now + MAX_SCHEDULE_DAYS * 86400000) {
        throw badRequest('The publish date must be within one year', 'SCHEDULE_TOO_FAR');
    }
    return d;
}

/**
 * 連載の指定を確かめる。自分の連載だけを指せる（他人の連載に話を足せないように）。
 *   undefined … 送られていない（編集では「今のまま」）
 *   null / '' … 連載から外す
 * 戻り値: undefined | null | series_id
 */
async function resolveSeries(seriesId, userId) {
    if (seriesId === undefined) return undefined;
    if (seriesId === null || seriesId === '') return null;
    if (!UUID_RE.test(String(seriesId))) throw badRequest('Series not found', 'SERIES_NOT_FOUND');
    const r = await db.query(
        'SELECT series_id FROM series WHERE series_id = $1 AND author_id = $2',
        [seriesId, userId]);
    if (r.rows.length === 0) throw badRequest('Series not found', 'SERIES_NOT_FOUND');
    return r.rows[0].series_id;
}

/**
 * 話数を決める。指定があればそれ（1〜99999）、無ければ「いまの最後の話の次」。
 * excludeWorkId: 編集中の作品（自分自身を数えない）
 */
async function resolveEpisodeNo(seriesId, requested, excludeWorkId) {
    const n = Math.round(Number(requested));
    if (requested !== undefined && requested !== null && requested !== '' && Number.isFinite(n) && n >= 1 && n <= 99999) {
        return n;
    }
    const r = await db.query(
        `SELECT COALESCE(MAX(episode_no), 0) + 1 AS next FROM works
          WHERE series_id = $1 AND status <> 'deleted'
            AND ($2::uuid IS NULL OR work_id <> $2::uuid)`,
        [seriesId, excludeWorkId || null]);
    return r.rows[0].next;
}

/**
 * 連載の話が公開されたことを、フォローしている人に知らせる。
 * 何度呼んでも1回しか知らせない（episode_announced_at に印を付けてから送る）。
 * 連載に属さない作品・まだ公開されていない作品では何もしない。
 * 通知の失敗で公開そのものを止めないよう、例外は外に出さない。
 */
async function announceEpisode(workId) {
    try {
        // o = 連載に入っている話そのもの。翻訳版（連載には入っていない）は、原作の話を通して連載を見つける
        const marked = await db.query(
            `UPDATE works w SET episode_announced_at = NOW()
               FROM works o JOIN series s ON s.series_id = o.series_id
              WHERE w.work_id = $1
                AND o.work_id = CASE WHEN w.series_id IS NOT NULL THEN w.work_id ELSE w.original_work_id END
                AND o.status = 'published'
                AND w.status = 'published' AND w.episode_announced_at IS NULL
              RETURNING w.work_id, w.title, o.episode_no, w.author_id, w.language,
                        (w.series_id IS NULL) AS is_translation,
                        s.series_id, s.title AS series_title, s.author_id AS series_author_id`,
            [workId]);
        if (marked.rows.length === 0) return 0;
        const ep = marked.rows[0];

        // 連載の「更新した日」を動かす（一覧の並びと、手で入れた古い予定の片付け）。翻訳版では動かさない
        if (!ep.is_translation) {
            await db.query(
                `UPDATE series SET updated_at = NOW(),
                        next_episode_at = CASE WHEN next_episode_at <= NOW() THEN NULL ELSE next_episode_at END
                  WHERE series_id = $1`, [ep.series_id]);
        }

        // 原作の話は、フォローしている人みんなに。翻訳版は、その言語を使っている人にだけ知らせる
        const followers = await db.query(
            `SELECT f.user_id, f.email_enabled, u.preferred_language
               FROM series_follows f JOIN users u ON u.user_id = f.user_id
              WHERE f.series_id = $1 AND u.account_status = 'active'
                AND f.user_id <> $2 AND f.user_id <> $3
                AND ($4::text IS NULL OR LOWER(u.preferred_language) = LOWER($4::text))`,
            [ep.series_id, ep.author_id, ep.series_author_id, ep.is_translation ? (ep.language || '') : null]);

        // 連載の題名は、受け取る人の言語のものが登録されていればそれを使う
        const titles = {};
        (await db.query('SELECT language, title FROM series_translations WHERE series_id = $1', [ep.series_id]))
            .rows.forEach(r => { titles[String(r.language).toLowerCase()] = r.title; });

        let sent = 0;
        for (const f of followers.rows) {
            const lang = f.preferred_language;
            const vars = { series: titles[String(lang || '').toLowerCase()] || ep.series_title, n: ep.episode_no || '', title: ep.title };
            try {
                await createNotification({
                    userId: f.user_id,
                    type: 'new_episode',
                    title: t('newTitle', lang, vars),
                    message: t('newMessage', lang, vars),
                    actionUrl: `/pages/work-detail.html?id=${ep.work_id}`,
                    icon: 'fa-book-open',
                    metadata: { seriesId: ep.series_id, workId: ep.work_id, episodeNo: ep.episode_no },
                    email: f.email_enabled ? {
                        subject: t('emailSubject', lang, vars),
                        lines: [t('newMessage', lang, vars), t('emailWhy', lang, vars)],
                        actionLabel: t('emailButton', lang, vars)
                    } : null
                });
                sent++;
            } catch (e) {
                console.error('[series] follower notice failed:', e.message);
            }
        }
        return sent;
    } catch (e) {
        console.error('[series] announceEpisode failed:', e.message);
        return 0;
    }
}

async function tellAuthor(work, titleKey, messageKey, vars) {
    try {
        const u = await db.query('SELECT preferred_language FROM users WHERE user_id = $1', [work.author_id]);
        const lang = u.rows[0] && u.rows[0].preferred_language;
        const all = Object.assign({ title: work.title }, vars || {});
        await createNotification({
            userId: work.author_id,
            type: 'system',
            title: t(titleKey, lang, all),
            message: t(messageKey, lang, all),
            actionUrl: '/pages/my-works.html',
            icon: titleKey === 'failedTitle' ? 'fa-triangle-exclamation' : 'fa-calendar-check',
            // 公開できなかったときはメールでも知らせる（気づかないと連載が止まったままになる）
            email: titleKey === 'failedTitle' ? {
                subject: t(titleKey, lang, all) + ' – AuctLect',
                lines: [t(messageKey, lang, all)],
                actionLabel: 'AuctLect'
            } : null
        });
    } catch (e) {
        console.error('[series] author notice failed:', e.message);
    }
}

/**
 * 予約の時刻が来た作品を公開する。
 *
 * 1件ずつ「まだ下書きで、予約の時刻を過ぎている」ことを条件に書き換えるので、
 * 2つ同時に動いても同じ作品を二重に公開・通知しない。
 * 公開できないもの（中身が無い・AI作品の上限）は予約を取り消して作家に知らせる。
 *
 * dryRun のときは何も変えずに、対象の一覧だけ返す。
 */
async function publishDueWorks({ dryRun = false } = {}) {
    const due = await db.query(
        `SELECT w.work_id, w.title, w.author_id, w.content_type, w.ai_text_usage, w.original_work_id,
                w.series_id, w.publish_at,
                (COALESCE(length(w.content), 0) > 0) AS has_text,
                EXISTS (SELECT 1 FROM work_pages p WHERE p.work_id = w.work_id) AS has_pages
           FROM works w JOIN users u ON u.user_id = w.author_id
          WHERE w.status = 'draft' AND w.publish_at IS NOT NULL AND w.publish_at <= NOW()
            AND u.account_status = 'active'
          ORDER BY w.publish_at, w.episode_no NULLS LAST`);

    const out = { published: [], cancelled: [] };
    for (const w of due.rows) {
        const empty = w.content_type === 'manga' ? !w.has_pages : !w.has_text;
        let refused = null;
        if (!empty && countsTowardAiLimit('published', w.ai_text_usage, w.original_work_id)) {
            refused = await checkAiPublishLimit(w.author_id, w.work_id);
        }

        if (empty || refused) {
            out.cancelled.push({ workId: w.work_id, title: w.title, reason: empty ? 'empty' : 'ai_limit' });
            if (dryRun) continue;
            const c = await db.query(
                `UPDATE works SET publish_at = NULL, updated_at = CURRENT_TIMESTAMP
                  WHERE work_id = $1 AND status = 'draft' AND publish_at IS NOT NULL`, [w.work_id]);
            if (c.rowCount > 0) {
                if (empty) await tellAuthor(w, 'failedTitle', 'failedEmpty');
                else await tellAuthor(w, 'failedTitle', 'failedLimit', {
                    max: AI_PUBLISH_LIMIT.MAX, days: AI_PUBLISH_LIMIT.DAYS, date: refused.body.nextDate
                });
            }
            continue;
        }

        out.published.push({ workId: w.work_id, title: w.title });
        if (dryRun) continue;
        const p = await db.query(
            `UPDATE works SET status = 'published', publish_at = NULL,
                    published_at = COALESCE(published_at, CURRENT_TIMESTAMP),
                    updated_at = CURRENT_TIMESTAMP
              WHERE work_id = $1 AND status = 'draft' AND publish_at <= NOW()`, [w.work_id]);
        if (p.rowCount === 0) continue;   // ほかの処理が先に公開した・作家が予約を取り消した
        await tellAuthor(w, 'publishedTitle', 'publishedMessage');
        await announceEpisode(w.work_id);   // 連載の話・連載の話の翻訳版でなければ、何もしない
    }
    return out;
}

module.exports = { readSchedule, resolveSeries, resolveEpisodeNo, announceEpisode, publishDueWorks, UUID_RE };
