import { readdir, readFile } from 'node:fs/promises';

const dir = new URL('../content/updates/', import.meta.url);
const files = (await readdir(dir)).filter((file) => file.endsWith('.md'));
const urls = new Set();
const errors = [];
for (const file of files) {
  const text = await readFile(new URL(file, dir), 'utf8');
  for (const url of text.matchAll(/https:\/\/[^\s)"']+/g)) urls.add(url[0]);
}
for (const url of urls) {
  try {
    let response = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'ai-dev-news-validator/1.0' } });
    if (response.status === 405 || response.status === 403) response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'ai-dev-news-validator/1.0' } });
    if (!response.ok) errors.push(`${response.status} ${url}`);
  } catch (error) { errors.push(`${error.message} ${url}`); }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Validated ${urls.size} external link(s).`);
