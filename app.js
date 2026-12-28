'use strict';

const catalog = window.KOMA_CATALOG;
const main = document.querySelector('#main');
const header = document.querySelector('#site-header');
const footer = document.querySelector('#site-footer');
const query = new URLSearchParams(location.search);
const work = catalog.works.find(item => item.id === query.get('work'));
const episode = work?.episodes.find(item => String(item.number) === query.get('episode'));
const view = query.get('view') || (query.has('episode') ? 'reader' : query.has('work') ? 'series' : 'home');
const storageKey = 'komanote.reading.v1';
const mark = '<span class="brand-icon" aria-hidden="true"><i></i><i></i><i></i></span>';
const arrow = '<span class="arrow" aria-hidden="true">→</span>';
const flag = '<span class="bookmark-icon" aria-hidden="true"></span>';

function escape(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, character => entities[character]);
}

function url(work, episode) {
  const params = new URLSearchParams({work: work.id});
  if (episode) params.set('episode', episode.number);
  return `./index.html?${params}`;
}

function brand() {
  return `<a class="brand" href="./index.html" aria-label="コマノート ホーム">${mark}<span>コマノート</span></a>`;
}

function navigation() {
  const current = section => view === section || (section === 'works' && view === 'series') ? ' aria-current="page"' : '';
  header.innerHTML = `<div class="container header-inner">${brand()}
    <nav class="main-nav" aria-label="メインメニュー">
      <a href="./index.html"${current('home')}>ホーム</a>
      <a href="./index.html?view=works"${current('works')}>作品一覧</a>
    </nav>
    <a class="header-bookmark" href="./index.html?view=bookmarks"${current('bookmarks')}>${flag}しおり</a>
  </div>`;
  footer.innerHTML = `<div class="container footer-inner">${brand()}<div class="footer-links"><a href="./index.html?view=works">作品一覧</a><a href="./index.html?view=bookmarks">しおり</a></div></div>`;
}

function readingRecords() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
}

function recordKey(work, episode) {
  return `${work.id}/${episode.number}`;
}

function image(source, className = '', loading = 'lazy') {
  return `<img class="${className}" src="${escape(source.src)}" width="${source.width}" height="${source.height}" alt="${escape(source.alt)}" loading="${loading}" decoding="async">`;
}

function artwork(source, className = '', loading = 'lazy') {
  return image({...source, alt: ''}, className, loading);
}

function episodeLabel(episode) {
  return `第${episode.number}話`;
}

function status(work) {
  return `<span class="series-status">${escape(work.status || '連載中')}</span><span>${escape(work.genre)}</span>`;
}

function episodeCard(work, episode) {
  return `<article class="episode-card"><a href="${url(work, episode)}">
    <div class="episode-art">${artwork(episode.thumbnail || episode.pages[0])}</div>
    <div class="episode-copy"><div><p class="episode-kicker">${work.oneShot ? '短編・読切' : episodeLabel(episode)}</p><h3>${escape(episode.title)}</h3></div>${arrow}</div>
  </a></article>`;
}

function episodeGrid(entries) {
  return `<div class="episode-grid">${entries.map(({work, episode}) => episodeCard(work, episode)).join('')}</div>`;
}

function workGrid() {
  return `<div class="work-grid">${catalog.works.map(work => `<article class="work-card"><a href="${url(work)}">
    <div class="work-art">${artwork(work.cover || work.episodes[0].pages[0])}</div>
    <div class="work-copy"><p class="work-meta">${status(work)}</p><h3>${escape(work.title)}</h3>
      <p class="work-count">${work.oneShot ? '全1話・完結' : `公開中のエピソード ${work.episodes.length}話`}</p><span class="work-link">作品を見る ${arrow}</span>
    </div>
  </a></article>`).join('')}</div>`;
}

function feature(work, isHome) {
  const [start] = work.episodes;
  const last = work.episodes.at(-1);
  const art = work.hero || work.cover || start.pages[0];
  return `<section class="feature" aria-labelledby="series-title">
    <div class="feature-copy">
      <p class="work-meta">${status(work)}</p>
      <h1 id="series-title">${work.titleLines ? work.titleLines.map(line => `<span>${escape(line)}</span>`).join('') : escape(work.title)}</h1>
      <p class="feature-summary">${escape(work.summary)}</p>
      <div class="feature-actions"><a class="button primary" href="${url(work, start)}">${work.oneShot ? '本編' : episodeLabel(start)}を読む ${arrow}</a>
        ${work.oneShot ? '' : `<a class="feature-link" href="${isHome ? url(work) : '#episodes'}">${isHome ? '作品を見る' : 'エピソード一覧'} <span aria-hidden="true">${isHome ? '↗' : '↓'}</span></a>`}
      </div>
    </div>
    <div class="feature-art">${artwork(art, '', 'eager')}<span class="feature-caption">${work.oneShot ? '全1話・完結' : episodeLabel(last) + 'まで公開中'}</span></div>
  </section>`;
}

