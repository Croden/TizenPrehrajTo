import { persistentMap } from '../core/storage';
import type { Movie, Availability } from '../domain/types';
import { currentYear, evaluateVersions } from '../domain/versionScoring';
import { setCardBadge } from '../features/recommendations/badges';
import { allRecoCards, availKey, forEachAvailCard, type Card } from '../features/recommendations/state';
import { fetchSearchResults } from './prehrajto';
import { scrapeAcquire, scrapeLog, setBackgroundCheck } from './rateLimiter';
import { getTmdbKey, tmdbFetch } from './tmdb';

// ----- dostupnost a dabing -----
// Z výsledků hledání se vyberou použitelné verze filmu (rok/název,
// délka ≥ 40 min, ne záporné hodnocení) a u nich se pozná český dabing.
//   výsledky se ukládají natrvalo (klíč rok|název) a ukazují se hned
//     z cache; na pozadí se nic neobnovuje (šetří limit, 429)
//   letošní filmy: chybějící výsledek → fronta na pozadí hned po
//     vykreslení
//   starší filmy: zjišťují se jen po AVAIL_DWELL_MS fokusu
//   fokus ≥ 300 ms: check na začátek fronty, pokud výsledek chybí,
//     nebo je „Nedostupné"/„Bez dabingu" a starší než den (dostupný
//     s dabingem se už nikdy neobnovuje)
//   vše jde přes limiter dotazů (viz výše)
// Puntík vlevo dole na posteru: šedý = výsledek ještě není, žlutý =
// právě se hledá, žádný = načteno.
// Badge: 0 verzí → páska „Nedostupné" (červená), verze bez CZ dabingu →
// páska „Bez dabingu" (tmavá, nenápadná), letošní s 1–3 verzemi → „Novinka",
// trend týdne + hodnocení ≥ 7 + CZ dabing → „Doporučené" (žlutá).
const AVAIL_FEW = 3;
const AVAIL_CACHE_KEY = 'tizenprehrajto.avail5'; // v5: nejdřív relevantní verze, pak dabing
const AVAIL_REFRESH = 24 * 60 * 60 * 1000; // fokus ≥ 300 ms obnoví nedostupný/bez dabingu starší než den
export const AVAIL_DWELL_MS = 300;
const AVAIL_MAX_ENTRIES = 4000;
const AVAIL_RETRY_DELAY = 60 * 1000; // síťová chyba → znovu za minutu
const AVAIL_MAX_RETRIES = 5;
const AVAIL_MAX_BLOCKS = 5; // opakování po 429/omezení na jeden titul
const AVAIL_ZERO_RECHECK = (window.__PT_SCRAPE__ && window.__PT_SCRAPE__.zeroRecheck) || 30 * 1000;
const AVAIL_START_DELAY = 1000;
const RECO_MIN_VOTE = 7;
const cache = persistentMap<Availability>(AVAIL_CACHE_KEY, AVAIL_MAX_ENTRIES);
export const flushAvailability = cache.flush;
const availJobs: Record<string, { movie: Movie; user?: boolean; zeroChecked?: boolean; retries?: number; blocks?: number }> = {};
const availQueue: string[] = []; // klíče čekající na fetch (fokus na začátek)
setBackgroundCheck(() => availQueue.length > 0);
const availRunning: Record<string, boolean> = {}; // key -> true, právě běží hledání (žlutý puntík)
let availWaitingUser = false; // čeká fronta na slot limiteru (fokus)?
let availWaitingBg = false; // … (pozadí)?
let availReady = false;
let availStartTimer: number = 0;


function availCacheGet(m: Movie) {
  return cache.get(availKey(m));
}

function availCacheSet(m: Movie, result: { n: number; d: number }) {
  return cache.set(availKey(m), { n: result.n, d: result.d, t: Date.now() });
}

function applyAvailability(card: Card, entry: Availability) {
  const m = card.__ptMovie;
  let ribbon = null;
  let ribbonKind = null;
  if (entry.n === 0) { ribbon = 'Nedostupné'; ribbonKind = 'red'; }
  else if (!entry.d) { ribbon = 'Bez dabingu'; ribbonKind = 'dark'; }
  // nedostupný titul je ztlumený (tmavé pozadí + opacity, viz CSS)
  card.classList.toggle('pt-reco-card--unavailable', entry.n === 0);
  setCardBadge(card, 'ribbon', ribbon, ribbonKind);
  setCardBadge(card, 'new', m.year === currentYear() && entry.n > 0 && entry.n <= AVAIL_FEW ? 'Novinka' : null, 'red');
  setCardBadge(card, 'reco', entry.d > 0 && m.vote >= RECO_MIN_VOTE && isTrending(m.id) ? 'Doporučené' : null, 'yellow');
}

