import type { RequestError } from './prehrajto';
import { normTitle } from '../domain/titleParser';
import { allRecoCards } from '../features/recommendations/state';
import { decodeEntities, parseSearchResults } from './prehrajto';
import { scrapeAcquire, scrapeLog } from './rateLimiter';

// ----- filmy v oblíbených -----
// Stáhnou se všechny stránky oblíbených (stránka 1 + odkazy ze
// stránkování, BFS, max. FAV_MAX_PAGES) a názvy videí se porovnají
// s filmem: název (český nebo originální) musí být v názvu videa jako
// celá slova, a pokud video uvádí rok, musí sedět. Seznam se drží
// v localStorage (srdíčka hned po návratu), při každém otevření
// doporučení se na pozadí obnoví.
const FAV_CACHE_KEY = 'tizenprehrajto.favTitles';
const FAV_TIME_KEY = 'tizenprehrajto.favTitlesAt';
// odkazy na videa v oblíbených – hledání z posteru dá oblíbenou verzi
// na první místo (ruční „korekce" nejlepší verze)
const FAV_HREF_KEY = 'tizenprehrajto.favHrefs';
const FAV_TTL = 6 * 60 * 60 * 1000; // obnova seznamu nejvýš jednou za 6 h
const FAV_MAX_PAGES = 15;
let favTitles: string[] | null = null; // normalizované názvy videí v oblíbených
let favHrefs: string[] | null = null; // normalizované odkazy videí v oblíbených
let favLoading = false;

function favLoadCache() {
  if (favTitles) return favTitles;
  try { favTitles = JSON.parse(localStorage.getItem(FAV_CACHE_KEY) || 'null') || null; } catch (e) { favTitles = null; }
  return favTitles;
}

function favHrefsLoad() {
  if (favHrefs) return favHrefs;
  try { favHrefs = JSON.parse(localStorage.getItem(FAV_HREF_KEY) || 'null') || null; } catch (e) { favHrefs = null; }
  if (favHrefs) {
    for (let i = 0; i < favHrefs.length; i++) favHrefs[i] = normHref(favHrefs[i]);
  }
  return favHrefs;
}

// odkaz videa bez domény, dotazu, kotvy a koncového lomítka
function normHref(href: string | null) {
  return String(href || '').replace(/^[a-z]+:\/\/[^\/]+/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '');
}

export function isFavoriteHref(href: string) {
  const list = favHrefsLoad();
  return !!list && !!href && list.indexOf(normHref(href)) !== -1;
}

function saveFavCache() {
  try {
    localStorage.setItem(FAV_CACHE_KEY, JSON.stringify(favTitles || []));
    localStorage.setItem(FAV_HREF_KEY, JSON.stringify(favHrefs || []));
  } catch (e) {}
}

// Srdíčko přepnuté na TV – seznam oblíbených se upraví hned (jinak by
// to mod věděl až po obnově seznamu, nejdřív za FAV_TTL)
export function noteFavoriteToggle(link: Element | null, liked: boolean) {
  if (!link || !link.getAttribute) return;
  const href = normHref(link.getAttribute('href'));
  if (!href) return;
  const wrap = (link.closest && link.closest('.video-wrapper')) || link;
  const item = parseSearchResults(wrap.outerHTML)[0];
  const title = item && item.title ? normTitle(item.title) : '';
  favLoadCache();
  favHrefsLoad();
  if (!favTitles) favTitles = [];
  if (!favHrefs) favHrefs = [];
  const hi = favHrefs.indexOf(href);
  const ti = title ? favTitles.indexOf(title) : -1;
  if (liked) {
    if (hi === -1) favHrefs.push(href);
    if (title && ti === -1) favTitles.push(title);
  } else {
    if (hi !== -1) favHrefs.splice(hi, 1);
    if (ti !== -1) favTitles.splice(ti, 1);
  }
  saveFavCache();
  scrapeLog('oblíbené ' + (liked ? '+' : '−') + ' ' + href);
}

function isFavoriteMovie(m: import('../domain/types').Movie) {
  const list = favLoadCache();
  if (!list || !list.length || !m) return false;
  const names = [normTitle(m.title)];
  if (m.orig && normTitle(m.orig) !== names[0]) names.push(normTitle(m.orig));
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    let hit = false;
    for (let j = 0; j < names.length; j++) {
      if (names[j].length > 2 && v.indexOf(names[j]) !== -1) { hit = true; break; }
    }
    if (!hit) continue;
    // uvádí-li video rok, musí to být rok filmu (Shrek ≠ Shrek 2 2004)
    const years = v.match(/ (19|20)\d\d /g);
    if (!years || !m.year) return true;
    for (let k = 0; k < years.length; k++) {
      if (years[k].replace(/ /g, '') === m.year) return true;
    }
  }
  return false;
}

