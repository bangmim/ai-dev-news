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
feed.innerHTML = '<div class="section-heading"><p class="eyebrow">PUBLISHED ARCHIVE</p><h2 id="latest-title">지난 글 모아보기</h2><p class="learning-intro">달력에서 날짜를 골라 그날의 소식을 분야별로 볼 수 있습니다.</p></div><div id="news-feed" class="news-feed"><p class="muted">게시된 학습 글을 불러오는 중입니다.</p></div>';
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

const createSourceLink = (article) => {
  if (!/^https?:\/\//.test(article.sourceUrl || '')) return [];
  const source = document.createElement('a');
  source.className = 'source-link';
  source.href = article.sourceUrl;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  const label = `${article.sourceName || '원문'} 사이트로 이동`;
  source.textContent = `${label} ↗`;
  source.setAttribute('aria-label', `${label} (새 탭)`);
  return [source];
};

const categoryId = (category) => `category-${Object.keys(categoryMeta).indexOf(category) + 1}`;

// 여러 분야를 묶은 글은 「분야 + 제목」 목록으로 보여 주고, 누르면 아래 분야로 이동한다.
const createHeadlines = (highlights) => {
  const list = document.createElement('ul');
  list.className = 'headline-list';
  highlights.forEach((highlight) => {
    const item = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = `#${categoryId(highlight.category)}`;
    const category = document.createElement('span');
    category.textContent = highlight.category;
    const title = document.createElement('strong');
    title.textContent = highlight.title;
    anchor.append(category, title);
    item.append(anchor);
    list.append(item);
  });
  return list;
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
// 글 하나를 화면에 보일 소식 단위로 나눈다. 여러 분야를 묶은 글은 분야별 소식이 된다.
const toEntries = (article) => article.highlights?.length
  ? article.highlights.map((highlight) => ({ ...highlight, date: article.date }))
  : [article];

const newestFirst = (a, b) => String(b.publishedAt || b.date || '').localeCompare(String(a.publishedAt || a.date || ''));

// 소식 카드 공통 틀. 분야별 업데이트와 지난 글이 함께 쓴다.
const createNewsCard = (entry) => {
  const card = document.createElement('article');
  card.className = 'category-news-card';
  const meta = document.createElement('p');
  meta.className = 'category-news-meta';
  meta.textContent = `${formatDate(entry.date)} · ${entry.feed ? '공식 발표 요약' : '확인하고 게시한 글'}`;
  const title = document.createElement('h4');
  title.textContent = entry.title || '제목 없음';
  card.append(meta, title);
  String(entry.summary || '').split('\n\n').filter(Boolean).forEach((text) => {
    const summary = document.createElement('p');
    summary.className = 'category-news-summary';
    summary.textContent = text;
    card.append(summary);
  });
  card.append(...createSourceLink(entry));
  return card;
};

// 분야 제목 + 카드 묶음 공통 틀. limit 을 주면 최신 소식만 그만큼 보여 준다.
const createCategorySection = (category, entries, limit = entries.length) => {
  const meta = categoryMeta[category];
  const visible = [...entries].sort(newestFirst).slice(0, limit);
  const section = document.createElement('section');
  section.className = 'category-news';
  const heading = document.createElement('div');
  heading.className = 'category-news-heading';
  heading.innerHTML = `<div class="category-heading-label"><span class="category-icon ${meta.tone}"></span><div><h3>${category}</h3><p>${meta.description}</p></div></div><span class="category-count">${visible.length < entries.length ? `전체 ${entries.length}개 · 최신 ${visible.length}개 표시` : `${entries.length}개`}</span>`;
  heading.querySelector('.category-icon').textContent = meta.icon;
  const grid = document.createElement('div');
  grid.className = 'category-news-grid';
  grid.append(...visible.map(createNewsCard));
  section.append(heading, grid);
  return section;
};

const renderCategoryNews = (newsItems, articles, notice = '') => {
  if (!categoryList) return;
  const grouped = new Map(Object.keys(categoryMeta).map((category) => [category, []]));
  newsItems.forEach((item) => categoryForArticle(item).forEach((category) => grouped.get(category).push(item)));
  const covered = new Set([...grouped].filter(([, items]) => items.length).map(([category]) => category));
  articles.flatMap(toEntries).forEach((entry) => categoryForArticle(entry).filter((category) => !covered.has(category)).forEach((category) => grouped.get(category).push(entry)));
  categoryList.replaceChildren();
  if (notice) {
    const note = document.createElement('p');
    note.className = 'muted category-source-note';
    note.textContent = notice;
    categoryList.append(note);
  }
  const visibleCategories = [...grouped].filter(([, items]) => items.length);
  if (!visibleCategories.length) {
    categoryList.innerHTML = '<p class="muted">새로운 카테고리 글이 없습니다.</p>';
    return;
  }
  visibleCategories.forEach(([category, items]) => {
    const section = createCategorySection(category, items, 4);
    section.id = categoryId(category);
    categoryList.append(section);
  });
};

// 지난 글: 날짜 → 그날의 소식. 같은 원문은 직접 쓴 글을 우선하고 한 번만 보여 준다.
const groupByDate = (articles, newsItems) => {
  const entries = articles.flatMap(toEntries);
  const known = new Set(entries.map((entry) => entry.sourceUrl));
  const grouped = new Map();
  [...entries, ...newsItems.filter((item) => !known.has(item.sourceUrl))].forEach((entry) => {
    if (!dateFromKey(entry.date)) return;
    if (!grouped.has(entry.date)) grouped.set(entry.date, []);
    grouped.get(entry.date).push(entry);
  });
  return grouped;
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
    if (article.highlights?.length) {
      const card = document.createElement('article');
      card.className = 'signal-card headline-card';
      card.append(createHeadlines(article.highlights));
      summaryGrid.append(card);
      return;
    }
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
    summary.textContent = article.summary?.split('\n\n')[0] || '새로운 개발 소식을 확인해 보세요.';
    card.append(number, category, title, summary);
    // 개발자 관점 설명은 AI 소식에만 붙인다.
    if ([article.category, ...(article.categories || [])].some((value) => /AI/.test(value || ''))) {
      const detail = document.createElement('div');
      detail.className = 'insight-detail';
      const detailTitle = document.createElement('strong');
      detailTitle.textContent = '개발자에게 중요한 이유';
      const detailText = document.createElement('p');
      detailText.textContent = `${article.category || '이 분야'}의 최신 변화이므로, 현재 프로젝트의 의존성·배포·검증 흐름과 연결해 확인할 가치가 있습니다.`;
      detail.append(detailTitle, detailText);
      card.append(detail);
    }
    card.append(...createSourceLink(article));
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
    // 한국어 요약이 있는 소식만 보여 준다.
    const newsItems = Array.isArray(news?.items) ? news.items.filter((item) => item.korean) : [];
    const checkedAt = new Date(news?.fetchedAt || '');
    renderCategoryNews(newsItems, articles, newsItems.length && !Number.isNaN(checkedAt.getTime())
      ? `개발 소식은 공식 발표를 한국어로 요약했습니다. 새 소식 마지막 확인: ${checkedAt.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' })}`
      : '공식 RSS 소식을 불러오지 못해 확인하고 게시한 글만 표시합니다.');
    if (learning) {
      const title = learning.querySelector('#learning-title');
      const intro = learning.querySelector('.learning-intro');
      const firstLesson = learning.querySelector('.lesson-card');
      if (title) title.textContent = '개발 학습 노트';
      if (intro) intro.textContent = '소식을 읽고 끝내지 않도록, 개념을 이해하고 작은 기능으로 연습하는 순서까지 정리했습니다.';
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
    const grouped = groupByDate(articles, newsItems);
    let selectedDate = [...grouped.keys()].sort().at(-1) || todayKey;
    let calendarCursor = dateFromKey(selectedDate) || new Date();
    calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1);

    const renderFeed = () => {
      newsFeed.replaceChildren();
      const dayEntries = grouped.get(selectedDate) || [];
      const dayLabel = formatDate(selectedDate) || selectedDate;
      if (!dayEntries.length) {
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = selectedDate === todayKey ? '오늘 새 글은 없습니다. 달력에서 글이 있는 날짜를 선택해 보세요.' : '선택한 날짜에는 게시된 글이 없습니다.';
        newsFeed.append(empty);
      } else {
        const heading = document.createElement('h3');
        heading.className = 'news-day-title';
        heading.textContent = `${dayLabel} · 소식 ${dayEntries.length}개`;
        newsFeed.append(heading);
        Object.keys(categoryMeta).forEach((category) => {
          const entries = dayEntries.filter((entry) => (categoryForArticle(entry)[0] || 'AI 소식') === category);
          if (entries.length) newsFeed.append(createCategorySection(category, entries));
        });
      }
      calendarStatus.textContent = `${dayLabel} 선택됨${dayEntries.length ? ` · 소식 ${dayEntries.length}개` : ' · 소식 없음'}`;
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
        button.setAttribute('aria-label', `${formatDate(key)}${key === todayKey ? ' 오늘' : ''}${grouped.has(key) ? ` 소식 ${grouped.get(key).length}개` : ''}`);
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
