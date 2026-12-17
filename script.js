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
const summaryGrid = document.querySelector('.summary-grid');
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
    detailTitle.textContent = '개발자에게 중요한 이유';
    const detailText = document.createElement('p');
    detailText.textContent = `${article.category || '이 분야'}의 최신 변화이므로, 현재 프로젝트의 의존성·배포·검증 흐름과 연결해 확인할 가치가 있습니다.`;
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

fetch('content/index.json')
  .then((response) => response.ok ? response.json() : Promise.reject(new Error('feed unavailable')))
  .then((articles) => {
    if (!Array.isArray(articles)) throw new Error('invalid feed');
    if (latestDate && articles[0]?.date) latestDate.textContent = formatDate(articles[0].date);
    renderSummary(articles);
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
    calendar.remove();
  });
