import { tryEpisodeSearch } from '../features/series/search';
import { readSearchContext } from '../features/search/context';
import { renderHistory } from '../features/favorites/history';
import { alignPagination, alignPremiumToSearch, moveTimeFilters, placeFavorites, tidyAccountBar, tidyFavoritesLayout } from '../features/layout';
import { recoRestoring } from '../features/recommendations/index';
import { injectBestPick, syncBestHeart } from '../features/search/best';
import { tryAlternateSearch } from '../features/search/language';
import { movieInfoStep } from '../features/search/movie';
import { firstVideoLink } from './dom';
import { focusEl } from './navigation';

// první stránka v této relaci aplikace (sessionStorage přežije
// navigaci, ale ne nové spuštění)
export function isAppLaunch() {
  try {
    if (sessionStorage.getItem('pt-launched')) return false;
    sessionStorage.setItem('pt-launched', '1');
    return true;
  } catch (e) { return false; }
}

function autofocus(type: string) {
  // obnovená doporučení si fokus řídí sama
  if (document.body.classList.contains('pt-reco')) return;
  if (type === 'home') {
    focusEl(document.querySelector('input.video-search-phrase'));
  } else if (type === 'favorites') {
    // oblíbená i právě sledovaná: rovnou první video (vyhledávání je
    // o řádek výš); prázdný seznam → vyhledávání
    focusEl(firstVideoLink() || document.querySelector('input.video-search-phrase'));
  }
}

// Dokud uživatel nezačal stránku ovládat, může pozdní doporučení
// nahradit původně vybrané video nebo pole prázdného výpisu.
let initialSearchFocus: Element | null = null;
let searchInteracted = false;
export function refreshSearchResults() {
  injectBestPick();
  if (searchInteracted) return;
  const first = document.querySelector('.video-wrapper.pt-best a.video--link') ||
    (!readSearchContext()?.series && document.querySelector('#snippet-videoListing-videoListingWrapper a.video--link')) ||
    document.querySelector('input.video-search-phrase');
  if (first && first !== initialSearchFocus) {
    initialSearchFocus = first;
    focusEl(first);
  }
}

// ----- odhalení stránky až po usazení layoutu -----
// Všechny úpravy, které jinak reagují na změny DOM, se před odhalením
// provedou hned; stránka se ukáže, až je layout dvakrát po sobě hotový
// (nebo po limitu), takže uživatel neuvidí rozbitý web ani „blik".
function layoutSettled(type: string) {
  const input = document.querySelector('input.video-search-phrase');
  if (type === 'favorites') {
    if (document.body.classList.contains('pt-reco')) return !!input && !recoRestoring;
    const tidy = tidyFavoritesLayout();
    if (tidy) renderHistory();
    moveTimeFilters();
    placeFavorites();
    alignPagination();
    return !!input && tidy;
  }
  if (type === 'search') {
    const info = movieInfoStep();
    const picked = info && injectBestPick();
    placeFavorites();
    syncBestHeart();
    alignPagination();
    return !!input && picked && info;
  }
  if (type === 'home') {
    alignPremiumToSearch();
    return !!input;
  }
  return true;
}

// autofocus jen jednou – podruhé by mohl přebít to, kam už uživatel
// šipkami odešel
let autofocused = false;
export function autofocusOnce(type: string) {
  if (autofocused) return;
  autofocused = true;
  autofocus(type);
}

// ----- hledání omezené webem (429) -----
// Stránka hledání bez kontejneru výsledků = web dotaz odmítl (příliš
// mnoho požadavků). Místo prázdné stránky hláška s odpočtem a novým
// pokusem (max. BLOCKED_MAX_RETRIES za sebou, pak jen hláška).
const BLOCKED_RETRY_S = (window.__PT_SCRAPE__ && window.__PT_SCRAPE__.blockedRetry) || 15;
const BLOCKED_MAX_RETRIES = 5;
const BLOCKED_KEY = 'pt-search-retries';

function handleBlockedSearch() {
  let retries = 0;
  try { retries = parseInt(sessionStorage.getItem(BLOCKED_KEY) || '0', 10) || 0; } catch (e) {}
  if (document.getElementById('snippet-videoListing-videoListingWrapper')) {
    try { sessionStorage.removeItem(BLOCKED_KEY); } catch (e) {}
    return;
  }
  if (document.getElementById('pt-blocked')) return;
  const box = document.createElement('div');
  box.id = 'pt-blocked';
  const h = document.createElement('p');
  h.className = 'pt-blocked-title';
  h.textContent = 'Příliš mnoho požadavků na prehrajto.cz';
  const sub = document.createElement('p');
  sub.className = 'pt-blocked-sub';
  box.appendChild(h);
  box.appendChild(sub);
  (document.querySelector('main') || document.body).appendChild(box);
  if (retries >= BLOCKED_MAX_RETRIES) {
    sub.textContent = 'Web teď vyhledávání omezuje. Zkus to prosím za chvíli znovu.';
    return;
  }
  let left = BLOCKED_RETRY_S;
  const tick = function () {
    sub.textContent = 'Web teď vyhledávání omezuje – zkusím to znovu za ' + left + ' s.';
    if (left-- <= 0) {
      try { sessionStorage.setItem(BLOCKED_KEY, String(retries + 1)); } catch (e) {}
      location.reload();
      return;
    }
    setTimeout(tick, 1000);
  };
  tick();
}

function revealPage(type: string) {
  tidyAccountBar();
  // fokus ještě před odhalením, ať se nezvýrazní až dodatečně
  if (type === 'search') {
    refreshSearchResults();
    handleBlockedSearch();
    const ctx = readSearchContext();
    if (ctx?.series) tryEpisodeSearch(ctx, searchInteracted);
    else tryAlternateSearch();
  } else if (document.querySelector('input.video-search-phrase')) {
    autofocusOnce(type);
  }
  document.body.classList.add('pt-ready');
  document.documentElement.classList.remove('pt-loading');
}

export function revealWhenSettled(type: string) {
  if (type === 'search') {
    const events = ['keydown', 'mousedown', 'click', 'input'];
    const stop = () => {
      searchInteracted = true;
      initialSearchFocus = null;
      for (const event of events) window.removeEventListener(event, stop, true);
    };
    for (const event of events) window.addEventListener(event, stop, true);
  }
  const start = Date.now();
  const max = document.body.classList.contains('pt-reco') ? 3000 : 1500;
  let stable = 0;
  (function step() {
    let done = true;
    try { done = layoutSettled(type); } catch (e) { /* radši ukázat */ }
    stable = done ? stable + 1 : 0;
    if (stable >= 2 || Date.now() - start > max) {
      revealPage(type);
      return;
    }
    setTimeout(step, 50);
  })();
}
