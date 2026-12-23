import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { feeds } from './news-feed.mjs';
import { findWriterMemo } from './writer-memo.mjs';

const dir = new URL('../content/updates/', import.meta.url);
const files = (await readdir(dir)).filter((file) => file.endsWith('.md')).sort();
const required = ['## 한줄 요약', '## 용어부터 이해하기', '## 왜 중요한가요?', '## 바로 해볼 학습 순서', '## 작은 실습', '## 출처'];
const urls = new Set();
const titles = new Set();
const errors = [];
const checkMemo = (label, text) => { const memo = findWriterMemo(text); if (memo) errors.push(`${label}: 작성자 메모로 보이는 말이 있음 「${memo}」`); };

for (const file of files) {
  const text = await readFile(new URL(file, dir), 'utf8');
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/);
  if (!frontmatter) { errors.push(`${file}: frontmatter missing`); continue; }
  const id = frontmatter[1].match(/^id:\s*["'](.+?)["']$/m)?.[1];
  for (const key of ['updated_at', 'learning_goal', 'source_checked_at', 'novelty_type', 'source_type', 'reading_time']) if (!new RegExp(`^${key}:`, 'm').test(frontmatter[1])) errors.push(`${file}: ${key} missing`);
  const title = frontmatter[1].match(/^title:\s*["'](.+?)["']$/m)?.[1];
  const sourceUrl = frontmatter[1].match(/^source_url:\s*["'](.+?)["']$/m)?.[1];
  if (!id) errors.push(`${file}: id missing`);
  if (!title) errors.push(`${file}: title missing`);
  if (title && titles.has(title)) errors.push(`${file}: duplicate title`);
  if (title) titles.add(title);
  if (!sourceUrl || !/^https:\/\//.test(sourceUrl)) errors.push(`${file}: source_url must use https`);
  if (sourceUrl && urls.has(sourceUrl)) errors.push(`${file}: duplicate source_url`);
  if (sourceUrl) urls.add(sourceUrl);
  for (const section of required) if (!text.includes(section)) errors.push(`${file}: missing ${section}`);
  checkMemo(file, text);
  if (/api[_-]?key|sk-[A-Za-z0-9]{20,}|BEGIN PRIVATE KEY/i.test(text)) errors.push(`${file}: possible secret detected`);
}

const index = JSON.parse(await readFile(new URL('../content/index.json', import.meta.url), 'utf8'));
for (const file of files) {
  const entry = index.find((item) => item.markdownUrl === `content/updates/${file}`);
  if (!entry) { errors.push(`${file}: content/index.json 에 없음`); continue; }
  const text = await readFile(new URL(file, dir), 'utf8');
  if (entry.sourceUrl !== text.match(/^source_url:\s*["'](.+?)["']$/m)?.[1]) errors.push(`${file}: index.json 의 sourceUrl 이 다름`);
  const highlights = entry.highlights ?? [];
  checkMemo(`${file}: index.json 의 summary`, entry.summary);
  if (!highlights.length && (entry.summary ?? '').length < 250) errors.push(`${file}: index.json 의 summary 가 250자보다 짧음`);
  for (const item of highlights) {
    checkMemo(`${file}: highlights (${item.title})`, item.summary);
    if (!item.category || !item.title || !item.summary || !item.sourceName) errors.push(`${file}: highlights 필수값 없음`);
    if ((item.summary ?? '').length < 250) errors.push(`${file}: highlights 요약이 250자보다 짧음 (${item.title})`);
    if (!/^https?:\/\//.test(item.sourceUrl ?? '') || !text.includes(`(${item.sourceUrl})`)) errors.push(`${file}: highlights 출처가 본문에 없음 (${item.title})`);
  }
  // 한 글을 여러 뉴스 분야에 넣을 때는 같은 카드가 반복되지 않게 분야별 요약이 있어야 한다.
  const newsCategories = (entry.categories ?? []).filter((value) => ['대한민국 주요 이슈', '경제·산업', '국내주식', '해외주식'].includes(value));
  if (newsCategories.length > 1) for (const value of newsCategories) if (!highlights.some((item) => item.category === value)) errors.push(`${file}: ${value} 요약이 highlights 에 없음`);
  const listed = text.match(/^categories:\s*(\[.*\])$/m)?.[1];
  if (listed && JSON.stringify(entry.categories) !== JSON.stringify(JSON.parse(listed))) errors.push(`${file}: index.json 의 categories 가 다름`);
}

const korean = JSON.parse(await readFile(new URL('../content/news-ko.json', import.meta.url), 'utf8'));
for (const [url, entry] of Object.entries(korean)) {
  checkMemo(`news-ko.json (${url})`, entry.summary);
  if (!/^https:\/\//.test(url)) errors.push(`news-ko.json: 원문 주소가 올바르지 않음 (${url})`);
  if (!feeds.some((feed) => feed.id === entry.feed) || Number.isNaN(Date.parse(entry.publishedAt))) errors.push(`news-ko.json: feed 또는 publishedAt 이 올바르지 않음 (${url})`);
  if (!/[가-힣]/.test(entry.title ?? '')) errors.push(`news-ko.json: 한국어 제목이 없음 (${url})`);
  if (!/[가-힣]/.test(entry.summary ?? '') || entry.summary.length < 250) errors.push(`news-ko.json: 한국어 요약이 없거나 250자보다 짧음 (${url})`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${files.length} Markdown article(s).`);