export function markFavoriteCard(card: import('../features/recommendations/state').Card) {
  if (!card.__ptMovie) return;
  card.classList.toggle('pt-reco-card--fav', isFavoriteMovie(card.__ptMovie));
}

function markAllFavoriteCards() {
  const cards = allRecoCards();
  for (let i = 0; i < cards.length; i++) markFavoriteCard(cards[i]);
}

// odkazy ze stránkování oblíbených v HTML stránky
function favPageLinks(html: string) {
  const out = [];
  const re = /class="[^"]*\bpagination\b[^"]*"/g;
  let m;
  while ((m = re.exec(html))) {
    let end = html.indexOf('</ul>', m.index);
    const nav = html.indexOf('</nav>', m.index);
    if (end === -1 || (nav !== -1 && nav < end)) end = nav;
    const block = html.slice(m.index, end === -1 ? m.index + 5000 : end);
    const hre = /href="([^"#]+)"/g;
    let h;
    while ((h = hre.exec(block))) {
      const href = decodeEntities(h[1]);
      if (href.indexOf('/oblibena-videa') !== -1 && out.indexOf(href) === -1) out.push(href);
    }
  }
  return out;
}

export function loadFavorites() {
  if (favLoading) return;
  let at = 0;
  try { at = parseInt(localStorage.getItem(FAV_TIME_KEY) || '0', 10) || 0; } catch (e) {}
  if (favLoadCache() && favHrefsLoad() && Date.now() - at < FAV_TTL) return;
  favLoading = true;
  let queue = ['/oblibena-videa/'];
  const seen: Record<string, boolean> = {};
  const titles: string[] = [];
  const hrefs: string[] = [];
  function collect(items: import('../domain/types').Video[]) {
    for (let ci = 0; ci < items.length; ci++) {
      titles.push(normTitle(items[ci].title));
      const h = normHref(items[ci].href);
      if (h && hrefs.indexOf(h) === -1) hrefs.push(h);
    }
  }
  let fetched = 0;
  // stránka 1 oblíbených je většinou právě otevřená – vzít ji z DOM
  // a neutrácet za ni dotaz
  if (location.pathname.indexOf('/oblibena-videa') === 0 && !location.search) {
    const own = document.documentElement.outerHTML;
    collect(parseSearchResults(own));
    seen['/oblibena-videa/'] = true;
    queue = favPageLinks(own);
  }
  function next() {
    let url: string | null = null;
    while (queue.length && !url) {
      const u = queue.shift();
      if (u && !seen[u]) url = u;
    }
    if (!url || fetched >= FAV_MAX_PAGES) {
      favLoading = false;
      favTitles = titles;
      favHrefs = hrefs;
      saveFavCache();
      try { localStorage.setItem(FAV_TIME_KEY, String(Date.now())); } catch (e) {}
      markAllFavoriteCards();
      return;
    }
    seen[url] = true;
    // přes limiter až když nic jiného nečeká (srdíčka nejsou kritická)
    scrapeAcquire(function (done) {
      fetched++;
      fetch(url, { credentials: 'same-origin' })
        .then(function (res) {
          if (res.status === 429) {
            const tooMany: RequestError = new Error('fav 429');
            tooMany.blocked = true;
            throw tooMany;
          }
          // nepřihlášený → web přesměruje pryč z oblíbených
          if (!res.ok || (res.url && res.url.indexOf('/oblibena-videa') === -1)) throw new Error('fav');
          return res.text();
        })
        .then(function (html) {
          done(200);
          collect(parseSearchResults(html));
          const links = favPageLinks(html);
          for (let j = 0; j < links.length; j++) {
            if (!seen[links[j]]) queue.push(links[j]);
          }
          next();
        })
        .catch(function (err) {
          done(err && err.blocked ? 429 : 0);
          if (err && err.blocked) {
            // 429: stránku zkusit znovu po pauze limiteru
            fetched--;
            delete seen[url];
            queue.unshift(url);
            next();
            return;
          }
          // jiná chyba hned na první stránce → nechat starou cache
          if (fetched === 1) { favLoading = false; return; }
          next();
        });
    }, 'idle');
  }
  next();
}
