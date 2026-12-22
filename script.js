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
feed.innerHTML = '<div class="section-heading"><p class="eyebrow">PUBLISHED ARCHIVE</p><h2 id="latest-title">확인하고 게시한 학습 글</h2><p class="learning-intro">새 글이 위에 추가되고, 지난 학습 글도 삭제하지 않고 계속 보관합니다.</p></div><div id="news-feed" class="news-feed"><p class="muted">게시된 학습 글을 불러오는 중입니다.</p></div>';
const learning = document.querySelector('.learning');
if (learning) learning.before(feed);

const newsFeed = feed.querySelector('#news-feed');
const latestDate = document.querySelector('#latest-date');
const summaryGrid = document.querySelector('.summary-grid');
const categoryList = document.querySelector('#category-list');
const formatDate = (value) => {
  const [year, month, day] = String(value || '').split('-');
  return year && month && day ? `${year}. ${month}. ${day}` : '';
};
const calendar = document.createElement('div');
calendar.className = 'archive-calendar';
calendar.setAttribute('aria-labelledby', 'calendar-title');
calendar.innerHTML = '<div class="calendar-heading"><div><p class="eyebrow">DATE ARCHIVE</p><h3 id="calendar-title">날짜로 찾아보기</h3><p class="calendar-help">글이 있는 날짜는 진하게 표시됩니다.</p></div><div class="calendar-nav"><button type="button" class="calendar-button" data-calendar-action="previous" aria-label="이전 달">←</button><strong class="calendar-month" aria-live="polite"></strong><button type="button" class="calendar-button" data-calendar-action="next" aria-label="다음 달">→</button></div></div><div class="calendar-grid"></div><p class="calendar-status" aria-live="polite"></p>';
newsFeed.before(calendar);
const calendarMonth = calendar.querySelector('.calendar-month');
const calendarGrid = calendar.querySelector('.calendar-grid');
const calendarStatus = calendar.querySelector('.calendar-status');
const previousMonthButton = calendar.querySelector('[data-calendar-action="previous"]');
const nextMonthButton = calendar.querySelector('[data-calendar-action="next"]');
const todayKey = (() => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
})();
const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const dateFromKey = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
  const [year, month, day] = String(value).split('-').map(Number);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || month < 1 || month > 12 || day < 1) return null;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
};

const categoryMeta = {
  '대한민국 주요 이슈': { icon: 'KR', tone: 'blue', description: '국내 정책·사회·사법·생활 이슈' },
  '경제·산업': { icon: '₩', tone: 'orange', description: '금리·물가·산업·경제 흐름' },
  '국내주식': { icon: 'K', tone: 'green', description: '코스피·코스닥과 국내 업종' },
  '해외주식': { icon: 'US', tone: 'purple', description: '해외 지수와 주요 기업' },
  'AI 소식': { icon: 'AI', tone: 'blue', description: 'AI 모델·서비스·산업 변화' },
  '프론트엔드': { icon: '</>', tone: 'orange', description: '웹 인터페이스와 React 생태계' },
  'React Native·Expo': { icon: 'RN', tone: 'purple', description: '크로스플랫폼 앱 개발' },
  'Android·iOS': { icon: 'OS', tone: 'green', description: '모바일 플랫폼과 앱 생태계' }
};

const categoryForArticle = (article) => {
  const values = Array.isArray(article.categories) && article.categories.length ? article.categories : [article.category];
  const inferred = new Set(values.filter(Boolean));
  const category = String(article.category || '');
  if (category.includes('Android')) inferred.add('Android·iOS');
  if (category.includes('React Native') || category.includes('Expo')) inferred.add('React Native·Expo');
  if (category.includes('AI')) inferred.add('AI 소식');
  if (category.includes('경제')) inferred.add('경제·산업');
  if (category.includes('주식')) inferred.add(category.includes('해외') ? '해외주식' : '국내주식');
  if (category.includes('대한민국')) inferred.add('대한민국 주요 이슈');
  return [...inferred].filter((value) => categoryMeta[value]);
};

