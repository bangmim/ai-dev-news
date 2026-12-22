import { readFile } from 'node:fs/promises';

const fileUrl = new URL('../content/news.json', import.meta.url);
const data = JSON.parse(await readFile(fileUrl, 'utf8'));
if (!Array.isArray(data)) throw new Error('content/news.json은 배열이어야 합니다.');

const seen = new Set();
for (const [index, item] of data.entries()) {
  if (!item || typeof item !== 'object') throw new Error(`news[${index}]가 객체가 아닙니다.`);
  if (!item.id || !item.title || !item.date || !item.sourceUrl) throw new Error(`news[${index}] 필수값이 없습니다.`);
  if (!/^https:\/\//.test(item.sourceUrl)) throw new Error(`news[${index}] 원문 링크가 HTTPS가 아닙니다.`);
  if (seen.has(item.id)) throw new Error(`중복 뉴스 ID: ${item.id}`);
  seen.add(item.id);
  if (!Array.isArray(item.categories) || !item.categories.length) throw new Error(`news[${index}] 카테고리가 없습니다.`);
}

console.log(`Validated ${data.length} Naver news item(s).`);
