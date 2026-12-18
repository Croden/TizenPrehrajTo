import { IS_WEBOS } from './platform';

// ----- plynulý scroll -----
// Staré Tizen Chromium neumí scroll-behavior ani scrollTo/scrollIntoView
// s options – posun se proto animuje ručně (requestAnimationFrame,
// ease-out). Nový cíl během animace plynule navazuje z aktuální pozice
// (držení šipky = souvislý pohyb, žádné skoky).
const SCROLL_MS = 260;
// LG webOS je pomalejší – v doporučeních se posun mezi postery
// neanimuje, řada i okno rovnou skočí
export const RECO_INSTANT = IS_WEBOS;
const raf = window.requestAnimationFrame || window.webkitRequestAnimationFrame ||
  function (cb) { return setTimeout(cb, 16); };
const cancelRaf = window.cancelAnimationFrame || window.webkitCancelAnimationFrame ||
  function (id) { clearTimeout(id); };

function easeOutCubic(t: number) { const u = 1 - t; return 1 - u * u * u; }

// holder = {raf, target}; target je cílová hodnota běžící animace
function tweenScroll(holder: ScrollState, from: number, to: number, set: (v: number) => void, ms: number) {
  if (holder.raf) cancelRaf(holder.raf);
  holder.raf = 0;
  if (!ms || Math.abs(to - from) < 2) {
    holder.target = null;
    set(to);
    return;
  }
  holder.target = to;
  const start = Date.now();
  function frame() {
    const t = Math.min(1, (Date.now() - start) / ms);
    set(from + (to - from) * easeOutCubic(t));
    if (t < 1) {
      holder.raf = raf(frame);
    } else {
      holder.raf = 0;
      holder.target = null;
    }
  }
  holder.raf = raf(frame);
}

interface ScrollState { raf: number; target: number | null }
const winScroll: ScrollState = { raf: 0, target: null };

export function windowScrollY() {
  return window.pageYOffset || document.documentElement.scrollTop || 0;
}

function viewportHeight() {
  return window.innerHeight || document.documentElement.clientHeight;
}

export function smoothScrollWindowTo(y: number, instant: boolean) {
  const de = document.documentElement;
  const max = Math.max(de.scrollHeight, document.body ? document.body.scrollHeight : 0) - viewportHeight();
  y = Math.round(Math.max(0, Math.min(Math.max(0, max), y)));
  const x = window.pageXOffset || 0;
  tweenScroll(winScroll, windowScrollY(), y, function (v) {
    window.scrollTo(x, Math.round(v));
  }, instant ? 0 : SCROLL_MS);
}

// vycentrovat prvek svisle do okna
function centerInWindow(el: Element, instant: boolean) {
  const r = el.getBoundingClientRect();
  smoothScrollWindowTo(r.top + windowScrollY() + r.height / 2 - viewportHeight() / 2, instant);
}

// posunout jen pokud prvek není celý pohodlně vidět
export function ensureInWindow(el: Element, instant: boolean) {
  const r = el.getBoundingClientRect();
  const margin = 60;
  if (r.top < margin || r.bottom > viewportHeight() - margin) centerInWindow(el, instant);
}

// staré Tizen Chromium neumí spolehlivě scrollIntoView s options,
// proto se posun okna i řady počítá ručně a animuje (tweenScroll)
export function scrollWindowToCard(card: HTMLElement, instant = false) {
  // první řada první skupiny: stránka úplně nahoře (vidět přepínače
  // a vyhledávání), jinak řadu na střed
  const rowEl = card.closest('.pt-reco-row');
  const groupEl = card.closest('.pt-reco-group');
  if (rowEl && groupEl && groupEl.parentElement && groupEl === groupEl.parentElement.firstElementChild &&
      rowEl === groupEl.firstElementChild) {
    smoothScrollWindowTo(0, instant || RECO_INSTANT);
    return;
  }
  centerInWindow(card, instant || RECO_INSTANT);
}

// vodorovný posun řady; počítá s cílem právě běžící animace, takže
// rychlé opakované stisky na sebe plynule navazují
export function scrollStripToCard(strip: HTMLElement, card: HTMLElement, instant = false) {
  const holder = strip.__ptScroll || (strip.__ptScroll = { raf: 0, target: null });
  const cur = strip.scrollLeft;
  const view = holder.target !== null ? holder.target : cur;
  const sr = strip.getBoundingClientRect();
  const cr = card.getBoundingClientRect();
  const left = cr.left - sr.left + cur; // pozice karty v obsahu řady
  const right = left + cr.width;
  let to = view;
  if (right > view + sr.width - 10) {
    to = right - sr.width + 120;
  } else if (left < view + 10) {
    to = left - 120;
  }
  to = Math.round(Math.max(0, Math.min(strip.scrollWidth - strip.clientWidth, to)));
  if (to === view && !instant) return;
  if (RECO_INSTANT && strip.classList.contains('pt-reco-strip')) instant = true;
  tweenScroll(holder, cur, to, function (v) { strip.scrollLeft = v; }, instant ? 0 : SCROLL_MS);
}