// 분야마다 RSS 소식이 있으면 그것을, 없으면 승인해 게시한 글을 보여 준다.
const renderCategoryNews = (newsItems, articles, notice = '') => {
  if (!categoryList) return;
  const grouped = new Map(Object.keys(categoryMeta).map((category) => [category, []]));
  newsItems.forEach((item) => categoryForArticle(item).forEach((category) => grouped.get(category).push(item)));
  const covered = new Set([...grouped].filter(([, items]) => items.length).map(([category]) => category));
  articles.forEach((article) => categoryForArticle(article).filter((category) => !covered.has(category)).forEach((category) => grouped.get(category).push(article)));
  categoryList.replaceChildren();
  if (notice) {
    const note = document.createElement('p');
    note.className = 'muted category-source-note';
    note.textContent = notice;
    categoryList.append(note);
  }
  const visibleCategories = [...grouped.entries()].filter(([, items]) => items.length);
  if (!visibleCategories.length) {
    categoryList.innerHTML = '<p class="muted">새로운 카테고리 글이 없습니다.</p>';
    return;
  }
  visibleCategories.forEach(([category, rawItems]) => {
    const items = [...rawItems].sort((a, b) => String(b.publishedAt || b.date || '').localeCompare(String(a.publishedAt || a.date || '')));
    const meta = categoryMeta[category];
    const section = document.createElement('section');
    section.className = 'category-news';
    const heading = document.createElement('div');
    heading.className = 'category-news-heading';
    heading.innerHTML = `<div class="category-heading-label"><span class="category-icon ${meta.tone}"></span><div><h3>${category}</h3><p>${meta.description}</p></div></div><span class="category-count">전체 ${items.length}개 · 최신 ${Math.min(items.length, 4)}개 표시</span>`;
    heading.querySelector('.category-icon').textContent = meta.icon;
    const grid = document.createElement('div');
    grid.className = 'category-news-grid';
    items.slice(0, 4).forEach((article) => {
      const card = document.createElement('article');
      card.className = 'category-news-card';
      const metaLine = document.createElement('p');
      metaLine.className = 'category-news-meta';
      metaLine.textContent = `${formatDate(article.date)} · ${article.feed ? '공식 RSS' : '확인하고 게시한 글'}`;
      const title = document.createElement('h4');
      title.textContent = article.title || '제목 없음';
      card.append(metaLine, title);
      if (article.summary) {
        const summary = document.createElement('p');
        summary.className = 'category-news-summary';
        summary.textContent = article.summary;
        card.append(summary);
      }
      if (typeof article.sourceUrl === 'string' && /^https?:\/\//.test(article.sourceUrl)) {
        const source = document.createElement('a');
        source.className = 'source-link';
        source.href = article.sourceUrl;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.textContent = `${article.sourceName || '원문'} 사이트로 이동 ↗`;
        source.setAttribute('aria-label', `${article.sourceName || '원문'} 사이트로 이동 (새 탭)`);
        card.append(source);
      }
      grid.append(card);
    });
    section.append(heading, grid);
    categoryList.append(section);
  });
};

