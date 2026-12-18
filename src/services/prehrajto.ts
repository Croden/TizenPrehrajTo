import type { Video } from '../domain/types';
export interface RequestError extends Error { blocked?: boolean; status?: number }

// ----- výsledky hledání na prehrajto -----
// Stáhne a rozparsuje stránku /hledej/<dotaz> (stejný origin) →
// [{title, href}]. Základ pro badge dostupnosti i další funkce.
export function fetchSearchResults(query: string) {
  return fetch('/hledej/' + encodeURIComponent(query), { credentials: 'same-origin' })
    .then(function (res) {
      if (res.status === 429) {
        const tooMany: RequestError = new Error('search 429');
        tooMany.blocked = true;
        tooMany.status = 429;
        throw tooMany;
      }
      if (!res.ok) throw new Error('search ' + res.status);
      return res.text();
    })
    .then(function (html) {
      // Skutečně prázdné hledání má kontejner výsledků (jen bez videí).
      // Stránka úplně bez něj = web hledání omezil (příliš mnoho
      // dotazů) – to není „nedostupné", výsledek se nesmí uložit.
      if (html.indexOf('snippet-videoListing-videoListingWrapper') === -1) {
        const err: RequestError = new Error('search blocked');
        err.blocked = true;
        throw err;
      }
      return parseSearchResults(html);
    });
}

// Parsuje se textově (regex), ne přes DOMParser – stránka hledání má
// ~300–400 kB a na TV by stavění celého DOMu kvůli pár názvům bylo
// zbytečně drahé.
export function decodeEntities(str: string) {
  return str
    .replace(/&#(\d+);/g, function (_m, n) { return String.fromCharCode(parseInt(n, 10)); })
    .replace(/&#x([0-9a-f]+);/gi, function (_m, n) { return String.fromCharCode(parseInt(n, 16)); })
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

export function parseSearchResults(html: string): Video[] {
  const at = html.indexOf('snippet-videoListing-videoListingWrapper');
  const part = at >= 0 ? html.slice(at) : html;
  const linkRe = /<a\s[^>]*class="[^"]*\bvideo--link\b[^"]*"[^>]*>/g;
  const hits = [];
  let m;
  while ((m = linkRe.exec(part))) hits.push({ tag: m[0], index: m.index });
  const items = [];
  for (let i = 0; i < hits.length; i++) {
    // nadpis hledat jen v úseku do dalšího odkazu
    // Několik náhledů ve vysokém rozlišení posouvá štítky až za 7 kB.
    const start = hits[i].index;
    const end = i + 1 < hits.length ? hits[i + 1].index : part.indexOf('</a>', start);
    const chunk = part.slice(start, end >= 0 ? end : start + 32000);
    const h = chunk.match(/class="[^"]*\bvideo__title\b[^"]*"[^>]*>([^<]*)/);
    const attrTitle = (hits[i].tag.match(/\stitle="([^"]*)"/) || [])[1] || '';
    const href = (hits[i].tag.match(/\shref="([^"]*)"/) || [])[1] || '';
    items.push({
      title: decodeEntities(h && h[1].trim() ? h[1] : attrTitle).replace(/\s+/g, ' ').trim(),
      href: decodeEntities(href),
      duration: parseDuration(chunk),
      bytes: parseBytes(chunk),
      rating: parseRating(chunk),
    });
  }
  return items;
}

// délka videa v sekundách ze štítku "01:32:46" / "45:10"; null = neznámá
function parseDuration(chunk: string) {
  const m = chunk.match(/video__tag--time[^>]*>\s*([0-9:]+)\s*</);
  if (!m) return null;
  const parts = m[1].split(':');
  let sec = 0;
  for (let i = 0; i < parts.length; i++) sec = sec * 60 + (parseInt(parts[i], 10) || 0);
  return sec;
}

// hodnocení videa (lajky, záporné = převaha dislike); bez štítku 0.
// Záporná podoba štítku zatím nebyla vidět (anonymně se neukazuje),
// proto se bere číslo se znaménkem a „dislike" v bloku jako záporné.
function parseRating(chunk: string) {
  const at = chunk.indexOf('video__tag--likes');
  if (at === -1) return 0;
  let end = chunk.indexOf('video__tag--size', at);
  if (end === -1) end = chunk.indexOf('video__play', at);
  const block = chunk.slice(at, end === -1 ? at + 1500 : end);
  const text = block.replace(/<[^>]*>/g, ' ');
  const m = text.match(/[-\u2212]?\s*\d+/);
  if (!m) return 0;
  let n = parseInt(m[0].replace(/[\s\u2212]/g, function (c) { return c === '\u2212' ? '-' : ''; }), 10) || 0;
  if (n > 0 && /dislike/i.test(block)) n = -n;
  return n;
}

function parseBytes(chunk: string) {
  const size = /video__tag--size[^>]*>\s*([0-9]+(?:[.,][0-9]+)?)(?:\s|&nbsp;)*(GB|MB|GiB|MiB)/i.exec(chunk);
  if (!size) return undefined;
  const unit = /i/i.test(size[2]) ? 1024 : 1000;
  return parseFloat(size[1].replace(',', '.')) * Math.pow(unit, /^g/i.test(size[2]) ? 3 : 2);
}
