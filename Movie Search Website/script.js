/**
 * ============================================================
 * CineSearch — script.js (v2.0 — Multi-Language Edition)
 *
 * APIs Used:
 * 1. OMDb API  → English movies (Hollywood)
 * 2. TMDb API  → Tamil + Hindi + All languages
 *
 * How to get a FREE TMDb API Key:
 * 1. Go to themoviedb.org/signup → create an account
 * 2. Go to Settings → API → Create → Developer
 * 3. Copy the API Key (v3 auth)
 *
 * How to get a FREE OMDb API Key:
 * 1. Go to omdbapi.com/apikey.aspx → Select Free tier
 * 2. Activate it via your email
 * ============================================================
 */

/* ── API Keys ─────────────────────────────────────────────── */
const OMDB_KEY = '92c307bc';   // omdbapi.com
const TMDB_KEY = '1e504fa12a3ed60f4ff877fc4dbdf761';   // themoviedb.org

/* ── API Base URLs ────────────────────────────────────────── */
const OMDB_BASE = 'https://www.omdbapi.com/';
const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG  = 'https://image.tmdb.org/t/p/w500';

/* ── Language Codes for TMDb ──────────────────────────────── */
const LANG_CODES = {
  tamil: 'ta', hindi: 'hi', english: 'en',
  telugu: 'te', malayalam: 'ml', all: ''
};

/* ── State ────────────────────────────────────────────────── */
const WL_KEY = 'cinesearch_watchlist_v2';
let currentMovie   = null;
let searchResults  = [];
let watchlist      = loadWatchlist();
let activeLanguage = 'all';

/* ── DOM ──────────────────────────────────────────────────── */
const searchInput      = document.getElementById('searchInput');
const searchBtn        = document.getElementById('searchBtn');
const errorMsg         = document.getElementById('errorMsg');
const loader           = document.getElementById('loader');
const cardsGrid        = document.getElementById('cardsGrid');
const resultsHeader    = document.getElementById('resultsHeader');
const resultsTitle     = document.getElementById('resultsTitle');
const resultsCount     = document.getElementById('resultsCount');
const modalOverlay     = document.getElementById('modalOverlay');
const modalClose       = document.getElementById('modalClose');
const modalPoster      = document.getElementById('modalPoster');
const modalTitle       = document.getElementById('modalTitle');
const modalYear        = document.getElementById('modalYear');
const modalTags        = document.getElementById('modalTags');
const modalPlot        = document.getElementById('modalPlot');
const modalMeta        = document.getElementById('modalMeta');
const modalRatingBadge = document.getElementById('modalRatingBadge');
const btnTrailer       = document.getElementById('btnTrailer');
const btnStream        = document.getElementById('btnStream');
const btnWatchlist     = document.getElementById('btnWatchlist');
const watchlistPanel   = document.getElementById('watchlistPanel');
const openWatchlist    = document.getElementById('openWatchlist');
const closeWatchlist   = document.getElementById('closeWatchlist');
const wlBody           = document.getElementById('wlBody');
const wlBackdrop       = document.getElementById('wlBackdrop');
const wlBadge          = document.getElementById('wlBadge');

/* ══════════════════════════════════════════════════════════
   LANGUAGE FILTER BAR
   ══════════════════════════════════════════════════════════ */

