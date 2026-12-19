import { isVisible } from '../core/dom';
import { activateRecoSwitch, openReco } from './recommendations/index';
import { clearRecoPos } from './recommendations/position';

// ------------------------------------------------------------------
// Přihlášená lišta – nechat jen info o premiu ("premium 32 dní"),
// schovat "Můj účet" a "Odhlásit se". Selektory neznáme předem,
// proto se řídí textem/odkazem položek.
// ------------------------------------------------------------------
export function tidyAccountBar() {
  const items = document.querySelectorAll<HTMLElement>('.header__links li');
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const text = (item.textContent || '').toLowerCase();
    // premium i položky bez textu (ikonová tlačítka) – zůstal by prázdný box
    if (text.indexOf('premium') !== -1 || /\d+\s*dn/.test(text) ||
        !text.replace(/\s+/g, '')) {
      item.style.display = 'none';
      continue;
    }
    const a = item.querySelector('a, button');
    const href = a ? (a.getAttribute('href') || '') : '';
    if (/odhl|logout|sign-?out|profil|ucet|\u00fa\u010det/.test(text + ' ' + href)) {
      item.style.display = 'none';
    }
  }
  // tlačítko "Prodloužit" schovat, text s počtem dní premia nechat
  const links = document.querySelectorAll<HTMLElement>('.header a, .header button, .top-bar a, .top-bar button');
  for (let j = 0; j < links.length; j++) {
    const t = (links[j].textContent || '').trim().toLowerCase();
    if (/prodlou/.test(t) && !/\d+\s*dn/.test(t)) links[j].style.display = 'none';
  }
  // zůstal by prázdný box (ul má padding + background) – schovat celé ul,
  // pokud v něm nezbyla žádná viditelná položka
  const lists = document.querySelectorAll<HTMLElement>('.header__links');
  for (let k = 0; k < lists.length; k++) {
    const kids = lists[k].children;
    let anyVisible = false;
    for (let m = 0; m < kids.length; m++) {
      if ((kids[m] as HTMLElement).style.display !== 'none') { anyVisible = true; break; }
    }
    lists[k].style.display = anyVisible ? '' : 'none';
  }
  hideEmptyHeaderBoxes();
}

// Po schování textu (premium, účet…) zůstávaly v hlavičce prázdné
// boxy – rodič s pozadím/rámečkem a paddingem. Schová se každý
// viditelný prvek hlavičky, který má vlastní pozadí nebo rámeček,
// ale žádný viditelný text ani ovládací prvek.
function hasPaintedBox(cs: CSSStyleDeclaration) {
  const bg = cs.backgroundColor;
  if (bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg)) return true;
  if (cs.backgroundImage && cs.backgroundImage !== 'none') return true;
  const sides = ['top', 'right', 'bottom', 'left'];
  for (let i = 0; i < sides.length; i++) {
    if (parseFloat(cs.getPropertyValue('border-' + sides[i] + '-width')) > 0 &&
        cs.getPropertyValue('border-' + sides[i] + '-style') !== 'none') return true;
  }
  return false;
}

function hasVisibleContent(el: Element) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
  let n;
  while ((n = walker.nextNode())) {
    if (!/\S/.test(n.nodeValue || '')) continue;
    const p = n.parentElement;
    if (!p || p.nodeType !== 1 || getComputedStyle(p).visibility === 'hidden') continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rr = range.getBoundingClientRect();
    if (rr.width > 0 && rr.height > 0) return true;
  }
  const ctrls = el.querySelectorAll('input:not([type=hidden]), select, textarea, video');
  for (let i = 0; i < ctrls.length; i++) {
    if (isVisible(ctrls[i])) return true;
  }
  return false;
}

function hideEmptyHeaderBoxes() {
  const header = document.querySelector('.header');
  if (!header) return;
  const input = document.querySelector('input.video-search-phrase');
  const switchRow = header.querySelector('.pt-switch-row');
  const all = header.querySelectorAll<HTMLElement>('*');
  for (let i = 0; i < all.length; i++) {
    const el = all[i];
    if ('ownerSVGElement' in el || el.tagName.toLowerCase() === 'svg') continue;
    if (el.style.display === 'none') continue;
    if (input && (el === input || el.contains(input) || input.contains(el))) continue;
    if (switchRow && (el.contains(switchRow) || switchRow.contains(el))) continue;
    if (el.closest('#pt-suggest, #pt-profile-switch, #pt-language-switch')) continue;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || !hasPaintedBox(cs)) continue;
    if (!hasVisibleContent(el)) el.style.display = 'none';
  }
}