function applyAvailabilityToAll(m: Movie, entry: Availability) {
  forEachAvailCard(availKey(m), function (c) {
    applyAvailability(c, entry);
    updateAvailDot(c);
  });
}

// puntík stavu: 'loading' (žlutý) | 'missing' (šedý) | null (pryč)
function updateAvailDot(card: Card) {
  const m = card.__ptMovie;
  const poster = card.querySelector('.pt-reco-poster');
  if (!m || !m.title || !m.year || !poster) return;
  const state = availRunning[availKey(m)] ? 'loading' : (availCacheGet(m) ? null : 'missing');
  let dot = poster.querySelector('.pt-reco-dot');
  if (!state) {
    if (dot) poster.removeChild(dot);
    return;
  }
  if (!dot) {
    dot = document.createElement('span');
    poster.appendChild(dot);
  }
  dot.className = 'pt-reco-dot pt-reco-dot--' + state;
}

function setAvailRunning(key: string, on: boolean) {
  if (on) availRunning[key] = true;
  else delete availRunning[key];
  forEachAvailCard(key, updateAvailDot);
}

export function bindAvailability(card: Card) {
  const m = card.__ptMovie;
  if (!m || !m.title || !m.year) return;
  const cached = availCacheGet(m);
  if (cached) applyAvailability(card, cached);
  updateAvailDot(card);
}

export function trackAvailability(m: Movie) {
  if (!m.title || !m.year || availJobs[availKey(m)]) return;
  // starší filmy jen po fokusu (refreshAvailability); letošní: chybějící
  // hned do fronty; uložený výsledek se na pozadí neobnovuje
  if (m.year === currentYear() && !availCacheGet(m)) enqueueAvailability(m, 'normal');
}

// prio: 'front' (fokus) | 'normal'
function enqueueAvailability(m: Movie, prio: 'front' | 'normal') {
  if (availRunning[availKey(m)]) return;
  const key = availKey(m);
  const inQ = availQueue.indexOf(key);
  if (!availJobs[key]) availJobs[key] = { movie: m };
  if (prio === 'front') availJobs[key].user = true; // fokus → slot třídy 'user'
  if (inQ !== -1) availQueue.splice(inQ, 1);
  if (prio === 'front') availQueue.unshift(key);
  else if (inQ !== -1) availQueue.splice(inQ, 0, key);
  else availQueue.push(key);
  if (!availReady && !availStartTimer) {
    // nejdřív ať se načtou postery, pak teprve fetchovat hledání
    availStartTimer = setTimeout(function () {
      availReady = true;
      pumpAvailability();
    }, AVAIL_START_DELAY);
  }
  pumpAvailability();
}

export function prioritizeAvailability(card: Card) {
  const m = card.__ptMovie;
  if (!m) return;
  const key = availKey(m);
  if (availQueue.indexOf(key) > 0) enqueueAvailability(m, 'front');
}

// fokus ≥ 300 ms: zkontrolovat, pokud výsledek chybí; „Nedostupné"
// a „Bez dabingu" se ověří znovu, jsou-li starší než den (mohla
// přibýt verze/dabing); dostupný s dabingem už se neobnovuje
export function refreshAvailability(card: Card) {
  const m = card.__ptMovie;
  if (!m || !m.title || !m.year) return;
  const e = availCacheGet(m);
  if (e && ((e.n > 0 && e.d > 0) || Date.now() - e.t < AVAIL_REFRESH)) return;
  availReady = true; // uživatel čeká na tuhle kartu – nečekat na start
  enqueueAvailability(m, 'front');
}

// Fronta si o slot limiteru říká zvlášť za fokus ('user') a za pozadí
// ('bg'), vždy jen jednou; který titul půjde, se rozhodne až při
// přidělení slotu (fokusovaná karta mezitím mohla skočit dopředu).
function takeAvailKey(userOnly: boolean) {
  for (let i = 0; i < availQueue.length; i++) {
    const job = availJobs[availQueue[i]];
    if (!userOnly || (job && job.user)) return availQueue.splice(i, 1)[0];
  }
  return null;
}

function hasAvailWork(user: boolean) {
  for (let i = 0; i < availQueue.length; i++) {
    const job = availJobs[availQueue[i]];
    if (!!(job && job.user) === user) return true;
  }
  return false;
}

function pumpAvailability() {
  if (!availReady) return;
  if (!availWaitingUser && hasAvailWork(true)) {
    availWaitingUser = true;
    scrapeAcquire(function (done) {
      availWaitingUser = false;
      startAvailability(takeAvailKey(true) || takeAvailKey(false), done);
    }, 'user');
  }
  if (!availWaitingBg && hasAvailWork(false)) {
    availWaitingBg = true;
    scrapeAcquire(function (done) {
      availWaitingBg = false;
      startAvailability(takeAvailKey(false), done);
    }, 'bg');
  }
}

