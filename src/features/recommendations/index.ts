import { firstSeriesPages } from '../../services/seriesCatalog';
import { closeSeries, openSeries } from '../series/detail';
import { recentSeries } from '../../services/seriesHistory';
import { adultMode } from '../../core/profile';
import { catalog, allRecoCards, unregister, recoState, type Strip, type Row, type Card } from './state';
import type { Position } from '../../domain/types';
import { firstVideoLink } from '../../core/dom';
import { focusEl } from '../../core/navigation';
import { RECO_INSTANT, scrollStripToCard, scrollWindowToCard, smoothScrollWindowTo } from '../../core/scroll';
import { cancelAvailabilityQueue, loadTrending, trackAvailability } from '../../services/availability';
import { personalPage } from '../../services/personal';
import { watchedFilms } from '../../domain/personal';
import { readHistory } from '../favorites/history';
import { loadFavorites } from '../../services/favorites';
import { TMDB_LS_KEY, decryptTmdbKey, getTmdbKey, tmdbFetch } from '../../services/tmdb';
import { hideRecoBackdrop } from '../backdrop';
import { toPoster } from './card';
import { clearRecoPos } from './position';
import { RECO_GROUP_SIZE, activeRecoRows, seriesRows } from './rows';
import { setupThemeRow } from './seasonal';
import { bindRowEvents } from './events';
import { keepWindow, loadCovers, recoWindow } from './virtualization';

function recoContainer() {
  let el = document.getElementById('pt-reco');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'pt-reco';
  const main = document.querySelector('main') || document.body;
  main.appendChild(el);
  return el;
}

function recoSwitchEl() {
  const row = document.querySelector('.pt-switch-row');
  return row ? row.querySelector(catalog.seriesQuery === null ? '.pt-reco-switch' : '.pt-series-switch') : null;
}

export function syncSeriesInput() {
  const input = document.querySelector<HTMLInputElement>('input.video-search-phrase');
  if (!input) return;
  const previous = input.getAttribute('data-pt-placeholder');
  if (document.body.classList.contains('pt-reco') && catalog.seriesQuery !== null) {
    if (previous !== null) return;
    input.setAttribute('data-pt-placeholder', input.placeholder);
    input.placeholder = 'Hledat seriál';
    if (catalog.seriesQuery) input.value = catalog.seriesQuery;
  } else if (previous !== null) {
    input.placeholder = previous;
    input.removeAttribute('data-pt-placeholder');
  }
}

export function openReco(restore?: Position, query: string | null = restore?.series?.query ?? null) {
  closeSeries(false);
  if (catalog.seriesQuery !== query) {
    discardRows();
    const field = document.querySelector<HTMLInputElement>('input.video-search-phrase');
    if (field && field.value === catalog.seriesQuery) field.value = query || '';
    catalog.seriesQuery = query;
    hideRecoBackdrop();
    smoothScrollWindowTo(0, true);
  }
  document.body.classList.add('pt-reco');
  if (!document.getElementById('pt-reco-fade')) {
    const fade = document.createElement('div');
    fade.id = 'pt-reco-fade';
    document.body.appendChild(fade);
  }
  activateRecoSwitch();
  syncSeriesInput();
  const box = recoContainer();
  if (query === null) {
    loadFavorites();
    loadTrending();
  }
  if (getTmdbKey()) {
    buildRecoRows(box, restore);
  } else {
    showRecoGate(box);
  }
}

export function activateRecoSwitch() {
  const sw = recoSwitchEl();
  const row = document.querySelector('.pt-switch-row');
  row?.querySelector('a.pt-switch--active')?.classList.remove('pt-switch--active');
  if (sw) sw.classList.add('pt-switch--active');
  // původně aktivní stránka (span) jde v režimu doporučení fokusovat
  // a potvrzením se na ni lze vrátit
  if (row) {
    const orig = row.querySelector('span.pt-switch--active:not(.pt-reco-switch)');
    if (orig) {
      orig.classList.remove('pt-switch--active');
      orig.classList.add('pt-reco-return');
      orig.setAttribute('tabindex', '0');
      if (!orig.__ptReturn) {
        orig.__ptReturn = true;
        orig.addEventListener('click', function () { closeReco(); });
      }
    }
  }
}