function home() {
  const lead = catalog.works[0];
  if (!lead) {
    main.innerHTML = '<section class="container simple-page"><h1>作品一覧</h1><p>エピソードの公開をお待ちください。</p></section>';
    return;
  }
  const recent = catalog.works.flatMap(work => work.episodes.map(episode => ({work, episode})))
    .sort((first, second) => second.episode.posted - first.episode.posted).slice(0, 3);
  main.innerHTML = `<div class="container home">${feature(lead, true)}
    <section class="home-section" aria-labelledby="latest-title">
      <div class="section-head"><h2 id="latest-title">最新エピソード</h2><a class="section-link" href="${url(lead)}#episodes">エピソード一覧 <span aria-hidden="true">→</span></a></div>
      ${episodeGrid(recent)}
    </section>
    <section class="home-section" aria-labelledby="works-title">
      <div class="section-head"><h2 id="works-title">作品一覧</h2><a class="section-link" href="./index.html?view=works">すべての作品 <span aria-hidden="true">→</span></a></div>
      ${workGrid()}
    </section>
  </div>`;
}

function series(work) {
  document.title = `${work.title} | コマノート`;
  main.innerHTML = `<div class="container series-page"><nav class="breadcrumbs" aria-label="パンくず"><a href="./index.html?view=works">作品一覧</a><span aria-hidden="true">/</span><span aria-current="page">${escape(work.title)}</span></nav>
    ${feature(work, false)}
    ${work.oneShot ? '' : `<section class="home-section" id="episodes" aria-labelledby="episodes-title"><div class="section-head">
      <h2 id="episodes-title">エピソード一覧 <small>全${work.episodes.length}話</small></h2>
      <label class="sort"><span class="visually-hidden">表示順</span><select id="episode-order"><option value="ascending">第1話から</option><option value="descending">新しい順</option></select></label>
    </div><div id="episode-list"></div></section>`}</div>`;
  if (work.oneShot) return;
  const order = document.querySelector('#episode-order');
  const list = document.querySelector('#episode-list');
  function showEpisodes() {
    const episodes = order.value === 'descending' ? work.episodes.toReversed() : work.episodes;
    list.innerHTML = episodeGrid(episodes.map(episode => ({work, episode})));
  }
  order.addEventListener('change', showEpisodes);
  showEpisodes();
}

function works() {
  document.title = '作品一覧 | コマノート';
  main.innerHTML = `<section class="container simple-page"><div class="section-head"><h1>作品一覧</h1><p>${catalog.works.length}作品</p></div>${workGrid()}</section>`;
}

function bookmarks() {
  document.title = 'しおり | コマノート';
  const records = readingRecords();
  const saved = catalog.works.flatMap(work => work.episodes.map(episode => ({work, episode, record: records[recordKey(work, episode)]})))
    .filter(({record}) => record?.pinned || record?.position > 0.01 && record.position < 0.99)
    .sort((first, second) => second.record.updated - first.record.updated);
  main.innerHTML = `<section class="container simple-page"><div class="section-head"><h1>しおり</h1></div>
    ${saved.length ? `<ul class="saved-list">${saved.map(({work, episode, record}) => {
      const resume = record.position > 0.01 && record.position < 0.99;
      return `<li><a href="${url(work, episode)}${resume ? '&amp;resume=1' : ''}">
        <div class="saved-art">${artwork(episode.thumbnail || episode.pages[0])}</div>
        <div><p class="episode-kicker">${work.oneShot ? '短編・読切' : escape(work.title)}</p><h2>${work.oneShot ? '' : episodeLabel(episode)} ${escape(episode.title)}</h2></div>
        <span class="saved-action">${resume ? '続きから読む' : '読む'} ${arrow}</span></a></li>`;
    }).join('')}</ul>` : `<div class="empty-state">${flag}<p>しおりに追加した話や、読みかけの話がここに表示されます。</p><a class="button primary" href="./index.html?view=works">作品を探す ${arrow}</a></div>`}
  </section>`;
}

