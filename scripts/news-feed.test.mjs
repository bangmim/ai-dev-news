import assert from 'node:assert/strict';
import test from 'node:test';
import { applyKorean, mergeItems, parseFeed, validateNews } from './news-feed.mjs';

const feed = { id: 'sample', name: 'Sample', category: 'AI 소식' };
const item = (title, url, date, extra = '') => `<item><title>${title}</title><link>${url}</link><pubDate>${date}</pubDate>${extra}</item>`;

test('같은 날 글도 발행 시각이 늦은 순서로 정렬한다', () => {
  const items = parseFeed(item('하', 'https://a.test/1', 'Tue, 22 Dec 2026 00:10:00 +0900') + item('가', 'https://a.test/2', 'Tue, 22 Dec 2026 18:00:00 +0900'), feed);
  assert.deepEqual(items.map((value) => value.title), ['가', '하']);
  assert.equal(items[1].date, '2026-12-22');
});

test('http 주소를 유지하고 원문 주소를 바꾸지 않는다', () => {
  const [value] = parseFeed(item('A', 'http://a.test/x?utm_source=rss&amp;id=1', 'Tue, 22 Dec 2026 00:00:00 GMT'), feed);
  assert.equal(value.sourceUrl, 'http://a.test/x?utm_source=rss&id=1');
});

test('Atom 링크와 CDATA 제목을 읽는다', () => {
  const [value] = parseFeed('<entry><title type="html"><![CDATA[A &amp; B]]></title><link rel="self" href="https://a.test/self"/><link rel="alternate" href="https://a.test/post"/><published>2026-12-17T00:00:00Z</published></entry>', feed);
  assert.equal(value.title, 'A & B');
  assert.equal(value.sourceUrl, 'https://a.test/post');
});

test('라벨이 있으면 해당 항목만 쓰고, 위험한 주소는 버린다', () => {
  const xml = item('Copilot 글', 'https://a.test/1', 'Tue, 22 Dec 2026 00:00:00 GMT', '<category><![CDATA[Copilot]]></category>')
    + item('다른 글', 'https://a.test/2', 'Tue, 22 Dec 2026 00:00:00 GMT')
    + item('위험', 'javascript:alert(1)', 'Tue, 22 Dec 2026 00:00:00 GMT', '<category><![CDATA[Copilot]]></category>');
  assert.deepEqual(parseFeed(xml, { ...feed, label: 'Copilot' }).map((value) => value.title), ['Copilot 글']);
});

test('RSS 가 아닌 응답은 실패로 본다', () => assert.throws(() => parseFeed('<html></html>', feed)));

test('중복을 합치고 잘못된 자료를 거부한다', () => {
  const [value] = parseFeed(item('A', 'https://a.test/1', 'Tue, 22 Dec 2026 00:00:00 GMT'), feed);
  assert.equal(mergeItems([value, value]).length, 1);
  assert.doesNotThrow(() => validateNews({ fetchedAt: value.publishedAt, items: [value] }));
  assert.throws(() => validateNews({ fetchedAt: value.publishedAt, items: [value, value] }));
  assert.throws(() => validateNews([]));
});

test('한국어 요약을 붙이고 RSS 에서 빠진 지난 소식도 남긴다', () => {
  const at = '2026-12-20T00:00:00.000Z';
  const items = ['1', '2'].map((key) => ({ id: `https://a.test/${key}`, sourceUrl: `https://a.test/${key}`, title: key, publishedAt: at }));
  const entry = (title) => ({ feed: 'openai', publishedAt: at, title, summary: '요약' });
  const result = applyKorean(items, { 'https://a.test/1': entry('하나'), 'https://a.test/old': entry('지난 소식') });
  const find = (key) => result.find((value) => value.id === `https://a.test/${key}`);
  assert.equal(result.length, 3);
  assert.deepEqual([find('1').title, find('1').korean, find('1').category], ['하나', true, 'AI 소식']);
  assert.equal(find('2').korean, undefined);
  assert.equal(find('old').date, '2026-12-20');
  assert.throws(() => applyKorean([], { 'https://a.test/x': { ...entry('엑스'), feed: 'none' } }));
});