function startAvailability(key: string | null, done: (status: number) => void) {
  if (!key || !availJobs[key]) {
    done(0);
    pumpAvailability();
    return;
  }
  runAvailability(key, done);
  pumpAvailability();
}

function runAvailability(key: string, done: (status: number) => void) {
  const job = availJobs[key];
  let status = 200;
  scrapeLog('hledání', job.movie.title, job.user ? '(fokus)' : '');
  setAvailRunning(key, true);
  fetchSearchResults(job.movie.title)
    .then(function (items) {
      // Úplně prázdné hledání bývá u známých filmů omezení webu (i bez
      // 429) – neuložit hned, za AVAIL_ZERO_RECHECK ověřit znovu; až
      // druhé prázdné hledání znamená „Nedostupné".
      if (!items.length && !job.zeroChecked) {
        job.zeroChecked = true;
        scrapeLog('prázdné hledání → ověřím znovu', job.movie.title);
        setTimeout(function () {
          if (availJobs[key] && availQueue.indexOf(key) === -1) {
            availQueue.push(key);
            pumpAvailability();
          }
        }, AVAIL_ZERO_RECHECK);
        return;
      }
      delete availJobs[key];
      applyAvailabilityToAll(job.movie, availCacheSet(job.movie, evaluateVersions(items, job.movie)));
    })
    .catch(function (err) {
      status = err && err.blocked ? 429 : 0;
      // chyba se nikdy neukládá jako „nedostupné"
      if (err && err.blocked) {
        // 429 / omezená stránka: pauzu řeší limiter (done(429)); po
        // AVAIL_MAX_BLOCKS pokusech se titul vzdá (jinak by titul, který
        // web vrací omezený pořád, frontu ucpal) – zkusí se při fokusu
        job.blocks = (job.blocks || 0) + 1;
        if (job.blocks > AVAIL_MAX_BLOCKS) {
          delete availJobs[key];
        } else if (err.status === 429) {
          // globální limit – titul za nic nemůže, jde hned po pauze
          availQueue.unshift(key);
        } else {
          // stránka bez výsledků může být problém konkrétního dotazu
          availQueue.push(key);
        }
        return;
      }
      // jiná chyba (síť): znovu za minutu, max. AVAIL_MAX_RETRIES×
      job.retries = (job.retries || 0) + 1;
      if (job.retries > AVAIL_MAX_RETRIES) {
        delete availJobs[key];
        return;
      }
      setTimeout(function () {
        if (availJobs[key] && availQueue.indexOf(key) === -1) {
          availQueue.push(key);
          pumpAvailability();
        }
      }, AVAIL_RETRY_DELAY);
    })
    .then(function () {
      setAvailRunning(key, false);
      done(status);
      pumpAvailability();
    });
}

// ----- trendy týdne (pro „Doporučené") -----
const TRENDING_KEY = 'tizenprehrajto.trending';
const TRENDING_TTL = 12 * 60 * 60 * 1000;
const TRENDING_PAGES = 5;
let trendingIds: { ids: number[]; t: number } | null = null;

function loadTrendingCache() {
  if (trendingIds) return trendingIds;
  try {
    const c = JSON.parse(localStorage.getItem(TRENDING_KEY) || 'null');
    if (c && c.ids) trendingIds = c;
  } catch (e) {}
  return trendingIds;
}

function isTrending(id: number) {
  const c = loadTrendingCache();
  return !!(c && id && c.ids.indexOf(id) !== -1);
}

export function loadTrending() {
  const c = loadTrendingCache();
  if ((c && Date.now() - c.t < TRENDING_TTL) || !getTmdbKey()) return;
  const ids: number[] = [];
  let done = 0;
  const cfg = { path: '/trending/movie/week', params: '' };
  for (let p = 1; p <= TRENDING_PAGES; p++) {
    tmdbFetch(cfg, p).then(function (data) {
      const r = data.results || [];
      for (let i = 0; i < r.length; i++) ids.push(r[i].id);
    }).catch(function () {}).then(function () {
      if (++done < TRENDING_PAGES || !ids.length) return;
      trendingIds = { ids: ids, t: Date.now() };
      try { localStorage.setItem(TRENDING_KEY, JSON.stringify(trendingIds)); } catch (e) {}
      // přepočítat „Doporučené" u karet s už známou dostupností
      const cards = allRecoCards();
      for (let k = 0; k < cards.length; k++) {
        const m = cards[k].__ptMovie;
        const e = m && availCacheGet(m);
        if (e) applyAvailability(cards[k], e);
      }
    });
  }
}
