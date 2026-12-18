// ----- nejlepší verze ve výsledcích hledání -----
// Při hledání z posteru se uloží kontext filmu (název, rok). Stránka
// hledání pak vybere verzi, kterou by člověk pustil (jazyk podle režimu →
// kvalita → lajky, s kontrolou roku, délky a penalizací CAM), naklonuje
// ji jako první kartu (červený rámeček) a fokus jde rovnou na ni –
// OK, OK a hraje. Ostatní výsledky zůstávají pod ní.
// Verze v oblíbených má přednost před výpočtem (ruční korekce: stačí
// dát srdíčko lepší verzi). Kopie má vlastní srdíčko – zrcadlo
// srdíčka originálu, klik se přeposílá originálu (syncBestHeart).
const SEARCH_CTX_KEY = 'pt-search-ctx';
const SEARCH_CTX_TTL = 30 * 60 * 1000;

export function saveSearchContext(m: import('../../domain/types').Movie, query = m.title, english?: string, auto = false, missed?: string) {
  try {
    sessionStorage.setItem(SEARCH_CTX_KEY, JSON.stringify({
      query, english, auto, missed, aliases: english && english !== m.orig ? [english] : undefined,
      id: m.id, title: m.title, orig: m.orig, year: m.year, language: m.language, t: Date.now(),
    }));
  } catch (e) {}
}

export function searchPhrase() {
  try {
    return decodeURIComponent(location.pathname.replace(/^\/hledej\//, '')).replace(/\/$/, '');
  } catch (e) { return ''; }
}

export function readSearchContext() {
  try {
    const c = JSON.parse(sessionStorage.getItem(SEARCH_CTX_KEY) || 'null');
    if (!c || Date.now() - c.t > SEARCH_CTX_TTL) return null;
    return searchPhrase() === (c.query || c.title) ? c : null;
  } catch (e) { return null; }
}