// ------------------------------------------------------------------
// Oblíbená videa – schovat boční panel s menu, nechat jen mřížku
// videí přes celou šířku. Panel nemá známý selektor, proto se od
// videí stoupá k <main> a schovává se vše, co videa neobsahuje.
// ------------------------------------------------------------------
export function tidyFavoritesLayout() {
  const link = document.querySelector('a.video--link');
  if (!link) return false;
  const wrapper = (link.closest && link.closest('.video-wrapper')) || link;
  const main = document.querySelector('main') || document.body;
  if (!main.contains(wrapper)) return true;
  if (wrapper.parentElement) wrapper.parentElement.classList.add('pt-fav-grid');
  let el = wrapper.parentElement;
  while (el && el !== main && el !== document.body) {
    if (!el.parentElement) break;
    const sibs = el.parentElement.children;
    for (let i = 0; i < sibs.length; i++) {
      const sib = sibs[i] as HTMLElement;
      if (sib === el) continue;
      if (sib.querySelector('a.video--link') || sib.querySelector('input.video-search-phrase') ||
          sib.querySelector('.pagination-item') ||
          (sib.classList && sib.classList.contains('pagination')) ||
          sib.id === 'pt-reco' || sib.querySelector('#pt-reco') ||
          sib.id === 'pt-history') continue;
      sib.style.display = 'none';
    }
    el.style.width = '100%';
    el.style.maxWidth = 'none';
    el = el.parentElement;
  }
  return true;
}

// ------------------------------------------------------------------
// Přepínač Oblíbená videa ⇄ Právě sledovaná. Odkaz na "právě sledované
// uživateli" se zjistí z bočního menu (na TV je schované) a cesta se
// uloží, aby šla cílová stránka poznat i po přechodu.
// ------------------------------------------------------------------
function watchedPath() {
  try {
    const stored = sessionStorage.getItem('pt-watched-path');
    if (stored) return stored;
  } catch (e) { /* bez sessionStorage */ }
  const links = document.querySelectorAll<HTMLElement>('a[href^="/"]');
  for (let i = 0; i < links.length; i++) {
    if (links[i].classList.contains('pt-switch')) continue;
    if (/pr[áa]v[ěe]\s+sledovan/i.test(links[i].textContent || '')) {
      const path = links[i].getAttribute('href');
      if (!path) continue;
      try { sessionStorage.setItem('pt-watched-path', path); } catch (e) {}
      return path;
    }
  }
  return null;
}

function makeSwitch(label: string, href: string | null) {
  // aktivní stránka je span – nedá se fokusovat ani otevřít
  const el = document.createElement(href ? 'a' : 'span');
  el.className = 'pt-switch' + (href ? '' : ' pt-switch--active');
  if (href) el.setAttribute('href', href);
  el.textContent = label;
  return el;
}

export function addSwitchButton() {
  if (document.querySelector('.pt-switch-row')) return;
  const header = document.querySelector('.header');
  if (!header) return;
  const onFavorites = location.pathname.indexOf('/oblibena-videa') === 0;
  const row = document.createElement('div');
  row.className = 'pt-switch-row';
  row.appendChild(makeSwitch('Oblíbená videa', onFavorites ? null : '/oblibena-videa/'));
  const wp = onFavorites ? watchedPath() : null;
  if (!onFavorites) {
    row.appendChild(makeSwitch('Právě sledované uživateli', null));
  } else if (wp) {
    row.appendChild(makeSwitch('Právě sledované uživateli', wp));
  }
  const reco = makeSwitch('Filmy', '#filmy');
  reco.classList.add('pt-reco-switch');
  reco.addEventListener('click', function (ev) {
    ev.preventDefault();
    clearRecoPos(); // manuální přepnutí = vždy od začátku
    openReco();
  });
  row.appendChild(reco);
  const series = makeSwitch('Seriály', '#serialy');
  series.classList.add('pt-series-switch');
  series.addEventListener('click', ev => {
    ev.preventDefault();
    clearRecoPos();
    openReco(undefined, '');
  });
  row.appendChild(series);
  header.appendChild(row);
  if (document.body.classList.contains('pt-reco')) activateRecoSwitch();
}

// Srdíčko „přidat do oblíbených" (web ho kreslí přes thumbnail)
// přesunout do řádku štítků pod thumbnailem, úplně doprava.
// Background a zaoblení se kopíruje ze štítku s délkou videa.
// Srdíčka web dokresluje (a po kliknutí mění) průběžně, volá se
// proto opakovaně po změně DOM.
export function placeFavorites() {
  const links = document.querySelectorAll<HTMLElement>('a.video--link');
  for (let i = 0; i < links.length; i++) {
    const wrap = (links[i].closest && links[i].closest('.video-wrapper')) || links[i];
    const fav = wrap.querySelector<HTMLElement>('.video-favorite:not(.pt-fav-tag)');
    if (!fav) continue;
    const header = links[i].querySelector('.video__header');
    if (!header) continue;
    fav.classList.add('pt-fav-tag');
    header.appendChild(fav);
    const ref = header.querySelector('.video__tag--time') ||
              header.querySelector('.video__tag');
    if (ref) {
      const cs = getComputedStyle(ref);
      fav.style.background = cs.backgroundColor;
      fav.style.borderRadius = cs.borderRadius;
      fav.style.color = cs.color;
      fav.style.fontSize = cs.fontSize;
      fav.style.padding = cs.padding;
    }
  }
}