export function closeReco() {
  closeSeries(false);
  cancelRestore();
  clearRecoPos();
  document.body.classList.remove('pt-reco');
  syncSeriesInput();
  hideRecoBackdrop();
  const sw = recoSwitchEl();
  if (sw) sw.classList.remove('pt-switch--active');
  const orig = document.querySelector('.pt-switch-row .pt-reco-return');
  if (orig) {
    orig.classList.add('pt-switch--active');
    orig.classList.remove('pt-reco-return');
    orig.removeAttribute('tabindex');
  }
  // zpět na oblíbené = jako vstup na stránku: fokus na první video
  focusEl(firstVideoLink() || sw);
}

// ----- heslová brána -----
function showRecoGate(box: HTMLElement) {
  let gate = document.getElementById('pt-reco-gate');
  if (gate) {
    focusEl(gate.querySelector('input'));
    return;
  }
  gate = document.createElement('form');
  gate.id = 'pt-reco-gate';
  const label = document.createElement('p');
  label.textContent = 'Zadej heslo pro odemčení filmů a seriálů';
  const input = document.createElement('input');
  input.type = 'password';
  input.id = 'pt-reco-pass';
  input.autocomplete = 'off';
  const btn = document.createElement('button');
  btn.type = 'submit';
  btn.textContent = 'Odemknout';
  const err = document.createElement('p');
  err.className = 'pt-reco-err';
  gate.appendChild(label);
  gate.appendChild(input);
  gate.appendChild(btn);
  gate.appendChild(err);
  gate.addEventListener('submit', function (ev) {
    ev.preventDefault();
    err.textContent = '';
    btn.disabled = true;
    decryptTmdbKey(input.value)
      .then(function (key) {
        try { localStorage.setItem(TMDB_LS_KEY, key); } catch (e) {}
        gate.remove();
        buildRecoRows(recoContainer());
      })
      .catch(function () {
        btn.disabled = false;
        err.textContent = 'Špatné heslo, zkus to znovu.';
        input.value = '';
        focusEl(input);
      });
  });
  box.appendChild(gate);
  focusEl(input);
}

// ----- řady filmů -----
interface Group { el: HTMLElement; states: Row[]; loaded: boolean }
let recoGroups: Group[] = [];
let recoGroupIndex = 0;

function discardRows() {
  const rows = document.getElementById('pt-reco-rows');
  if (!rows) return;
  cancelRestore();
  cancelAvailabilityQueue();
  allRecoCards().forEach(unregister);
  recoState.length = 0;
  recoGroups = [];
  rows.remove();
  document.getElementById('pt-theme-css')?.remove();
}

export function resetRecoForProfile(focusFirst = false) {
  if (!document.getElementById('pt-reco-rows')) return;
  closeSeries(false);
  discardRows();
  if (document.body.classList.contains('pt-reco')) {
    hideRecoBackdrop();
    buildRecoRows(recoContainer(), undefined, focusFirst);
  }
}

