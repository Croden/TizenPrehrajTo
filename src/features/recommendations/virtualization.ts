import { bindCard } from './card';
import { unregister, type Row } from './state';

const SIDE = 16;
const SLACK = 6;

// Odpojené kotvy při posunu rovnou předáme novým filmům. Fokusovaná karta
// uvnitř průniku obou oken zůstává na místě i během načítání další stránky.
export function recoWindow(row: Row, center: number) {
  const n = row.movies.length;
  if (!n) return;
  center = Math.max(0, Math.min(n - 1, center));
  row.anchor = center;
  if (!row.stride && row.hi > row.lo) {
    row.stride = row.views[row.lo + 1].getBoundingClientRect().left -
      row.views[row.lo].getBoundingClientRect().left;
  }
  const lo = Math.max(0, center - SIDE);
  const hi = Math.min(n - 1, center + SIDE);
  if (lo === row.lo && hi === row.hi) return;
  const pool = [];
  for (let i = row.lo; i <= row.hi; i++) {
    if (i >= lo && i <= hi) continue;
    const card = row.views[i];
    unregister(card);
    row.strip.removeChild(card);
    delete row.views[i];
    pool.push(card);
  }
  let next = null;
  for (let i = hi; i >= lo; i--) {
    if (!row.views[i]) {
      row.views[i] = bindCard(row, i, pool.pop());
      row.strip.insertBefore(row.views[i], next);
    }
    next = row.views[i];
  }
  row.lo = lo;
  row.hi = hi;
  if (lo > 0 && !row.spacer) {
    row.spacer = document.createElement('span');
    row.spacer.className = 'pt-reco-spacer';
    row.strip.insertBefore(row.spacer, row.strip.firstChild);
  }
  if (row.spacer) row.spacer.style.width = lo * row.stride + 'px';
}

export function keepWindow(row: Row, index: number) {
  if (!row.views[index] || (row.lo > 0 && index - row.lo < SLACK) ||
      (row.hi < row.movies.length - 1 && row.hi - index < SLACK)) {
    recoWindow(row, index);
  } else row.anchor = index;
  return row.views[index];
}

// Na starém Chromiu atribut loading="lazy" nefunguje. Přednačteme sousední
// řadu a malou rezervu po stranách. Scroll myší obslouží stejná funkce.
export function loadCovers(row: Row) {
  if (!row.movies.length) return;
  const radius = row.cfg.wide ? 5 : 10;
  const first = Math.max(row.lo, row.anchor - radius);
  const last = Math.min(row.hi, row.anchor + radius);
  for (let i = first; i <= last; i++) {
    const img = row.views[i].querySelector('img');
    if (img && !img.hasAttribute('src')) img.src = row.movies[i].cover;
  }
}