// Tlačítka filtru doby ("24 hodin", "7 dní", "14 dní") na právě
// sledovaných přesunout doprava na řádek přepínače. Jejich původní
// kontejner (s nadpisem "nejsledovanější za…") zůstává schovaný.
export function moveTimeFilters() {
  if (location.pathname.indexOf('/oblibena-videa') === 0) return;
  const row = document.querySelector('.pt-switch-row');
  if (!row) return;
  let group = row.querySelector('.pt-filter-group');
  if (group && group.children.length >= 3) return;
  const nodes = document.querySelectorAll<HTMLElement>('main a, main button, main label, main span, main strong');
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    if (el.classList.contains('pt-filter')) continue;
    if (el.closest && el.closest('.pt-filter-group')) continue;
    const t = (el.textContent || '').trim();
    if (!/^(24\s*hodin|7\s*dn[íi]|14\s*dn[íi])$/i.test(t)) continue;
    if (el.querySelector && el.querySelector('a, button, span, strong')) continue;
    if (!group) {
      group = document.createElement('div');
      group.className = 'pt-filter-group';
      row.appendChild(group);
    }
    el.classList.add('pt-filter');
    group.appendChild(el);
  }
  if (group) markActiveFilter(group);
}

// Zvýraznit aktivní filtr: podle třídy od webu, shody URL, aktivní
// bývá i prvek, který není odkaz; jinak výchozí = první (24 hodin)
function markActiveFilter(group: Element) {
  const btns = group.querySelectorAll('.pt-filter');
  let active = null;
  for (let i = 0; i < btns.length; i++) {
    const b = btns[i];
    b.classList.remove('pt-filter--active');
    if (/(^|\s)(active|is-active|selected|current)(\s|$)/.test(b.className)) {
      active = b;
    } else if (b.tagName !== 'A' && b.tagName !== 'BUTTON') {
      if (!active) active = b;
    } else if (b.getAttribute('href')) {
      try {
        const u = new URL(b.getAttribute('href')!, location.href);
        if (u.pathname === location.pathname && u.search === location.search && location.search) {
          active = b;
        }
      } catch (e) { /* neplatné URL */ }
    }
  }
  if (!active && !location.search && btns.length) active = btns[0];
  if (active) active.classList.add('pt-filter--active');
}

// Info o premiu zarovnat na pravou hranu vyhledávacího pole –
// měří se vnitřní odkaz (vizuální box s rámečkem), ne jen text
export function alignPremiumToSearch() {
  const input = document.querySelector('input.video-search-phrase');
  const links = document.querySelector<HTMLElement>('.header__links');
  if (!input || !links) return;
  let item = null;
  const lis = links.querySelectorAll('li');
  for (let i = 0; i < lis.length; i++) {
    if (isVisible(lis[i])) { item = lis[i]; break; }
  }
  const box = item ? (item.querySelector('a, button') || item) : links;
  const r = box.getBoundingClientRect();
  const ir = (document.getElementById('pt-profile-switch') || input).getBoundingClientRect();
  if (!r.width || !ir.width) return;
  const d = Math.round(r.right - ir.right);
  if (d) {
    links.style.marginRight =
      ((parseFloat(getComputedStyle(links).marginRight) || 0) + d) + 'px';
  }
}

// Paginaci zarovnat s hranami mřížky videí (karty mají 0.5rem
// margin, takže začínají kousek od kraje kontejneru). Volá se
// opakovaně po změně DOM – po srovnání jsou korekce nulové.
export function alignPagination() {
  const grid = document.querySelector('.pt-fav-grid, .video-listing');
  const pag = document.querySelector<HTMLElement>('.pagination');
  if (!grid || !pag || !isVisible(pag)) return;
  const first = grid.querySelector('.video-wrapper') || grid.firstElementChild;
  if (!first) return;
  const g = grid.getBoundingClientRect();
  const left = first.getBoundingClientRect().left;
  const inset = left - g.left;
  const p = pag.getBoundingClientRect();
  if (!p.width) return;
  const dl = Math.round(left - p.left);
  if (dl) {
    pag.style.marginLeft =
      ((parseFloat(getComputedStyle(pag).marginLeft) || 0) + dl) + 'px';
  }
  const dr = Math.round(p.right - (g.right - inset));
  if (dr) {
    pag.style.marginRight =
      ((parseFloat(getComputedStyle(pag).marginRight) || 0) + dr) + 'px';
  }
}
