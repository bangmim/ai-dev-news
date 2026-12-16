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
feed.innerHTML = '<div class="section-heading"><p class="eyebrow">PUBLISHED ARCHIVE</p><h2 id="latest-title">자동 업데이트된 학습 글</h2><p class="learning-intro">새 글이 위에 추가되고, 지난 학습 글도 삭제하지 않고 계속 보관합니다.</p></div><div id="news-feed" class="news-feed"><p class="muted">게시된 학습 글을 불러오는 중입니다.</p></div>';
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
    if (learning) {
      const title = learning.querySelector('#learning-title');
      const intro = learning.querySelector('.learning-intro');
      const firstLesson = learning.querySelector('.lesson-card');
      if (title) title.textContent = '날짜별 학습 노트';
      if (intro) intro.textContent = '소식을 읽고 끝내지 않도록, 날짜별로 개념을 이해하고 작은 기능으로 연습하는 순서까지 정리했습니다.';
      if (firstLesson && !learning.querySelector('.learning-day-heading')) {
        const heading = document.createElement('div');
        heading.className = 'learning-day-heading';
        heading.innerHTML = `<p class="eyebrow">${formatDate(articles[0]?.date) || '최신 날짜'}</p><h3>학습 노트 ${learning.querySelectorAll('.lesson-card').length}개</h3>`;
        firstLesson.before(heading);
      }
    }
    newsFeed.replaceChildren();
    const grouped = new Map();
    for (const article of articles) {
      const date = article.date || '날짜 미상';
      if (!grouped.has(date)) grouped.set(date, []);
      grouped.get(date).push(article);
    }
    for (const [date, dayArticles] of grouped) {
      const day = document.createElement('section');
      day.className = 'news-day';
      const heading = document.createElement('h3');
      heading.className = 'news-day-title';
      heading.textContent = `${formatDate(date) || date} · ${dayArticles.length}개 글`;
      const grid = document.createElement('div');
      grid.className = 'news-day-grid';
      for (const article of dayArticles) {
        const card = document.createElement('article');
        card.className = 'news-card';
        const meta = document.createElement('div');
        meta.className = 'news-meta';
        meta.textContent = `${article.category || 'AI 개발'} · ${article.importance === 'high' ? '중요' : '읽어보기'}`;
        const title = document.createElement('h4');
        title.textContent = article.title || '제목 없음';
        const source = document.createElement('a');
        source.className = 'source-link';
        source.href = article.sourceUrl;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = `${article.sourceName || '원문'} 사이트로 이동 ↗`;
        card.append(meta, title, source);
        grid.append(card);
      }
      day.append(heading, grid);
      newsFeed.append(day);
    }
    if (!articles.length) newsFeed.innerHTML = '<p class="muted">아직 게시된 학습 글이 없습니다.</p>';
  })
  .catch(() => { newsFeed.innerHTML = '<p class="muted">학습 글을 잠시 불러오지 못했습니다.</p>'; });