function reader(work, episode) {
  const index = work.episodes.indexOf(episode);
  const previous = work.episodes[index - 1];
  const next = work.episodes[index + 1];
  const label = work.oneShot ? '読切' : episodeLabel(episode);
  const key = recordKey(work, episode);
  let record = readingRecords()[key] || {position: 0, pinned: false};
  document.title = work.oneShot ? `${work.title} | 短編漫画 | コマノート` : `${label} ${episode.title} | ${work.title} | コマノート`;
  document.body.classList.add('reader-mode');
  header.innerHTML = `<div class="reader-bar"><a class="reader-back" href="${url(work)}${work.oneShot ? '' : '#episodes'}"><span aria-hidden="true">‹</span> ${work.oneShot ? '作品紹介' : '話一覧'}</a>
    <span class="reader-bar-title">${label} ${escape(episode.title)}</span>
    <button class="reader-save" type="button" aria-label="しおりに追加" aria-pressed="${Boolean(record.pinned)}">${flag}</button></div>
    <div class="reading-track" aria-hidden="true"><i></i></div>`;
  main.innerHTML = `<article class="reader"><header class="reader-intro${work.oneShot ? ' visually-hidden' : ''}">${work.oneShot ? '' : `<a href="${url(work)}">${escape(work.title)}</a>`}<h1><span>${label}</span> ${escape(episode.title)}</h1></header>
    <div class="reader-pages">${episode.pages.map((page, index) => image(page, 'manga-page', index < 2 ? 'eager' : 'lazy')).join('')}</div>
    <nav class="reader-end" aria-label="次に読むエピソード"><p>${label} おわり</p>
      ${work.oneShot ? `<a class="button primary" href="./index.html?view=works">作品一覧に戻る ${arrow}</a>` : next ? `<a class="button primary next-episode" href="${url(work, next)}"><span>次の話へ<small>${episodeLabel(next)} ${escape(next.title)}</small></span>${arrow}</a>` : `<a class="button primary" href="${url(work)}#episodes">エピソード一覧に戻る ${arrow}</a>`}
      ${previous ? `<a class="previous" href="${url(work, previous)}"><span aria-hidden="true">←</span> ${episodeLabel(previous)} ${escape(previous.title)}</a>` : ''}
    </nav></article>`;
  footer.hidden = true;
  const pages = document.querySelector('.reader-pages');
  const progress = document.querySelector('.reading-track i');
  const button = document.querySelector('.reader-save');
  const pageStart = () => pages.getBoundingClientRect().top + scrollY - header.offsetHeight;
  const distance = () => Math.max(1, pages.offsetHeight - innerHeight + header.offsetHeight);
  let saveTimer;

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({...readingRecords(), [key]: {...record, updated: Date.now()}}));
    } catch {
      // The reader remains usable when the browser disables local storage.
    }
  }

  function drawProgress() {
    const position = Math.max(0, Math.min(1, (scrollY - pageStart()) / distance()));
    progress.style.transform = `scaleX(${position})`;
    return position;
  }

  function labelBookmark() {
    button.setAttribute('aria-pressed', Boolean(record.pinned));
    button.setAttribute('aria-label', record.pinned ? 'しおりから外す' : 'しおりに追加');
  }

  labelBookmark();
  button.addEventListener('click', () => {
    record.pinned = !record.pinned;
    save();
    labelBookmark();
  });
  if (query.get('resume') === '1' && record.position > 0.01 && record.position < 0.99) {
    requestAnimationFrame(() => scrollTo(0, pageStart() + record.position * distance()));
  }
  addEventListener('scroll', () => {
    const position = drawProgress();
    if (!position && !record.position) return;
    record.position = position;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 250);
  }, {passive: true});
  addEventListener('pagehide', () => {
    if (saveTimer) save();
  });
  addEventListener('resize', drawProgress);
  drawProgress();
}

function missing() {
  document.title = 'ページが見つかりません | コマノート';
  main.innerHTML = `<section class="container simple-page"><h1>ページが見つかりません</h1><a class="button primary" href="./index.html?view=works">作品一覧へ ${arrow}</a></section>`;
}

navigation();
switch (view) {
  case 'home': home(); break;
  case 'works': works(); break;
  case 'bookmarks': bookmarks(); break;
  case 'series': work ? series(work) : missing(); break;
  case 'reader': episode ? reader(work, episode) : missing(); break;
  default: missing();
}

if (view !== 'reader' && location.hash === '#episodes') document.querySelector('#episodes')?.scrollIntoView();