function injectLanguageBar() {
  if (document.getElementById('langBar')) return;

  const searchBar = document.querySelector('.search-bar');

  const bar = document.createElement('div');
  bar.id        = 'langBar';
  bar.className = 'lang-bar';
    
  searchBar.insertAdjacentElement('afterend', bar);

  const style = document.createElement('style');
  style.textContent = `
    .lang-bar {
      display: flex; flex-wrap: wrap; justify-content: center;
      gap: 8px; margin: 14px auto 0; max-width: 620px;
      animation: fadeUp 0.5s 0.3s ease both;
    }
    .lang-btn {
      background: rgba(255,255,255,0.06);
      border: 1.5px solid rgba(255,255,255,0.1);
      color: rgba(255,255,255,0.7);
      font-family: 'DM Sans', sans-serif;
      font-size: 0.82rem; padding: 7px 16px;
      border-radius: 30px; cursor: pointer;
      transition: all 0.2s ease; white-space: nowrap;
    }
    .lang-btn:hover {
      background: rgba(229,9,20,0.15);
      border-color: rgba(229,9,20,0.4); color: #fff;
    }
    .lang-btn.active {
      background: #e50914; border-color: #e50914;
      color: #fff; font-weight: 500;
      box-shadow: 0 4px 14px rgba(229,9,20,0.35);
    }
    .badge-tmdb {
      position: absolute; top: 8px; left: 8px;
      background: rgba(1,180,228,0.85); color: #fff;
      font-size: 0.62rem; font-weight: 700;
      padding: 2px 6px; border-radius: 4px; letter-spacing: 0.5px;
    }
    .badge-omdb {
      position: absolute; top: 8px; left: 8px;
      background: rgba(245,197,24,0.85); color: #000;
      font-size: 0.62rem; font-weight: 700;
      padding: 2px 6px; border-radius: 4px; letter-spacing: 0.5px;
    }
    .tag-lang {
      background: rgba(1,180,228,0.15);
      border: 1px solid rgba(1,180,228,0.35); color: #01b4e4;
    }
    .modal-source {
      font-size: 0.75rem; color: var(--text-muted); margin-top: -8px;
    }
    @media (max-width: 480px) {
      .lang-btn { font-size: 0.75rem; padding: 6px 12px; }
    }
  `;
  document.head.appendChild(style);

  bar.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      bar.querySelectorAll('.lang-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeLanguage = btn.dataset.lang;
      const q = searchInput.value.trim();
      if (q) handleSearch();
    });
  });
}

/* ══════════════════════════════════════════════════════════
   SEARCH — OMDb + TMDb Combined
   ══════════════════════════════════════════════════════════ */

async function handleSearch() {
  const query = searchInput.value.trim();
  clearError(); clearCards(); hideResultsHeader();

  if (!query) {
    showError('Please enter a movie title to search');
    return;
  }

  showLoader();

  try {
    let results = [];

    const omdb = await searchOMDb(query);
    const tmdb = await searchTMDb(query, '');

    results = [...omdb, ...tmdb];
    results = deduplicateResults(results);

    if (results.length === 0) {
      showError(`"${query}" Not found`);
      return;
    }

    searchResults = results;
    renderCards(results);
    showResultsHeader(query, results.length);

  } catch (err) {
    handleSearchError(err);
  } finally {
    hideLoader();
  }
}

/* ── OMDb Search ──────────────────────────────────────────── */
async function searchOMDb(query) {
  if (!OMDB_KEY || OMDB_KEY === 'YOUR_OMDB_KEY_HERE') return [];
  try {
    const res  = await fetch(`${OMDB_BASE}?apikey=${OMDB_KEY}&s=${encodeURIComponent(query)}&type=movie`);
    const data = await res.json();
    if (data.Response === 'False') return [];
    return (data.Search || []).map(m => ({
      id: m.imdbID, imdbID: m.imdbID,
      title: m.Title, year: m.Year,
      poster: m.Poster !== 'N/A' ? m.Poster : null,
      source: 'omdb', language: 'English'
    }));
  } catch (_) { return []; }
}

/* ── TMDb Search ──────────────────────────────────────────── */
async function searchTMDb(query, langCode) {
  if (!TMDB_KEY || TMDB_KEY === 'YOUR_TMDB_KEY_HERE') return [];
  try {
    let url = `${TMDB_BASE}/search/movie?api_key=${TMDB_KEY}&query=${encodeURIComponent(query)}&include_adult=false`;
    if (langCode) url += `&with_original_language=${langCode}`;
    const res  = await fetch(url);
    const data = await res.json();
    if (!data.results?.length) return [];
    return data.results.map(m => ({
      id: `tmdb_${m.id}`, tmdbID: m.id,
      title: m.title || m.original_title,
      year: m.release_date ? m.release_date.substring(0, 4) : 'N/A',
      poster: m.poster_path ? `${TMDB_IMG}${m.poster_path}` : null,
      rating: m.vote_average ? m.vote_average.toFixed(1) : null,
      source: 'tmdb', language: m.original_language,
      overview: m.overview
    }));
  } catch (_) { return []; }
}