function buildRecoRows(box: HTMLElement, restore?: Position, focusFirst = true) {
  let rows = document.getElementById('pt-reco-rows');
  if (rows) {
    cancelRestore();
    // opakované otevření (manuální klik) – vždy nahoru na první kartu
    smoothScrollWindowTo(0, true);
    activateRecoGroup(0, false);
    queueCovers();
    return;
  }
  rows = document.createElement('div');
  rows.id = 'pt-reco-rows';
  box.appendChild(rows);
  recoState.length = 0;
  recoGroups = [];
  recoGroupIndex = 0;
  // řady rozdělené do skupin po RECO_GROUP_SIZE – zobrazená a načtená
  // je vždy jen jedna, mezi nimi se přechází šipkou dolů/nahoru na
  // kraji skupiny (další skupina se načte až při prvním zobrazení)
  const half = RECO_GROUP_SIZE;
  const allRows = catalog.seriesQuery === null ? activeRecoRows(undefined, adultMode) :
    seriesRows(adultMode, catalog.seriesQuery, recentSeries().map(item => item.show));
  const initial = restore && restore.g >= 0 && restore.g * half < allRows.length ? restore.g : 0;
  for (let g = 0; g * half < allRows.length; g++) {
    const groupEl = document.createElement('div');
    groupEl.className = 'pt-reco-group' + (g !== initial ? ' pt-reco-group--hidden' : '');
    rows.appendChild(groupEl);
    const group: Group = { el: groupEl, states: [], loaded: false };
    recoGroups.push(group);
    const slice = allRows.slice(g * half, (g + 1) * half);
    for (let i = 0; i < slice.length; i++) {
      const cfg = slice[i];
      const rowEl = document.createElement('div');
      rowEl.className = 'pt-reco-row' + (cfg.boxed ? ' pt-reco-row--boxed' : '') +
        (cfg.boxed === 'yellow' ? ' pt-reco-row--yellow' : '') +
        (cfg.boxed === 'gray' ? ' pt-reco-row--gray' : '') +
        (cfg.wide ? ' pt-reco-row--wide' : '') +
        (cfg.theme ? ' pt-reco-row--theme pt-reco-row--' + cfg.theme : '');
      const h = document.createElement('h2');
      h.className = 'pt-reco-row-title';
      h.textContent = cfg.title;
      const strip = document.createElement('div') as Strip;
      strip.className = 'pt-reco-strip';
      addRecoSkeletons(strip, !!cfg.wide);
      rowEl.appendChild(h);
      rowEl.appendChild(strip);
      groupEl.appendChild(rowEl);
      const globalIdx = g * half + i;
      // při obnově pozice stejné náhodné starty jako před odchodem,
      // jinak náhodný start pro "promíchané" řady – pokaždé jiné filmy
      const base = restore && restore.bases && typeof restore.bases[globalIdx] === 'number'
        ? restore.bases[globalIdx]
        : (cfg.shuffle ? Math.floor(Math.random() * cfg.shuffle) : 0);
      const state: Row = {
        cfg: cfg,
        personal: cfg.personal ? restore?.personal || { watched: watchedFilms(readHistory()) } : undefined,
        page: 0,
        base: base,
        totalPages: 1,
        loading: false,
        seen: {},
        strip: strip,
        focusFirst: focusFirst && !restore && g === 0 && i === 0,
        movies: [],
        views: {},
        lo: 0,
        hi: -1,
        anchor: 0,
        stride: 0,
        spacer: null,
      };
      strip.__ptState = state;
      recoState.push(state);
      group.states.push(state);
      bindRowEvents(strip);
    }
  }
  showRecoGroup(initial);
  if (restore) restoreRecoFocus(restore);
  window.addEventListener('scroll', queueCovers);
  window.addEventListener('resize', queueCovers);
  queueCovers();
}

let coversPending = false;
function queueCovers() {
  if (coversPending || !document.body.classList.contains('pt-reco')) return;
  coversPending = true;
  requestAnimationFrame(() => {
    coversPending = false;
    const group = recoGroups[recoGroupIndex];
    if (!group || !document.body.classList.contains('pt-reco')) return;
    const visible = group.states.filter(row => {
      const rect = row.strip.getBoundingClientRect();
      return rect.bottom > -500 && rect.top < window.innerHeight + 500;
    });
    visible.forEach(loadCovers);
  });
}

// přepnutí viditelné poloviny řad (bez fokusu) + líné donačtení
function showRecoGroup(idx: number) {
  const group = recoGroups[idx];
  if (!group) return;
  for (let i = 0; i < recoGroups.length; i++) {
    recoGroups[i].el.className = 'pt-reco-group' + (i === idx ? '' : ' pt-reco-group--hidden');
  }
  recoGroupIndex = idx;
  // tematický pás ve skupině, která byla při stavbě skrytá
  for (let t = 0; t < group.states.length; t++) {
    if (group.states[t].cfg.theme) setupThemeRow(group.states[t].strip.parentElement, group.states[t].cfg);
  }
  queueCovers();
  if (!group.loaded) {
    group.loaded = true;
    const pages = catalog.seriesQuery === '' ? firstSeriesPages(group.states.map(row => row.cfg)) : [];
    for (let j = 0; j < group.states.length; j++) loadRecoPage(group.states[j], pages[j]);
  }
}