const renderSummary = (articles) => {
  if (!summaryGrid || !articles.length) return;
  const latestArticleDate = articles[0]?.date;
  const latestArticles = articles.filter((article) => article.date === latestArticleDate).slice(0, 3);
  if (!latestArticles.length) return;
  const heading = summaryGrid.querySelector('#summary-title');
  if (heading) heading.textContent = `오늘의 핵심 · ${formatDate(latestArticleDate)}`;
  summaryGrid.querySelectorAll('.signal-card').forEach((card) => card.remove());
  const accents = ['accent-blue', 'accent-orange', 'accent-green'];
  latestArticles.forEach((article, index) => {
    const card = document.createElement('article');
    card.className = `signal-card ${accents[index]}`;
    const number = document.createElement('span');
    number.className = 'number';
    number.textContent = String(index + 1).padStart(2, '0');
    const category = document.createElement('p');
    category.className = 'summary-category';
    category.textContent = article.category || 'AI 개발';
    const title = document.createElement('h3');
    title.textContent = article.title || '제목 없음';
    const summary = document.createElement('p');
    summary.textContent = article.summary || '새로운 개발 소식을 확인해 보세요.';
    const detail = document.createElement('div');
    detail.className = 'insight-detail';
    const detailTitle = document.createElement('strong');
    const developerArticle = /AI|개발|프론트엔드|React|Android|Expo|iOS/i.test(article.category || '');
    detailTitle.textContent = developerArticle ? '개발자에게 중요한 이유' : '핵심 의미';
    const detailText = document.createElement('p');
    detailText.textContent = developerArticle
      ? `${article.category || '이 분야'}의 최신 변화이므로, 현재 프로젝트의 의존성·배포·검증 흐름과 연결해 확인할 가치가 있습니다.`
      : '기사에서 확인된 사실과 현재 상황을 중심으로 읽어보면 됩니다.';
    detail.append(detailTitle, detailText);
    card.append(number, category, title, summary, detail);
    if (typeof article.sourceUrl === 'string' && /^https:\/\//.test(article.sourceUrl)) {
      const source = document.createElement('a');
      source.className = 'source-link';
      source.href = article.sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = `${article.sourceName || '원문'} 사이트로 이동 ↗`;
      source.setAttribute('aria-label', `${source.textContent} (새 탭)`);
      card.append(source);
    }
    summaryGrid.append(card);
  });
};

const loadJson = (url, fallback = []) => fetch(url)
  .then((response) => response.ok ? response.json() : Promise.reject(new Error(`${url} unavailable`)))
  .catch(() => fallback);

