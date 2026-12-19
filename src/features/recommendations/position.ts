import type { EpisodeRef } from '../../domain/series';
import { adultMode } from '../../core/profile';
import type { Position } from '../../domain/types';
import { catalog, recoState, type Card } from './state';

// ----- poslední pozice v doporučeních -----
// Po výběru posteru se hledaná stránka načítá celá znovu, takže BACK
// zahodí stav doporučení. Pozice (skupina/řada/karta + náhodné starty
// promíchaných řad) se proto ukládá do localStorage a při návratu na
// stránku se doporučení samo otevře na stejném místě.
const RECO_POS_KEY = 'tizenprehrajto.recoPos';
const RECO_POS_TTL = 6 * 60 * 60 * 1000;

export function saveRecoPos(card: Card, selected?: EpisodeRef) {
  const strip = card.parentElement;
  const rowEl = card.closest('.pt-reco-row');
  const groupEl = card.closest('.pt-reco-group');
  const rows = document.getElementById('pt-reco-rows');
  if (!strip || !rowEl || !groupEl || !rows) return;
  const bases = [];
  for (let i = 0; i < recoState.length; i++) bases.push(recoState[i].base);
  try {
    localStorage.setItem(RECO_POS_KEY, JSON.stringify({
      g: Array.prototype.indexOf.call(rows.children, groupEl),
      r: Array.prototype.indexOf.call(groupEl.children, rowEl),
      c: typeof card.__ptIdx === 'number' ? card.__ptIdx : Array.prototype.indexOf.call(strip.children, card),
      adult: adultMode,
      series: selected ? { query: catalog.seriesQuery, selected, row: card.__ptState.cfg.title } : undefined,
      personal: card.__ptState.personal,
      bases: bases,
      t: Date.now(),
    }));
  } catch (e) {}
}

function validIndex(n: unknown) {
  return typeof n === 'number' && n >= 0 && n === Math.floor(n) && isFinite(n);
}

export function readRecoPos(): Position | null {
  try {
    const pos = JSON.parse(localStorage.getItem(RECO_POS_KEY) || 'null');
    if (!pos || !validIndex(pos.g) || !validIndex(pos.r) || !validIndex(pos.c) ||
        pos.c >= 10000 || !validIndex(pos.t) || Date.now() - pos.t > RECO_POS_TTL) return null;
    if (pos.series && (typeof pos.series.query !== 'string' || !validIndex(pos.series.selected?.show?.id) ||
        !validIndex(pos.series.selected.season) || !validIndex(pos.series.selected.episode))) return null;
    // Po změně režimu ve výsledcích se vrátíme do nové nabídky od začátku.
    if (!!pos.adult !== adultMode) return { g: 0, r: 0, c: 0, bases: [], t: pos.t };
    return pos;
  } catch (e) { return null; }
}

// stránka načtená přes Zpět/Vpřed (náš BACK volá history.back())
export function isBackNavigation() {
  try {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    if (nav && nav.type) return nav.type === 'back_forward';
  } catch (e) {}
  try { return !!(performance.navigation && performance.navigation.type === 2); } catch (e2) { return false; }
}

export function clearRecoPos() {
  try { localStorage.removeItem(RECO_POS_KEY); } catch (e) {}
}
