#!/usr/bin/env node
/**
 * 予約の時刻が来た作品を公開する。サーバーの cron で5分おきに動かす。
 *
 * 予約された作品は、状態が draft のまま works.publish_at に日時が入っている。
 * 時刻が来たものを published に変え、連載の話ならフォローしている人に知らせる。
 * 中身は services/seriesService.js の publishDueWorks()。何度動かしても安全。
 *
 *   node scripts/publish-scheduled.js              公開する
 *   node scripts/publish-scheduled.js --dry-run    対象を表示するだけ（何も変えない）
 *
 * 成功するたびに ~/backups/publish-scheduled-last-run に時刻を書く（健康診断が見る）。
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DRY_RUN = process.argv.includes('--dry-run');

(async () => {
    const { publishDueWorks } = require('../services/seriesService');
    const result = await publishDueWorks({ dryRun: DRY_RUN });
    const stamp = new Date().toISOString();
    // 何も無かった回は書かない（5分おきなのでログが埋まる）
    if (DRY_RUN || result.published.length || result.cancelled.length) {
        console.log(`${stamp} ${DRY_RUN ? '[dry-run] ' : ''}published=${result.published.length} cancelled=${result.cancelled.length}`);
        for (const w of result.published) console.log(`  published ${w.workId} ${w.title}`);
        for (const w of result.cancelled) console.log(`  cancelled ${w.workId} (${w.reason}) ${w.title}`);
    }
    if (!DRY_RUN) {
        try {
            const dir = path.join(os.homedir(), 'backups');
            if (fs.existsSync(dir)) fs.writeFileSync(path.join(dir, 'publish-scheduled-last-run'), stamp + '\n');
        } catch (e) { /* 印が書けなくても公開は済んでいる */ }
    }
    process.exit(0);
})().catch(e => {
    console.error(new Date().toISOString(), 'publish-scheduled failed:', e.message);
    process.exit(1);
});