function deduplicateResults(results) {
  const seen = new Set();
  return results.filter(m => {
    const key = `${m.title?.toLowerCase()}_${m.year}`;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
}

/* ── Fetch Details ────────────────────────────────────────── */
async function fetchDetails(movie) {
  if (movie.source === 'tmdb' && movie.tmdbID) return fetchTMDbDetails(movie.tmdbID);
  if (movie.imdbID) return fetchOMDbDetails(movie.imdbID);
  throw new Error('No valid ID');
}

async function fetchOMDbDetails(imdbID) {
  const res  = await fetch(`${OMDB_BASE}?apikey=${OMDB_KEY}&i=${imdbID}&plot=full`);
  const data = await res.json();
  if (data.Response === 'False') throw new Error(data.Error);
  return {
    source: 'omdb', imdbID: data.imdbID,
    title: data.Title, year: data.Year,
    poster: data.Poster !== 'N/A' ? data.Poster : null,
    plot: data.Plot, genre: data.Genre,
    director: data.Director, cast: data.Actors,
    language: data.Language, country: data.Country,
    runtime: data.Runtime, rated: data.Rated,
    rating: data.imdbRating !== 'N/A' ? data.imdbRating : null,
    awards: data.Awards, boxoffice: data.BoxOffice
  };
}

async function fetchTMDbDetails(tmdbID) {
  const url  = `${TMDB_BASE}/movie/${tmdbID}?api_key=${TMDB_KEY}&append_to_response=credits&language=en-US`;
  const res  = await fetch(url);
  const data = await res.json();
  const cast = data.credits?.cast?.slice(0, 5).map(c => c.name).join(', ') || 'N/A';
  const director = data.credits?.crew?.find(c => c.job === 'Director')?.name || 'N/A';
  return {
    source: 'tmdb', tmdbID,
    imdbID: data.imdb_id || null,
    title: data.title || data.original_title,
    year: data.release_date?.substring(0, 4) || 'N/A',
    poster: data.poster_path ? `${TMDB_IMG}${data.poster_path}` : null,
    plot: data.overview || 'No plot available.',
    genre: data.genres?.map(g => g.name).join(', ') || 'N/A',
    director, cast,
    language: data.spoken_languages?.[0]?.english_name || data.original_language,
    country: data.production_countries?.[0]?.name || 'N/A',
    runtime: data.runtime ? `${data.runtime} min` : 'N/A',
    rated: 'N/A',
    rating: data.vote_average ? data.vote_average.toFixed(1) : null,
    awards: 'N/A',
    boxoffice: data.revenue > 0 ? `$${data.revenue.toLocaleString()}` : 'N/A',
    tagline: data.tagline || null
  };
}

/* ══════════════════════════════════════════════════════════
   RENDER CARDS
   ══════════════════════════════════════════════════════════ */

function getLangDisplayName(lang) {
  const map = {
    ta: '🎬 Tamil', hi: '🎥 Hindi', en: '🎞️ English',
    te: '🎦 Telugu', ml: '📽️ Malayalam',
    Tamil: '🎬 Tamil', Hindi: '🎥 Hindi',
    English: '🎞️ English', Telugu: '🎦 Telugu',
    Malayalam: '📽️ Malayalam'
  };
  return map[lang] || lang || '';
}

function renderCards(movies) {
  movies.forEach(m => cardsGrid.appendChild(createCard(m)));
}

function createCard(movie) {
  const inWL = isInWatchlist(movie.id);
  const card = document.createElement('div');
  card.className = `movie-card ${inWL ? 'in-watchlist' : ''}`;
  card.dataset.id = movie.id;
  card.innerHTML = `
    <div class="card-wl-dot" title="In Watchlist"></div>
    <div class="card-poster-wrap">
      ${movie.poster
        ? `<img class="card-poster" src="${movie.poster}" alt="${movie.title}" loading="lazy"/>`
        : `<div class="no-poster"><i class="fa-regular fa-image"></i><span>No Poster</span></div>`}
      ${movie.rating ? `<div class="card-rating">⭐ ${movie.rating}</div>` : ''}
      <span class="badge-${movie.source}">${movie.source.toUpperCase()}</span>
      <div class="card-overlay">
        <span class="card-overlay-text"><i class="fa-solid fa-circle-info"></i> View Details</span>
      </div>
    </div>
    <div class="card-info">
      <p class="card-title" title="${movie.title}">${movie.title}</p>
      <p class="card-year">${movie.year} ${getLangDisplayName(movie.language) ? '· ' + getLangDisplayName(movie.language) : ''}</p>
    </div>
  `;
  card.addEventListener('click', () => openModal(movie));
  return card;
}

/* ══════════════════════════════════════════════════════════
   MODAL
   ══════════════════════════════════════════════════════════ */

async function openModal(movie) {
  currentMovie = null;
  modalTitle.textContent = movie.title;
  modalYear.textContent  = '';
  modalTags.innerHTML    = '';
  modalPlot.textContent  = 'Loading…';
  modalMeta.innerHTML    = '';
  modalPoster.src        = movie.poster || '';
  modalRatingBadge.innerHTML = '';
  syncWatchlistButton(movie.id);
  modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden';

  try {
    const details = await fetchDetails(movie);
    currentMovie  = { ...details, cardId: movie.id };
    populateModal(currentMovie);
  } catch (err) {
    modalPlot.textContent = 'Unable to load movie details. Please try again later.';
  }
}

function populateModal(movie) {
  if (movie.poster) { modalPoster.src = movie.poster; modalPoster.style.display = ''; }
  else               { modalPoster.style.display = 'none'; }
  modalPoster.alt = movie.title;
  modalTitle.textContent = movie.title;
  modalYear.textContent  = [movie.year, movie.rated !== 'N/A' ? movie.rated : '', movie.runtime]
    .filter(v => v && v !== 'N/A').join(' · ');

  // Genre + language tags
  modalTags.innerHTML = '';
  if (movie.genre && movie.genre !== 'N/A') {
    movie.genre.split(',').forEach(g => {
      const t = document.createElement('span');
      t.className = 'tag'; t.textContent = g.trim();
      modalTags.appendChild(t);
    });
  }
  if (movie.language && movie.language !== 'N/A') {
    const t = document.createElement('span');
    t.className = 'tag tag-lang';
    t.textContent = getLangDisplayName(movie.language) || movie.language;
    modalTags.appendChild(t);
  }

  modalPlot.textContent = movie.plot || 'Plot Not found';

  if (movie.rating) {
    modalRatingBadge.innerHTML = `<i class="fa-solid fa-star"></i> ${movie.rating}`;
  }

  const rows = [
    { label: 'Director',   value: movie.director },
    { label: 'Cast',       value: movie.cast },
    { label: 'Language',   value: movie.language },
    { label: 'Country',    value: movie.country },
    { label: 'Runtime',    value: movie.runtime },
    { label: 'Box Office', value: movie.boxoffice },
    { label: 'Awards',     value: movie.awards },
  ];
  modalMeta.innerHTML = rows
    .filter(r => r.value && r.value !== 'N/A')
    .map(r => `<div class="meta-row"><span class="meta-label">${r.label}</span><span class="meta-value">${r.value}</span></div>`)
    .join('');

  syncWatchlistButton(movie.cardId || movie.id);
  btnTrailer.onclick = () => openTrailer(movie.title, movie.year);
  btnStream.onclick  = () => openWhereToWatch(movie.title, movie.language);
}

function closeModal() {
  modalOverlay.classList.remove('active');
  document.body.style.overflow = '';
  currentMovie = null;
}

modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
modalClose.addEventListener('click', closeModal);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeModal(); closeWatchlistPanel(); }
});