function activateRecoGroup(idx: number, focusLast: boolean) {
  const group = recoGroups[idx];
  if (!group) return;
  const state = group.states[focusLast ? group.states.length - 1 : 0];
  state.focusFirst = !state.movies.length;
  showRecoGroup(idx);
  if (state.movies.length) {
    recoWindow(state, 0);
    const cardEl = state.views[0];
    focusEl(cardEl);
    scrollStripToCard(state.strip, cardEl, true);
    scrollWindowToCard(cardEl, !document.body.classList.contains('pt-ready'));
  }
}

// Další stránku vyžádáme hned po dokončení předchozí. Při zavření nebo
// ručním resetu nesmí pozdní odpověď přesunout fokus zpět do řady.
export let recoRestoring = false;
let restoreTarget: { row: Row; timer: number; pos: Position } | null = null;

function cancelRestore() {
  if (restoreTarget) clearTimeout(restoreTarget.timer);
  restoreTarget = null;
  recoRestoring = false;
}

function restoreRecoFocus(pos: Position) {
  const group = recoGroups[pos.g] || recoGroups[0];
  // Po přehrání může přibýt řada naposledy sledovaných seriálů.
  const source = pos.series && group.states.find(item => item.cfg.title === pos.series?.row);
  // Při úplně prvním přehrání může historie nahradit poslední sekci.
  const recent = pos.series && group.states.find(item => item.cfg.recent?.some(m => m.id === pos.series?.selected.show.id));
  const row = source || recent || group.states[pos.r] || group.states[0];
  recoRestoring = true;
  restoreTarget = { row, pos, timer: setTimeout(() => continueRestore(row, true), 20000) };
}

function continueRestore(row: Row, stop = false) {
  if (!restoreTarget || restoreTarget.row !== row) return;
  const { pos } = restoreTarget;
  const target = pos.c;
  if (!stop && row.movies.length <= target && row.base + row.page < row.totalPages) {
    loadRecoPage(row);
    return;
  }
  cancelRestore();
  const savedId = pos.series?.selected.show.id;
  const found = savedId ? row.movies.findIndex(m => m.id === savedId) : -1;
  const index = found >= 0 ? found : Math.min(row.movies.length - 1, target);
  if (index < 0 || !document.body.classList.contains('pt-reco')) return;
  recoWindow(row, index);
  const card = row.views[index];
  focusEl(card, true);
  scrollStripToCard(row.strip, card, true);
  scrollWindowToCard(card, true);
  if (found >= 0) openSeries(card, pos);
}

// Skeleton karty – drží výšku řady (a rozložení stránky), než dorazí
// odpověď z TMDB; rozměry jako skutečné karty. Nejsou to .pt-reco-card,
// takže je navigace ignoruje.
const RECO_SKELETONS = 9;
const RECO_SKELETONS_WIDE = 5;

function addRecoSkeletons(strip: HTMLElement, wide: boolean) {
  const n = wide ? RECO_SKELETONS_WIDE : RECO_SKELETONS;
  for (let i = 0; i < n; i++) {
    const sk = document.createElement('div');
    sk.className = 'pt-reco-skel' + (wide ? ' pt-reco-skel--wide' : '');
    sk.innerHTML = '<span class="pt-reco-skel-img"></span>' +
      '<span class="pt-reco-skel-line"></span>' +
      '<span class="pt-reco-skel-line pt-reco-skel-line--short"></span>';
    strip.appendChild(sk);
  }
}

function removeRecoSkeletons(strip: HTMLElement) {
  const sk = strip.querySelectorAll('.pt-reco-skel');
  for (let i = 0; i < sk.length; i++) strip.removeChild(sk[i]);
}

