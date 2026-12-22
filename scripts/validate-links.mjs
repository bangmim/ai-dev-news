import { readdir, readFile } from 'node:fs/promises';

const dir = new URL('../content/updates/', import.meta.url);
const files = (await readdir(dir)).filter((file) => file.endsWith('.md'));
const urls = new Set();
const errors = [];
for (const file of files) {
  const text = await readFile(new URL(file, dir), 'utf8');
  for (const url of text.matchAll(/https:\/\/[^\s)"']+/g)) urls.add(url[0]);
}
const headers = { 'user-agent': 'ai-dev-news-validator/1.0' };
const request = async (url, method) => {
  const response = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(15000), headers });
  await response.body?.cancel();
  return response;
};
// 연결 실패와 서버 오류(5xx)만 다시 시도한다. 404 같은 응답은 바로 오류로 본다.
const check = async (url) => {
  let failure;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    try {
      let response = await request(url, 'HEAD');
      // HEAD 를 지원하지 않는 사이트가 있어 실패하면 GET 으로 확인한다.
      if (!response.ok) response = await request(url, 'GET');
      if (response.ok) return;
      failure = `${response.status} ${url}`;
      if (response.status < 500) break;
    } catch (error) { failure = `${error.message} ${url}`; }
  }
  errors.push(failure);
};
await Promise.all([...urls].map(check));
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${urls.size} external link(s).`);