/* ══════════════════════════════════════════════════════════
   TRAILER & STREAM
   ══════════════════════════════════════════════════════════ */

function openTrailer(title, year) {
  const q = encodeURIComponent(`${title} ${year !== 'N/A' ? year : ''} official trailer`);
  window.open(`https://www.youtube.com/results?search_query=${q}`, '_blank', 'noopener');
}

function openWhereToWatch(title, language) {
  const isTamil = language === 'ta' || language === 'Tamil';
  const suffix  = isTamil
    ? 'Tamil movie watch online SunNXT Zee5 Hotstar'
    : 'where to watch streaming legally';
  window.open(`https://www.google.com/search?q=${encodeURIComponent(title + ' ' + suffix)}`, '_blank', 'noopener');
}

/* ══════════════════════════════════════════════════════════
   WATCHLIST
   ══════════════════════════════════════════════════════════ */

function loadWatchlist() {
  try { return JSON.parse(localStorage.getItem(WL_KEY)) || []; }
  catch (_) { return []; }
}
function saveWatchlist() { localStorage.setItem(WL_KEY, JSON.stringify(watchlist)); }
function isInWatchlist(id) { return watchlist.some(m => m.id === id); }

function toggleWatchlist() {
  if (!currentMovie) return;
  const id = currentMovie.cardId || currentMovie.id;
  if (isInWatchlist(id)) {
    watchlist = watchlist.filter(m => m.id !== id);
  } else {
    watchlist.push({ id, title: currentMovie.title, year: currentMovie.year,
      poster: currentMovie.poster, language: currentMovie.language, source: currentMovie.source });
  }
  saveWatchlist(); syncWatchlistButton(id); syncCardDot(id); renderWatchlistPanel(); updateBadge();
}

