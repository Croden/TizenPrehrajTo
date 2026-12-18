import { pickTitleMatch, videoQueryCandidates, videoTitleQuery } from '../../domain/titleParser';
import { getTmdbKey, searchTmdb } from '../../services/tmdb';
import { hideRecoBackdrop, showRecoBackdrop } from '../backdrop';

// ----- backdrop na oblíbených a „právě sledovaných" -----
// Fokus na videu (po WATCHED_DWELL_MS, ne při rychlém projíždění) →
// z názvu videa se odhadne název filmu/seriálu a rok, TMDB hledání
// (/search/multi = filmy i seriály); při shodě názvu velký backdrop za
// stránkou jako v doporučeních, jinak se backdrop schová. Výsledky
// (i „nic") v localStorage, ať se stejné video nehledá znovu.
const WATCHED_DWELL_MS = 250;
const WATCHED_CACHE_KEY = 'tizenprehrajto.tmdbVideo3';
const WATCHED_CACHE_MAX = 400;
let watchedCache: Record<string, string> | null = null;
let watchedToken = 0;

function watchedCacheLoad() {
  if (watchedCache) return watchedCache;
  try {
    localStorage.removeItem('tizenprehrajto.tmdbVideo2'); // starší verze hledání
    const data = JSON.parse(localStorage.getItem(WATCHED_CACHE_KEY) || 'null');
    watchedCache = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch (e) { watchedCache = {}; }
  return watchedCache || {};
}

function watchedCacheSet(key: string, url: string) {
  let c = watchedCacheLoad();
  if (Object.keys(c).length >= WATCHED_CACHE_MAX) c = watchedCache = {};
  c[key] = url;
  try { localStorage.setItem(WATCHED_CACHE_KEY, JSON.stringify(c)); } catch (e) {}
}

// cb(url | '') – '' = nenalezeno
function lookupVideoBackdrop(name: string, cb: (url: string) => void) {
  const q = videoTitleQuery(name);
  if (!q.title || q.title.length < 2) { cb(''); return; }
  const key = q.title + '|' + (q.year || '');
  const c = watchedCacheLoad();
  if (typeof c[key] === 'string') { cb(c[key]); return; }
  const cands = videoQueryCandidates(q.title);
  let i = 0;
  const next = function () {
    if (i >= cands.length) {
      watchedCacheSet(key, '');
      cb('');
      return;
    }
    const cand = cands[i++];
    searchTmdb('multi', cand)
      .then(function (data) {
        const m = pickTitleMatch(data.results || [], cand, q.year);
        if (!m) { next(); return; }
        const url = m.backdrop_path
          ? 'https://image.tmdb.org/t/p/w1280' + m.backdrop_path
          : 'https://image.tmdb.org/t/p/w780' + m.poster_path;
        watchedCacheSet(key, url);
        cb(url);
      })
      .catch(function () { cb(''); }); // síť/limit – neukládat
  };
  next();
}

export function initWatchedBackdrop() {
  document.body.classList.add('pt-watched-bg');
  let timer: number = 0;
  document.addEventListener('focus', function (ev) {
    const a = ev.target as HTMLElement;
    if (!a || !a.classList || document.body.classList.contains('pt-reco') || !getTmdbKey()) return;
    let t: Element | null = null;
    if (a.classList.contains('video--link')) t = a.querySelector('.video__title');
    else if (a.classList.contains('pt-hist-card')) t = a.querySelector('.pt-hist-title');
    else return;
    clearTimeout(timer);
    const token = ++watchedToken;
    timer = setTimeout(function () {
      const name = ((t && t.textContent) || a.getAttribute('title') || '').replace(/\s+/g, ' ');
      lookupVideoBackdrop(name, function (url) {
        if (token !== watchedToken || document.body.classList.contains('pt-reco')) return;
        if (url) showRecoBackdrop(url);
        else hideRecoBackdrop();
      });
    }, WATCHED_DWELL_MS);
  }, true);
}
