import { isVisible, openDialog, pageType } from './dom';
import { ensureInWindow, scrollStripToCard, windowScrollY } from './scroll';

// ------------------------------------------------------------------
// Fokusová navigace (šipky nahoru/dolů)
// ------------------------------------------------------------------
const FOCUS_SELECTORS: Record<string, string> = {
  home: 'input.video-search-phrase, .header__links a[href="#login"]',
  favorites: 'input.video-search-phrase, a.pt-switch, span.pt-reco-return, .pt-filter-group a, .pt-filter-group button, a.pt-hist-card, a.video--link, .pagination a, #pt-reco-gate input, #pt-reco-gate button, .pt-reco-card, .pt-season-active, .pt-episode:enabled',
  search: 'input.video-search-phrase, .button--filters, #snippet-videoListing-videoListingWrapper a.video--link, .pagination a',
  other: 'main a[href], main button, main input:not([type=hidden]), .header__links a, input.video-search-phrase',
};

function focusables() {
  const dialog = openDialog();
  const root = dialog || document;
  const selector = dialog
    ? 'a[href], button, input:not([type=hidden])'
    : FOCUS_SELECTORS[pageType()] || FOCUS_SELECTORS.other;
  const list: { el: Element; rect: DOMRect }[] = [];
  const nodes = root.querySelectorAll(selector);
  for (let i = 0; i < nodes.length; i++) {
    const rect = nodes[i].getBoundingClientRect();
    if (isVisible(nodes[i], rect)) list.push({ el: nodes[i], rect });
  }
  // řadit podle vizuální pozice, DOM pořadí jí nemusí odpovídat;
  // prvky s téměř stejnou výškou brát jako jeden řádek
  list.sort(function (a, b) {
    const ra = a.rect;
    const rb = b.rect;
    const dy = ra.top - rb.top;
    if (Math.abs(dy) < 10) return ra.left - rb.left;
    return dy;
  });
  return list;
}

export function focusEl(node: Node | null, instant = false) {
  const el = node as HTMLElement;
  if (!el) return;
  // položky našeptávače žijí ve fixed boxu – tam ať scrolluje prohlížeč
  if (el.closest && el.closest('#pt-suggest')) {
    el.focus();
    return;
  }
  // nativní scroll při focus() (preventScroll na TV nefunguje) vrátit
  // zpět a posunout plynule vlastní animací
  const sx = window.pageXOffset || 0;
  const sy = windowScrollY();
  // vodorovně posuvné řady: doporučení a naposledy přehrávané
  const parent = el.parentElement;
  const strip = parent && parent.classList &&
    (parent.classList.contains('pt-reco-strip') || parent.classList.contains('pt-history-row')) ? parent : null;
  const sl = strip ? strip.scrollLeft : 0;
  try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  if (windowScrollY() !== sy || (window.pageXOffset || 0) !== sx) window.scrollTo(sx, sy);
  if (strip && strip.scrollLeft !== sl) strip.scrollLeft = sl;
  if (strip && strip.classList.contains('pt-history-row')) scrollStripToCard(strip, el, instant);
  // karty doporučení si posun okna řídí samy (řada vždy na střed)
  if (!strip || strip.classList.contains('pt-history-row')) ensureInWindow(el, instant);
}

// Srdíčko „přidat do oblíbených" u karty videa (renderuje ho web,
// jen po přihlášení). Fokusuje se šipkou dolů z videa.
export function favControlFor(videoLink: Element | null) {
  if (!videoLink || !videoLink.closest) return null;
  const wrap = videoLink.closest('.video-wrapper') || videoLink.parentElement;
  if (!wrap) return null;
  let fav = wrap.querySelector<HTMLElement>('.video-favorite button, .video-favorite a, .video-favorite input');
  if (!fav) {
    fav = wrap.querySelector<HTMLElement>('.video-favorite');
    if (fav && fav.tabIndex < 0) fav.setAttribute('tabindex', '-1');
  }
  return fav && isVisible(fav) ? fav : null;
}

// Je-li fokus na srdíčku, vrátí odkaz videa, ke kterému patří
export function ownerVideoLink(el: Element) {
  if (!el || !el.closest || !el.closest('.video-favorite')) return null;
  const wrap = el.closest('.video-wrapper');
  return el.closest('a.video--link') ||
    (wrap && wrap.querySelector('a.video--link'));
}

function indexOfFocus(list: { el: Element }[], el: Element) {
  for (let i = 0; i < list.length; i++) if (list[i].el === el) return i;
  return -1;
}

export function moveFocus(dir: number) {
  const list = focusables();
  if (!list.length) return;
  const cur = document.activeElement || document.body;
  // doleva/doprava přepíná vždy mezi videi – ze srdíčka se vychází
  // z pozice jeho videa
  const owner = ownerVideoLink(cur);
  const idx = indexOfFocus(list, owner || cur);
  let next;
  if (idx === -1) {
    next = list[0];
  } else {
    next = list[Math.max(0, Math.min(list.length - 1, idx + dir))];
  }
  focusEl(next.el);
}

// Skok o řádek nahoru/dolů: nejbližší řádek v daném směru, v něm
// prvek nejblíž aktuálnímu sloupci.
export function moveFocusRow(dir: number, origin?: Element | null) {
  const list = focusables();
  if (!list.length) return;
  let cur = origin || document.activeElement || document.body;
  const owner = ownerVideoLink(cur);
  const index = indexOfFocus(list, owner || cur);
  if (owner) {
    // ze srdíčka: nahoru zpět na video, dolů pokračuje grid od videa
    if (dir < 0) {
      focusEl(owner);
      return;
    }
    cur = owner;
  } else if (index === -1) {
    focusEl(list[0].el);
    return;
  } else if (dir > 0 && cur.classList && cur.classList.contains('video--link')) {
    // z videa dolů nejdřív na jeho srdíčko (pokud existuje)
    const fav = favControlFor(cur);
    if (fav) {
      focusEl(fav);
      return;
    }
  }
  const cr = index >= 0 ? list[index].rect : cur.getBoundingClientRect();
  const cx = cr.left + cr.width / 2;
  const cy = cr.top + cr.height / 2;
  const ROW_TOLERANCE = 30;

  const candidates = [];
  let minDy = Infinity;
  for (let i = 0; i < list.length; i++) {
    if (i === index) continue;
    const r = list[i].rect;
    const y = r.top + r.height / 2;
    if (dir > 0 ? y <= cy + ROW_TOLERANCE : y >= cy - ROW_TOLERANCE) continue;
    const dy = Math.abs(y - cy);
    candidates.push({ el: list[i].el, dy: dy, dx: Math.abs(r.left + r.width / 2 - cx) });
    if (dy < minDy) minDy = dy;
  }
  if (!candidates.length) return;

  let best = null;
  for (let j = 0; j < candidates.length; j++) {
    const c = candidates[j];
    if (c.dy > minDy + ROW_TOLERANCE) continue;
    if (!best || c.dx < best.dx) best = c;
  }
  if (best) {
    focusEl(best.el);
    // I z předvyplněného hledání stačí k přechodu na přepínač jedno stisknutí.
    const input = best.el;
    if (input instanceof HTMLInputElement && input.classList.contains('video-search-phrase') && input.selectionStart !== null) {
      if (document.getElementById('pt-language-switch')) input.select();
      else input.setSelectionRange(input.value.length, input.value.length);
    }
  }
}