Promise.all([
  loadJson('content/index.json', null),
  loadJson('content/news.json', null)
])
  .then(([articles, news]) => {
    if (!Array.isArray(articles)) throw new Error('invalid feed');
    if (latestDate && articles[0]?.date) latestDate.textContent = formatDate(articles[0].date);
    renderSummary(articles);
    const newsItems = Array.isArray(news?.items) ? news.items : [];
    const checkedAt = new Date(news?.fetchedAt || '');
    renderCategoryNews(newsItems, articles, newsItems.length && !Number.isNaN(checkedAt.getTime())
      ? `개발 소식은 공식 RSS의 제목과 원문 링크입니다. 마지막 확인: ${checkedAt.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' })}`
      : '공식 RSS 소식을 불러오지 못해 확인하고 게시한 글만 표시합니다.');
    if (learning) {
      const title = learning.querySelector('#learning-title');
      const intro = learning.querySelector('.learning-intro');
      const firstLesson = learning.querySelector('.lesson-card');
      if (title) title.textContent = '날짜별 학습 노트';
      if (intro) intro.textContent = '소식을 읽고 끝내지 않도록, 날짜별로 개념을 이해하고 작은 기능으로 연습하는 순서까지 정리했습니다.';
      if (firstLesson && !learning.querySelector('.learning-day-heading')) {
        const heading = document.createElement('div');
        heading.className = 'learning-day-heading';
        const headingDate = document.createElement('p');
        headingDate.className = 'eyebrow';
        headingDate.textContent = formatDate(articles[0]?.date) || '최신 날짜';
        const headingTitle = document.createElement('h3');
        headingTitle.textContent = `학습 노트 ${learning.querySelectorAll('.lesson-card').length}개`;
        heading.append(headingDate, headingTitle);
        firstLesson.before(heading);
      }
    }
    const grouped = new Map();
    for (const article of articles) {
      const date = dateFromKey(article.date) ? article.date : '날짜 미상';
      if (!grouped.has(date)) grouped.set(date, []);
      grouped.get(date).push(article);
    }
    const firstArticleDate = articles.find((article) => dateFromKey(article.date))?.date;
    let selectedDate = firstArticleDate || todayKey;
    let calendarCursor = dateFromKey(selectedDate) || new Date();
    calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1);

    const renderFeed = () => {
      newsFeed.replaceChildren();
      const dayArticles = grouped.get(selectedDate) || [];
      if (!dayArticles.length) {
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = selectedDate === todayKey ? '오늘 새 글은 없습니다. 달력에서 글이 있는 날짜를 선택해 보세요.' : '선택한 날짜에는 게시된 글이 없습니다.';
        newsFeed.append(empty);
      } else {
        const day = document.createElement('section');
        day.className = 'news-day';
        const heading = document.createElement('h3');
        heading.className = 'news-day-title';
        heading.textContent = `${formatDate(selectedDate) || selectedDate} · ${dayArticles.length}개 글`;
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
          card.append(meta, title);
          if (typeof article.sourceUrl === 'string' && /^https:\/\//.test(article.sourceUrl)) {
            const source = document.createElement('a');
            source.className = 'source-link';
            source.href = article.sourceUrl;
            source.target = '_blank';
            source.rel = 'noopener noreferrer';
            source.textContent = `${article.sourceName || '원문'} 사이트로 이동 ↗`;
            source.setAttribute('aria-label', `${source.textContent} (새 탭)`);
            card.append(source);
          }
          grid.append(card);
        }
        day.append(heading, grid);
        newsFeed.append(day);
      }
      calendarStatus.textContent = `${formatDate(selectedDate) || selectedDate} 선택됨${dayArticles.length ? ` · ${dayArticles.length}개 글` : ' · 글 없음'}`;
    };

    const renderCalendar = () => {
      calendarMonth.textContent = `${calendarCursor.getFullYear()}년 ${calendarCursor.getMonth() + 1}월`;
      const previousMonth = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() - 1, 1);
      const nextMonth = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1);
      previousMonthButton.setAttribute('aria-label', `${previousMonth.getFullYear()}년 ${previousMonth.getMonth() + 1}월로 이동`);
      nextMonthButton.setAttribute('aria-label', `${nextMonth.getFullYear()}년 ${nextMonth.getMonth() + 1}월로 이동`);
      calendarGrid.replaceChildren();
      ['일', '월', '화', '수', '목', '금', '토'].forEach((label) => {
        const weekday = document.createElement('span');
        weekday.className = 'calendar-weekday';
        weekday.textContent = label;
        calendarGrid.append(weekday);
      });
      const firstDay = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1).getDay();
      const lastDate = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 0).getDate();
      for (let index = 0; index < firstDay; index += 1) calendarGrid.append(document.createElement('span'));
      for (let day = 1; day <= lastDate; day += 1) {
        const current = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), day);
        const key = dateKey(current);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'calendar-date';
        button.textContent = String(day);
        button.setAttribute('aria-label', `${formatDate(key)}${key === todayKey ? ' 오늘' : ''}${grouped.has(key) ? ` 글 ${grouped.get(key).length}개` : ''}`);
        if (key === todayKey) button.classList.add('is-today');
        if (grouped.has(key)) button.classList.add('has-content');
        if (key === selectedDate) {
          button.classList.add('is-selected');
          button.setAttribute('aria-pressed', 'true');
        } else button.setAttribute('aria-pressed', 'false');
        button.addEventListener('keydown', (event) => {
          const movement = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
          if (!movement) return;
          const buttons = [...calendarGrid.querySelectorAll('.calendar-date')];
          const target = buttons[buttons.indexOf(button) + movement];
          if (target) {
            event.preventDefault();
            target.focus();
          }
        });
        button.addEventListener('click', () => {
          selectedDate = key;
          renderCalendar();
          renderFeed();
          calendarGrid.querySelector(`[data-date="${key}"]`)?.focus();
        });
        button.dataset.date = key;
        calendarGrid.append(button);
      }
    };
    calendar.querySelectorAll('[data-calendar-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const offset = button.dataset.calendarAction === 'previous' ? -1 : 1;
        calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + offset, 1);
        const isCurrentMonth = calendarCursor.getFullYear() === new Date().getFullYear() && calendarCursor.getMonth() === new Date().getMonth();
        selectedDate = isCurrentMonth ? todayKey : dateKey(calendarCursor);
        renderCalendar();
        renderFeed();
      });
    });
    renderCalendar();
    renderFeed();
  })
  .catch(() => {
    newsFeed.innerHTML = '<p class="muted">학습 글을 잠시 불러오지 못했습니다.</p>';
    if (categoryList) categoryList.innerHTML = '<p class="muted" role="status">뉴스 카테고리를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.</p>';
    calendar.remove();
  });
