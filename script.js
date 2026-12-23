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
feed.innerHTML = '<div class="section-heading"><h2 id="latest-title">지난 글 모아보기</h2><p class="learning-intro">어제까지의 소식을 날짜별로 볼 수 있습니다. 오늘 소식은 위의 「분야별 업데이트」에 있습니다.</p></div><div class="archive-layout"><div id="news-feed" class="news-feed"><p class="muted">게시된 글을 불러오는 중입니다.</p></div></div>';
document.querySelector('main').append(feed);

const newsFeed = feed.querySelector('#news-feed');
const latestDate = document.querySelector('#latest-date');
const summaryGrid = document.querySelector('.summary-grid');
const categoryList = document.querySelector('#category-list');
const categoryFilter = document.querySelector('#category-filter');
const formatDate = (value) => {
  const [year, month, day] = String(value || '').split('-');
  return year && month && day ? `${year}. ${month}. ${day}` : '';
};
const calendar = document.createElement('div');
calendar.className = 'archive-calendar';
calendar.setAttribute('aria-labelledby', 'calendar-title');
calendar.innerHTML = '<h3 id="calendar-title" class="visually-hidden">날짜로 찾아보기</h3><div class="calendar-nav"><button type="button" class="calendar-button" data-calendar-action="previous">‹</button><strong class="calendar-month" aria-live="polite"></strong><button type="button" class="calendar-button" data-calendar-action="next">›</button></div><div class="calendar-grid"></div><p class="calendar-help">소식이 있는 날</p><p class="calendar-status visually-hidden" aria-live="polite"></p>';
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
  '대한민국 주요 이슈': { description: '국내 정책·사회·사법·생활 이슈' },
  '경제·산업': { description: '금리·물가·산업·경제 흐름' },
  '국내주식': { description: '코스피·코스닥과 국내 업종' },
  '해외주식': { description: '해외 지수와 주요 기업' },
  'AI 소식': { description: 'AI 모델·서비스·산업 변화' },
  '프론트엔드': { description: '웹 인터페이스와 React 생태계' },
  'React Native·Expo': { description: '크로스플랫폼 앱 개발' },
  'Android·iOS': { description: '모바일 플랫폼과 앱 생태계' }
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

// 소식마다 바뀌지 않는 주소를 만든다. 「오늘의 핵심」에서 누른 소식으로 바로 이동할 때 쓴다.
const entryId = (entry) => {
  let hash = 5381;
  for (const letter of `${entry.sourceUrl || ''}|${entry.title || ''}`) hash = (hash * 33 + letter.codePointAt(0)) >>> 0;
  return `news-${hash.toString(36)}`;
};

// 새 글·읽음 표시. 「더 보기」나 원문 링크를 누르면 읽은 글이 되고, 기록은 이 브라우저에만 남는다.
// 처음 방문했을 때 이미 있던 지난 글(before)은 새 글도 읽은 글도 아니므로 아무 표시도 하지 않는다.
const readStorageKey = 'ai-news-read-v1';
let readState = null;
let canSaveReadState = true;
const readKey = (entry) => entryId(entry.sourceUrl ? { sourceUrl: entry.sourceUrl } : entry);
const loadReadState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(readStorageKey));
    if (Array.isArray(saved?.before) && Array.isArray(saved?.read)) return { before: new Set(saved.before), read: new Set(saved.read) };
  } catch { /* 저장을 막은 브라우저에서는 화면을 닫을 때까지만 기억한다. */ }
  return null;
};
const saveReadState = () => {
  if (!canSaveReadState) return;
  try {
    localStorage.setItem(readStorageKey, JSON.stringify({ before: [...readState.before], read: [...readState.read] }));
  } catch { /* 저장하지 못해도 글은 그대로 볼 수 있다. */ }
};
const startReadState = (entries, latest, complete) => {
  readState = loadReadState();
  if (readState) return;
  // 소식을 일부만 불러온 첫 방문을 저장하면 다음에 예전 글이 새 글로 보인다. 그때는 저장하지 않는다.
  canSaveReadState = complete;
  readState = { before: new Set(entries.filter((entry) => String(entry.date) < latest).map(readKey)), read: new Set() };
  saveReadState();
};
const refreshReadMarks = (root = document) => {
  root.querySelectorAll('[data-read-key]').forEach((element) => {
    const key = element.dataset.readKey;
    const read = readState.read.has(key);
    const fresh = !read && !readState.before.has(key);
    element.classList.toggle('is-read', read);
    element.classList.toggle('is-new', fresh);
    const mark = element.querySelector('.read-mark');
    mark.textContent = read ? '읽음' : fresh ? '새 글' : '';
    mark.hidden = !read && !fresh;
  });
  root.querySelectorAll('.category-new-count').forEach((element) => {
    const count = element.closest('.category-news').querySelectorAll('.category-news-card.is-new').length;
    element.textContent = `새 글 ${count}개`;
    element.hidden = !count;
  });
};
const markRead = (entry) => {
  const key = readKey(entry);
  if (readState.read.has(key)) return;
  // 다른 탭에서 읽은 기록을 지우지 않도록 저장된 내용에 더한다.
  readState = loadReadState() || readState;
  readState.read.add(key);
  saveReadState();
  refreshReadMarks();
};
const createReadMark = () => {
  const mark = document.createElement('span');
  mark.className = 'read-mark';
  return mark;
};
window.addEventListener('storage', (event) => {
  if (event.key !== readStorageKey || !readState) return;
  readState = loadReadState() || readState;
  refreshReadMarks();
});