function syncWatchlistButton(id) {
  const inWL = isInWatchlist(id);
  btnWatchlist.className = `btn btn-wl ${inWL ? 'in-wl' : ''}`;
  btnWatchlist.innerHTML = inWL
    ? `<i class="fa-solid fa-bookmark-slash"></i> Remove from Watchlist`
    : `<i class="fa-solid fa-bookmark"></i> Add to Watchlist`;
}

function syncCardDot(id) {
  const card = cardsGrid.querySelector(`[data-id="${id}"]`);
  if (card) card.classList.toggle('in-watchlist', isInWatchlist(id));
}

function updateBadge() { wlBadge.textContent = watchlist.length; }

btnWatchlist.addEventListener('click', toggleWatchlist);

function renderWatchlistPanel() {
  wlBody.innerHTML = '';
  if (watchlist.length === 0) {
    wlBody.innerHTML = `<div class="wl-empty"><i class="fa-regular fa-bookmark"></i>
      <p>Watchlist is empty!<br>Search and save your favorite movies 🎬</p></div>`;
    return;
  }
  [...watchlist].reverse().forEach(movie => {
    const item = document.createElement('div');
    item.className = 'wl-item';
    item.innerHTML = `
      ${movie.poster
        ? `<img class="wl-item-poster" src="${movie.poster}" alt="${movie.title}" loading="lazy"/>`
        : `<div class="wl-item-poster" style="background:var(--surface2);display:flex;align-items:center;justify-content:center"><i class="fa-regular fa-image" style="color:var(--text-muted)"></i></div>`}
      <div class="wl-item-info">
        <p class="wl-item-title" title="${movie.title}">${movie.title}</p>
        <p class="wl-item-year">${movie.year} · ${getLangDisplayName(movie.language) || ''}</p>
        <button class="wl-item-remove" data-id="${movie.id}"><i class="fa-solid fa-trash-can"></i> Remove</button>
      </div>`;
    item.addEventListener('click', e => {
      if (!e.target.closest('.wl-item-remove')) { openModal(movie); closeWatchlistPanel(); }
    });
    item.querySelector('.wl-item-remove').addEventListener('click', e => {
      e.stopPropagation();
      watchlist = watchlist.filter(m => m.id !== movie.id);
      saveWatchlist(); syncCardDot(movie.id); renderWatchlistPanel(); updateBadge();
    });
    wlBody.appendChild(item);
  });
}

function openWatchlistPanel()  {
  renderWatchlistPanel();
  watchlistPanel.classList.add('open');
  wlBackdrop.classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeWatchlistPanel() {
  watchlistPanel.classList.remove('open');
  wlBackdrop.classList.remove('active');
  document.body.style.overflow = '';
}

openWatchlist.addEventListener('click',  openWatchlistPanel);
closeWatchlist.addEventListener('click', closeWatchlistPanel);
wlBackdrop.addEventListener('click',     closeWatchlistPanel);

/* ── HELPERS ──────────────────────────────────────────────── */

function showLoader()        { loader.classList.add('active'); }
function hideLoader()        { loader.classList.remove('active'); }
function showError(msg)      { errorMsg.textContent = msg; }
function clearError()        { errorMsg.textContent = ''; }
function clearCards()        { cardsGrid.innerHTML = ''; }
function showResultsHeader(query, count) {
  resultsTitle.textContent = "Search Results";
  resultsCount.textContent = `${count} movie${count !== 1 ? 's' : ''} found`;
  resultsHeader.style.display = 'flex';
}
function hideResultsHeader() { resultsHeader.style.display = 'none'; }
function handleSearchError(err) {
  console.error('[CineSearch]', err);
  showError(err.message?.includes('Failed to fetch')
    ? 'No internet connection'
    : 'Please try again later');
}

/* ── INIT ─────────────────────────────────────────────────── */

(function init() {
  injectLanguageBar();
  updateBadge();
  searchBtn.addEventListener('click', handleSearch);

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  });
  searchInput.focus();
  searchInput.placeholder = 'Search movies...';

  const missing = [];
  if (!OMDB_KEY || OMDB_KEY === 'YOUR_OMDB_KEY_HERE') missing.push('OMDb');
  if (!TMDB_KEY || TMDB_KEY === 'YOUR_TMDB_KEY_HERE') missing.push('TMDb');
  if (missing.length) {
    showError(`⚠️ Missing API keys for ${missing.join(' + ')}! Please update your script.js file. Get them at TMDb: themoviedb.org | OMDb: omdbapi.com`);
  }
})();