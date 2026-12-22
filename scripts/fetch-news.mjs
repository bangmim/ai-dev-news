import { writeFile } from 'node:fs/promises';
import { feeds, mergeItems, parseFeed, validateNews } from './news-feed.mjs';

const outputPath = new URL('../content/news.json', import.meta.url);
const dryRun = process.argv.includes('--dry-run');
// 예약 실행용: 모든 출처가 실패하면 배포를 멈춰 문제를 드러낸다. 글 배포(push)는 막지 않는다.
const strict = process.argv.includes('--strict');
// 일부 출처가 실패하면 지금 게시된 목록에서 그 출처의 항목을 이어 쓴다.
const previousUrl = process.env.NEWS_PREVIOUS_URL;

const get = async (url) => {
  let failure;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'ai-dev-news/1.0' } });
      if (response.ok) return await response.text();
      failure = new Error(`HTTP ${response.status}`);
      if (response.status < 500 && response.status !== 429) break;
    } catch (error) { failure = error; }
  }
  throw failure;
};

const results = await Promise.allSettled(feeds.map(async (feed) => parseFeed(await get(feed.url), feed)));
const failed = feeds.filter((_, index) => results[index].status === 'rejected');
results.forEach((result, index) => {
  if (result.status === 'rejected') console.log(`::warning::${feeds[index].name} 수집 실패: ${result.reason?.message}`);
  else console.log(`${feeds[index].name}: ${result.value.length}개`);
});
if (strict && failed.length === feeds.length) throw new Error('모든 출처 수집에 실패했습니다.');

let previous = null;
if (failed.length && previousUrl) {
  try { previous = validateNews(JSON.parse(await get(previousUrl))); }
  catch (error) { console.log(`::warning::이전 목록을 읽지 못했습니다: ${error.message}`); }
}
const failedIds = new Set(failed.map((feed) => feed.id));
const items = mergeItems([
  ...results.flatMap((result) => result.status === 'fulfilled' ? result.value : []),
  ...(previous?.items ?? []).filter((item) => failedIds.has(item.feed))
]);
// 새로 받은 것이 하나도 없으면 「마지막 확인」 시각을 새것처럼 바꾸지 않는다.
const fetchedAt = failed.length === feeds.length && previous ? previous.fetchedAt : new Date().toISOString();
const data = validateNews({ fetchedAt, items });
console.log(`개발 소식 ${items.length}개`);
if (dryRun) console.log('dry-run: 파일을 쓰지 않았습니다.');
else await writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`);
