// 공식 RSS·Atom 을 읽어 화면에 쓸 목록으로 바꾸는 순수 함수 모음(네트워크·파일 접근 없음).

export const categories = ['AI 소식', '프론트엔드', 'React Native·Expo', 'Android·iOS'];

export const feeds = [
  { id: 'openai', name: 'OpenAI', category: 'AI 소식', url: 'https://openai.com/news/rss.xml' },
  // GitHub 변경 기록은 AI 와 무관한 항목이 많아 Copilot 라벨만 쓴다.
  { id: 'github', name: 'GitHub Changelog', category: 'AI 소식', url: 'https://github.blog/changelog/feed/', label: 'Copilot' },
  { id: 'react', name: 'React', category: '프론트엔드', url: 'https://react.dev/rss.xml' },
  { id: 'webdev', name: 'web.dev', category: '프론트엔드', url: 'https://web.dev/feed.xml' },
  { id: 'react-native', name: 'React Native', category: 'React Native·Expo', url: 'https://reactnative.dev/blog/rss.xml' },
  { id: 'expo-changelog', name: 'Expo Changelog', category: 'React Native·Expo', url: 'https://expo.dev/changelog/rss.xml' },
  { id: 'expo-blog', name: 'Expo Blog', category: 'React Native·Expo', url: 'https://expo.dev/blog/rss.xml' },
  { id: 'android', name: 'Android Developers', category: 'Android·iOS', url: 'https://android-developers.googleblog.com/feeds/posts/default?alt=rss' },
  { id: 'apple', name: 'Apple Developer', category: 'Android·iOS', url: 'https://developer.apple.com/news/rss/news.rss' }
];

const itemsPerFeed = 8;
const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

const decode = (value) => value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
  if (code[0] !== '#') return named[code.toLowerCase()] ?? whole;
  const point = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
  return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : whole;
});

const rawTag = (xml, name) => {
  const body = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'))?.[1] ?? '';
  const cdata = body.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return cdata ? cdata[1] : decode(body);
};

const link = (xml) => {
  const text = rawTag(xml, 'link').trim();
  if (text) return text;
  const tags = xml.match(/<link\s[^>]*>/gi) ?? [];
  const tag = tags.find((value) => /rel=["']alternate["']/i.test(value)) ?? tags.find((value) => !/\srel=/i.test(value));
  return decode(tag?.match(/\shref=["']([^"']+)["']/i)?.[1] ?? '');
};

const isWebUrl = (value) => {
  try { return ['https:', 'http:'].includes(new URL(value).protocol); } catch { return false; }
};

export const seoulDate = (iso) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(new Date(iso));

const newestFirst = (a, b) => b.publishedAt.localeCompare(a.publishedAt);

export const parseFeed = (xml, feed) => {
  const blocks = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) ?? [];
  if (!blocks.length) throw new Error('RSS 항목이 없습니다.');
  const items = [];
  for (const block of blocks) {
    if (feed.label && !block.includes(`<![CDATA[${feed.label}]]>`)) continue;
    const title = decode(rawTag(block, 'title')).replace(/\s+/g, ' ').trim();
    const sourceUrl = link(block);
    const published = new Date(rawTag(block, 'pubDate') || rawTag(block, 'published') || rawTag(block, 'updated'));
    if (!title || !isWebUrl(sourceUrl) || Number.isNaN(published.getTime())) continue;
    const publishedAt = published.toISOString();
    items.push({
      id: sourceUrl, feed: feed.id, title, date: seoulDate(publishedAt), publishedAt,
      category: feed.category, categories: [feed.category], sourceName: feed.name, sourceUrl
    });
  }
  return items.sort(newestFirst).slice(0, itemsPerFeed);
};

export const mergeItems = (items) => [...new Map(items.map((item) => [item.id, item])).values()].sort(newestFirst);

// 원문을 읽고 쓴 한국어 제목·요약(content/news-ko.json)을 붙인다. 화면에는 이 소식만 나온다.
// RSS 목록에서 빠진 지난 소식도 저장해 둔 값으로 이어 보여 준다.
export const applyKorean = (items, korean) => {
  const stored = Object.entries(korean).map(([sourceUrl, entry]) => {
    const feed = feeds.find((value) => value.id === entry.feed);
    if (!feed) throw new Error(`news-ko.json 출처를 알 수 없습니다: ${sourceUrl}`);
    return {
      id: sourceUrl, feed: feed.id, title: entry.title, date: seoulDate(entry.publishedAt), publishedAt: entry.publishedAt,
      category: feed.category, categories: [feed.category], sourceName: feed.name, sourceUrl, summary: entry.summary, korean: true
    };
  });
  return mergeItems([...items, ...stored]);
};

export const validateNews = (data) => {
  if (!data || Number.isNaN(Date.parse(data.fetchedAt)) || !Array.isArray(data.items)) throw new Error('news.json 형식이 올바르지 않습니다.');
  const seen = new Set();
  data.items.forEach((item, index) => {
    for (const key of ['id', 'feed', 'title', 'date', 'publishedAt', 'sourceName']) {
      if (typeof item?.[key] !== 'string' || !item[key]) throw new Error(`news[${index}] ${key} 값이 없습니다.`);
    }
    if (!isWebUrl(item.sourceUrl)) throw new Error(`news[${index}] 원문 링크가 올바르지 않습니다.`);
    if (Number.isNaN(Date.parse(item.publishedAt))) throw new Error(`news[${index}] 발행 시각이 올바르지 않습니다.`);
    if (!Array.isArray(item.categories) || !item.categories.length || item.categories.some((value) => !categories.includes(value))) throw new Error(`news[${index}] 카테고리가 올바르지 않습니다.`);
    if (seen.has(item.id)) throw new Error(`중복 소식: ${item.id}`);
    seen.add(item.id);
  });
  return data;
};
