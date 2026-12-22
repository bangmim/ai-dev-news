import { writeFile } from 'node:fs/promises';

const outputPath = new URL('../content/news.json', import.meta.url);
const clientId = process.env.NAVER_CLIENT_ID?.trim();
const clientSecret = process.env.NAVER_CLIENT_SECRET?.trim();
const dryRun = process.argv.includes('--dry-run');

if (!clientId || !clientSecret) {
  console.log('NAVER_CLIENT_ID 또는 NAVER_CLIENT_SECRET이 없어 뉴스 수집을 건너뜁니다.');
  process.exit(0);
}

const categoryQueries = [
  ['대한민국 주요 이슈', '대한민국 주요 뉴스 정책 사회'],
  ['경제·산업', '경제 산업 금리 물가 한국'],
  ['국내주식', '국내 주식 코스피 코스닥'],
  ['해외주식', '미국 증시 해외 주식 글로벌 기업'],
  ['AI 소식', 'AI 인공지능 생성형 AI 기술'],
  ['프론트엔드', '프론트엔드 웹 개발 React JavaScript'],
  ['React Native·Expo', 'React Native Expo 모바일 앱 개발'],
  ['Android·iOS', 'Android iOS 모바일 앱 개발']
];

const stripHtml = (value = '') => String(value)
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/\s+/g, ' ')
  .trim();

const dateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  return formatter.format(date);
};

const sourceName = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '네이버 뉴스';
  }
};

const canonicalUrl = (value) => {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return '';
    [...url.searchParams.keys()]
      .filter((key) => /^(utm_|fbclid$|gclid$|nclid$)/i.test(key))
      .forEach((key) => url.searchParams.delete(key));
    url.hash = '';
    url.pathname = url.pathname.replace(/\/$/, '') || '/';
    return url.toString();
  } catch {
    return '';
  }
};

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const requestNews = async (query) => {
  const url = new URL('https://openapi.naver.com/v1/search/news.json');
  url.searchParams.set('query', query);
  url.searchParams.set('display', '8');
  url.searchParams.set('start', '1');
  url.searchParams.set('sort', 'date');
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          'X-Naver-Client-Id': clientId,
          'X-Naver-Client-Secret': clientSecret
        },
        signal: AbortSignal.timeout(15_000)
      });
      if (response.ok) {
        const data = await response.json();
        if (!Array.isArray(data.items)) throw new Error('Naver API 응답에 items가 없습니다.');
        return data.items;
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error(`Naver API 인증 실패 (${response.status})`);
      }
      if (![429, 500, 502, 503, 504].includes(response.status)) {
        throw new Error(`Naver API 오류 (${response.status})`);
      }
      if (attempt < 2) await sleep(2 ** attempt * 1000);
    } catch (error) {
      if (attempt === 2 || (error instanceof Error && /인증 실패|오류 \(4\d\d\)/.test(error.message))) throw error;
      if (attempt < 2) await sleep(2 ** attempt * 1000);
    }
  }
  throw new Error('Naver API 요청에 실패했습니다.');
};

const allItems = [];
for (const [category, query] of categoryQueries) {
  const items = await requestNews(query);
  for (const item of items) {
    const sourceUrl = canonicalUrl(item.originallink || item.link);
    if (!sourceUrl || !item.title) continue;
    allItems.push({
      id: sourceUrl,
      title: stripHtml(item.title),
      date: dateKey(item.pubDate),
      category,
      categories: [category],
      importance: 'update',
      summary: stripHtml(item.description),
      sourceName: sourceName(sourceUrl),
      sourceUrl,
      naverUrl: item.link,
      provider: '네이버 뉴스 검색 결과',
      fetchedAt: new Date().toISOString()
    });
  }
}

const unique = new Map();
for (const item of allItems) {
  const current = unique.get(item.id);
  if (current) {
    if (!current.categories.includes(item.category)) current.categories.push(item.category);
  } else {
    unique.set(item.id, item);
  }
}

const sorted = [...unique.values()].sort((a, b) => `${b.date}${b.title}`.localeCompare(`${a.date}${a.title}`));
if (!sorted.length) throw new Error('네이버 API에서 유효한 뉴스 결과를 받지 못했습니다. 기존 파일을 유지합니다.');

const result = sorted
  .filter((item) => item?.id && item?.date)
  .sort((a, b) => `${b.date}${b.title}`.localeCompare(`${a.date}${a.title}`))
  .slice(0, 64);

const counts = categoryQueries.map(([category]) => [category, result.filter((item) => item.categories?.includes(category)).length]);
console.log(`Naver 뉴스 ${result.length}개를 준비했습니다.`);
console.table(Object.fromEntries(counts));
if (!dryRun) await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`);
else console.log('dry-run이므로 content/news.json은 변경하지 않았습니다.');