function loadRecoPage(state: Row, firstPage?: ReturnType<typeof tmdbFetch>) {
  // první načtení projde vždy (totalPages se zjistí až z odpovědi)
  if (state.loading || (state.page > 0 && state.base + state.page >= state.totalPages)) return;
  state.loading = true;
  const wanted = state.base + state.page + 1;
  const request = firstPage || (state.personal
    ? personalPage(state.personal, state.cfg, wanted, !state.page, adultMode)
    : tmdbFetch(state.cfg, wanted));
  request
    .then(function (data) {
      if (recoState.indexOf(state) === -1) return;
      state.loading = false;
      state.totalPages = Math.min(data.total_pages || 1, 500);
      const list = data.results || [];
      // náhodný start ukázal za konec výsledků – začít od první stránky
      if (!state.page && state.base && (state.base >= state.totalPages || !list.length)) {
        state.base = 0;
        loadRecoPage(state);
        return;
      }
      state.page = wanted - state.base;
      removeRecoSkeletons(state.strip);
      const wide = !!state.cfg.wide;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (!m.poster_path || (wide && !m.backdrop_path) || state.seen[m.id]) continue;
        state.seen[m.id] = true;
        const movie = toPoster(m, wide, catalog.seriesQuery !== null);
        state.movies.push(movie);
        if (!movie.series) trackAvailability(movie);
      }
      if (!state.movies.length && catalog.seriesQuery !== null) {
        const empty = document.createElement('p');
        empty.textContent = 'Žádné seriály nenalezeny.';
        state.strip.appendChild(empty);
      }
      recoWindow(state, state.anchor);
      queueCovers();
      if (state.cfg.theme) setupThemeRow(state.strip.parentElement, state.cfg);
      continueRestore(state);
      if (state.focusFirst) {
        state.focusFirst = false;
        const first = state.views[0];
        if (first && recoGroups[recoGroupIndex].states.indexOf(state) >= 0 && document.body.classList.contains('pt-reco') &&
            !document.getElementById('pt-reco-gate')) {
          focusEl(first);
          scrollWindowToCard(first, !document.body.classList.contains('pt-ready'));
        }
      }
    })
    .catch(function () {
      if (recoState.indexOf(state) === -1) return;
      state.loading = false;
      removeRecoSkeletons(state.strip);
      continueRestore(state, true);
      if (!state.strip.firstChild) {
        const err = document.createElement('p');
        err.className = 'pt-reco-err';
        err.textContent = 'Nepodařilo se načíst (zkontroluj klíč/síť).';
        state.strip.appendChild(err);
      }
    });
}

// ----- navigace v řadách -----
export function recoNavHorizontal(card: Card, dir: number) {
  const state = card.__ptState;
  const index = card.__ptIdx + dir;
  if (state.movies[index]) {
    const next = keepWindow(state, index);
    focusEl(next);
    scrollStripToCard(state.strip, next);
  }
  if (dir > 0 && state.movies.length - index <= 6) loadRecoPage(state);
}

export function recoNavVertical(card: Card, dir: number) {
  const rowEl = card.closest('.pt-reco-row');
  if (!rowEl) return;
  const target = dir > 0 ? rowEl.nextElementSibling : rowEl.previousElementSibling;
  if (!target) {
    if (dir > 0) {
      // z poslední řady dolů do další poloviny řad
      activateRecoGroup(recoGroupIndex + 1, false);
    } else if (recoGroupIndex > 0) {
      // z první řady nahoru zpět do předchozí poloviny
      activateRecoGroup(recoGroupIndex - 1, true);
    } else {
      // z úplně první řady nahoru zpět na přepínače
      const sw = recoSwitchEl();
      focusEl(sw || document.querySelector('input.video-search-phrase'));
      smoothScrollWindowTo(0, RECO_INSTANT);
    }
    return;
  }
  const strip = target.querySelector<Strip>('.pt-reco-strip');
  if (!strip) return;
  const cards = strip.querySelectorAll<Card>('.pt-reco-card');
  if (!cards.length) return;
  const rect = card.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  let best = cards[0];
  let bestDx = Infinity;
  for (let i = 0; i < cards.length; i++) {
    const r = cards[i].getBoundingClientRect();
    const dx = Math.abs(r.left + r.width / 2 - cx);
    if (dx < bestDx) { bestDx = dx; best = cards[i]; }
  }
  focusEl(best);
  scrollStripToCard(strip, best);
  scrollWindowToCard(best);
}
