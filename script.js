document.querySelectorAll('.category summary').forEach((summary) => {
  summary.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      summary.parentElement.open = !summary.parentElement.open;
    }
  });
});

document.querySelectorAll('a.source-link').forEach((link) => {
  const host = new URL(link.href).hostname.replace(/^www\./, '');
  const label = host === 'developer.android.com' ? 'Android Developers 원문 보기' : host === 'openai.com' ? 'OpenAI 원문 보기' : host === 'docs.expo.dev' ? 'Expo 공식 문서 보기' : '원문 사이트로 이동';
  link.firstChild.textContent = label + ' ';
  link.setAttribute('aria-label', `${label} (새 탭)`);
});

const feed = document.createElement('section');
feed.id = 'latest-updates';
feed.className = 'latest-updates shell';
feed.setAttribute('aria-labelledby', 'latest-title');
feed.innerHTML = '<div class="section-heading"><p class="eyebrow">PUBLISHED ARCHIVE</p><h2 id="latest-title">자동 업데이트된 학습 글</h2><p class="learning-intro">검증과 중복 확인을 통과한 Markdown 글만 이곳에 쌓입니다.</p></div><div id="news-feed" class="news-feed"><p class="muted">게시된 학습 글을 불러오는 중입니다.</p></div>';
const learning = document.querySelector('.learning');
if (learning) learning.before(feed);

const newsFeed = feed.querySelector('#news-feed');
const latestDate = document.querySelector('#latest-date');
const formatDate = (value) => {
  const [year, month, day] = String(value || '').split('-');
  return year && month && day ? `${year}. ${month}. ${day}` : '';
};
fetch('content/index.json')
  .then((response) => response.ok ? response.json() : Promise.reject(new Error('feed unavailable')))
  .then((articles) => {
    if (latestDate && articles[0]?.date) latestDate.textContent = formatDate(articles[0].date);
    newsFeed.replaceChildren();
    for (const article of articles.slice(0, 8)) {
      const card = document.createElement('article');
      card.className = 'news-card';
      const meta = document.createElement('div');
      meta.className = 'news-meta';
      meta.textContent = `${article.date || ''} · ${article.category || 'AI 개발'}`;
      const title = document.createElement('h3');
      title.textContent = article.title || '제목 없음';
      const source = document.createElement('a');
      source.className = 'source-link';
      source.href = article.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = `${article.sourceName || '원문'} 사이트로 이동 ↗`;
      card.append(meta, title, source);
      newsFeed.append(card);
    }
    if (!articles.length) newsFeed.innerHTML = '<p class="muted">아직 게시된 학습 글이 없습니다.</p>';
  })
  .catch(() => { newsFeed.innerHTML = '<p class="muted">학습 글을 잠시 불러오지 못했습니다.</p>'; });