// 여러 분야를 묶은 글은 「분야 + 제목」 목록으로 보여 주고, 누르면 아래의 그 소식으로 이동한다.
const createHeadlines = (highlights) => {
  const list = document.createElement('ul');
  list.className = 'headline-list';
  highlights.forEach((highlight) => {
    const item = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = `#${entryId(highlight)}`;
    const category = document.createElement('span');
    category.textContent = highlight.category;
    const title = document.createElement('strong');
    title.textContent = highlight.title;
    anchor.dataset.readKey = readKey(highlight);
    anchor.append(category, title, createReadMark());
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
  meta.append(createReadMark(), formatDate(entry.date));
  card.dataset.readKey = readKey(entry);
  const title = document.createElement('h4');
  title.textContent = entry.title || '제목 없음';
  // 접힌 카드는 제목과 첫 문단을 합쳐 같은 줄 수만 보여 준다. 그래서 카드 높이가 모두 같다.
  const teaser = document.createElement('div');
  teaser.className = 'category-news-teaser';
  teaser.append(title);
  card.append(meta, teaser);
  const [first, ...rest] = String(entry.summary || '').split('\n\n').filter(Boolean).map((text) => {
    const summary = document.createElement('p');
    summary.className = 'category-news-summary';
    summary.textContent = text;
    return summary;
  });
  if (first) teaser.append(first);
  const actions = document.createElement('div');
  actions.className = 'category-news-actions';
  if (first) {
    const more = document.createElement('div');
    more.className = 'category-news-more';
    more.hidden = true;
    more.append(...rest);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'more-button';
    const setOpen = (open) => {
      card.classList.toggle('is-open', open);
      more.hidden = !open || !rest.length;
      toggle.textContent = open ? '접기' : '더 보기';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', `${entry.title || '소식'} ${open ? '접기' : '더 보기'}`);
    };
    setOpen(false);
    toggle.addEventListener('click', () => {
      setOpen(!card.classList.contains('is-open'));
      markRead(entry);
    });
    card.append(more);
    actions.append(toggle);
  }
  const links = createSourceLink(entry);
  links.forEach((link) => link.addEventListener('click', () => markRead(entry)));
  actions.append(...links);
  card.append(actions);
  return card;
};

// 분야 제목 + 카드 묶음 공통 틀. limit 을 주면 최신 소식만 보이고, 나머지는 「모두 보기」로 그 자리에 펼친다.
const createCategorySection = (category, entries, limit = entries.length, linkable = false) => {
  const meta = categoryMeta[category];
  const sorted = [...entries].sort(newestFirst);
  const section = document.createElement('section');
  section.className = 'category-news';
  const heading = document.createElement('div');
  heading.className = 'category-news-heading';
  heading.innerHTML = `<h3>${category} <span class="category-count">${entries.length}개</span> <span class="category-new-count" hidden></span></h3><p>${meta.description}</p>`;
  const grid = document.createElement('div');
  grid.className = 'category-news-grid';
  const cards = sorted.map((entry) => {
    const card = createNewsCard(entry);
    // 지난 글에도 같은 카드가 나오므로 id 는 분야별 업데이트에만 붙인다.
    if (linkable) card.id = entryId(entry);
    return card;
  });
  grid.append(...cards);
  section.append(heading, grid);
  const extra = cards.slice(limit);
  if (extra.length) {
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'show-all-button';
    const setOpen = (open) => {
      extra.forEach((card) => { card.hidden = !open; });
      toggle.textContent = open ? `${category} 접기` : `${category} ${extra.length}개 더 보기`;
      toggle.setAttribute('aria-expanded', String(open));
    };
    setOpen(false);
    toggle.addEventListener('click', () => {
      const open = extra[0].hidden;
      setOpen(open);
      // 접으면 화면이 아래 분야로 밀리므로 버튼이 보이는 자리를 지킨다.
      if (!open) toggle.scrollIntoView({ block: 'center', behavior: 'instant' });
    });
    section.append(toggle);
  }
  refreshReadMarks(section);
  return section;
};

// 전체 보기에서는 분야마다 최신 2개만, 분야를 고르면 그 분야의 소식을 모두 보여 준다.
const overviewLimit = 2;
let selectCategory = () => {};
let entryIds = new Set();

const renderCategoryNews = (newsItems, articles, notice = '') => {
  if (!categoryList) return;
  const grouped = new Map(Object.keys(categoryMeta).map((category) => [category, []]));
  newsItems.forEach((item) => categoryForArticle(item).forEach((category) => grouped.get(category).push(item)));
  const covered = new Set([...grouped].filter(([, items]) => items.length).map(([category]) => category));
  // 「오늘의 핵심」에 나오는 소식은 RSS 소식이 있는 분야에도 넣는다. 빠지면 눌러도 갈 곳이 없다.
  articles.forEach((article) => toEntries(article).forEach((entry) => categoryForArticle(entry)
    .filter((category) => article.highlights?.length || !covered.has(category))
    .filter((category) => !grouped.get(category).some((item) => item.sourceUrl === entry.sourceUrl && item.title === entry.title))
    .forEach((category) => grouped.get(category).push(entry))));
  const visibleCategories = [...grouped].filter(([, items]) => items.length);
  if (!visibleCategories.length) {
    categoryList.innerHTML = '<p class="muted">새로운 카테고리 글이 없습니다.</p>';
    return;
  }
  entryIds = new Set(visibleCategories.flatMap(([, items]) => items.map(entryId)));

  const buttons = new Map(['', ...visibleCategories.map(([category]) => category)].map((category) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.textContent = category || '전체';
    if (category) {
      const count = document.createElement('span');
      count.textContent = `${grouped.get(category).length}개`;
      button.append(' ', count);
    }
    button.addEventListener('click', () => selectCategory(category));
    return [category, button];
  }));

  selectCategory = (selected) => {
    buttons.forEach((button, category) => button.setAttribute('aria-pressed', String(category === selected)));
    categoryList.replaceChildren();
    if (notice) {
      const note = document.createElement('p');
      note.className = 'muted category-source-note';
      note.textContent = notice;
      categoryList.append(note);
    }
    visibleCategories.filter(([category]) => !selected || category === selected).forEach(([category, items]) => {
      categoryList.append(createCategorySection(category, items, selected ? items.length : overviewLimit, true));
    });
  };
  if (categoryFilter) {
    categoryFilter.replaceChildren(...buttons.values());
    categoryFilter.hidden = false;
  }
  selectCategory('');
};

// 주소 끝의 소식(#news-…)을 찾아 내용을 펼친 뒤 그 카드로 이동한다.
const openFromHash = () => {
  const id = decodeURIComponent(location.hash.slice(1));
  if (!id) return;
  // 다른 분야만 보고 있어 그 소식이 화면에 없으면 전체 보기로 돌아간다.
  if (entryIds.has(id) && !document.getElementById(id)) selectCategory('');
  const target = document.getElementById(id);
  if (!target) return;
  if (entryIds.has(id)) {
    if (target.hidden) target.closest('.category-news').querySelector('.show-all-button').click();
    const toggle = target.querySelector('.more-button[aria-expanded="false"]');
    if (toggle) toggle.click();
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
  target.scrollIntoView();
};
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#news-')) openFromHash(); });
document.addEventListener('click', (event) => {
  const anchor = event.target.closest?.('.headline-list a');
  if (anchor && anchor.hash === location.hash) {
    event.preventDefault();
    openFromHash();
  }
});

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
    // 한국어 요약이 있는 소식만 보여 준다.
    const newsItems = Array.isArray(news?.items) ? news.items.filter((item) => item.korean) : [];
    startReadState([...articles.flatMap(toEntries), ...newsItems], articles[0]?.date || todayKey, Array.isArray(news?.items));
    if (latestDate && articles[0]?.date) latestDate.textContent = formatDate(articles[0].date);
    renderSummary(articles);
    refreshReadMarks(summaryGrid || document);
    const checkedAt = new Date(news?.fetchedAt || '');
    renderCategoryNews(newsItems, articles, newsItems.length && !Number.isNaN(checkedAt.getTime())
      ? `새 소식 마지막 확인: ${checkedAt.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' })}`
      : '공식 RSS 소식을 불러오지 못해 확인하고 게시한 글만 표시합니다.');
    const grouped = groupByDate(articles, newsItems);
    // 오늘 소식은 위에 이미 있으므로 지난 글에는 어제까지만 넣는다.
    [...grouped.keys()].filter((date) => date >= todayKey).forEach((date) => grouped.delete(date));
    const contentDates = [...grouped.keys()].sort();
    let selectedDate = contentDates.at(-1) || todayKey;
    let calendarCursor = dateFromKey(selectedDate) || new Date();
    calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth(), 1);

    const renderFeed = () => {
      newsFeed.replaceChildren();
      const dayEntries = grouped.get(selectedDate) || [];
      const dayLabel = formatDate(selectedDate) || selectedDate;
      if (!dayEntries.length) {
        const empty = document.createElement('p');
        empty.className = 'muted';
        empty.textContent = '아직 지난 글이 없습니다.';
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
      calendarStatus.textContent = `${dayLabel} 선택됨 · 소식 ${dayEntries.length}개`;
    };

    // 보고 있는 달의 앞뒤에서 소식이 있는 가장 가까운 달을 찾고, 그 달의 최신 날짜를 돌려준다.
    const nearestDate = (direction) => {
      const month = dateKey(calendarCursor).slice(0, 7);
      const months = contentDates.map((date) => date.slice(0, 7)).filter((value) => (direction < 0 ? value < month : value > month));
      const target = direction < 0 ? months.at(-1) : months[0];
      return target ? contentDates.filter((date) => date.startsWith(target)).at(-1) : '';
    };

    const renderCalendar = () => {
      calendarMonth.textContent = `${calendarCursor.getFullYear()}년 ${calendarCursor.getMonth() + 1}월`;
      [[previousMonthButton, nearestDate(-1), '이전'], [nextMonthButton, nearestDate(1), '다음']].forEach(([button, target, label]) => {
        button.disabled = !target;
        button.setAttribute('aria-label', target ? `${Number(target.slice(0, 4))}년 ${Number(target.slice(5, 7))}월로 이동` : `${label} 달에는 소식이 없음`);
      });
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
        else button.disabled = true;
        if (key === selectedDate) {
          button.classList.add('is-selected');
          button.setAttribute('aria-pressed', 'true');
        } else button.setAttribute('aria-pressed', 'false');
        button.addEventListener('keydown', (event) => {
          const movement = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
          if (!movement) return;
          const buttons = [...calendarGrid.querySelectorAll('.calendar-date')];
          let index = buttons.indexOf(button) + movement;
          while (buttons[index]?.disabled) index += movement;
          const target = buttons[index];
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
        const target = nearestDate(button.dataset.calendarAction === 'previous' ? -1 : 1);
        if (!target) return;
        selectedDate = target;
        calendarCursor = dateFromKey(target);
        calendarCursor.setDate(1);
        renderCalendar();
        renderFeed();
      });
    });
    renderCalendar();
    renderFeed();
    openFromHash();
  })
  .catch(() => {
    newsFeed.innerHTML = '<p class="muted">글을 잠시 불러오지 못했습니다.</p>';
    if (categoryList) categoryList.innerHTML = '<p class="muted" role="status">뉴스 카테고리를 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.</p>';
    calendar.remove();
  });
