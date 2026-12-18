import type { Video, Movie } from './types';
import { normTitle } from './titleParser';

const AVAIL_MIN_DURATION = 40 * 60;

export function currentYear() { return String(new Date().getFullYear()); }

// Normalizovaný název pro rozpoznání jazyka: slepené značky rozdělí
// („cztit" → „cz tit", „SKdab" → „sk dab", „CZtitulky", „ENsub"…),
// jinak by „Buddy (2026) … cztit.mp4" nevypadalo jako titulky.
function langNorm(title: string) {
  return normTitle(title).replace(/ (cz|cs|cze|sk|svk|en|eng)(tit|titl|titulky|titulkami|sub|subs|dab|dabing|dub) /g, ' $1 $2 ')
    .replace(/ (cz|cs|cze|sk|svk|en|eng)(tit|titl|titulky|titulkami|sub|subs|dab|dabing|dub) /g, ' $1 $2 ');
}

// Český dabing podle názvu videa: zmínka o dabingu (ne jen slovenském),
// nebo „CZ" bez titulků („Film 2008 CZ" = česky).
function hasCzDub(n: string) {
  const dub = / (dab|dabing|dabingem|dabovane|dub|dubbing) /.test(n);
  const cz = / (cz|cs|cze|cesky|czech|cestina) /.test(n);
  const sk = / (sk|svk|slovensky|slovak) /.test(n);
  const tit = / (tit|titulky|titulkami|titl|sub|subs|subtitles) /.test(n);
  return (dub && (cz || !sk)) || (cz && !tit);
}

// Je video verzí filmu? Letošní film: rok v názvu (jinak se plete se
// staršími filmy stejného jména). Starší film: rok v názvu, nebo název
// filmu a žádný jiný rok.
export function isMovieVersion(item: Video, m: Movie) {
  const re = new RegExp('(^|[^0-9])' + m.year + '([^0-9]|$)');
  if (re.test(item.title)) return true;
  if (!m.year || m.year === currentYear()) return false;
  const n = normTitle(item.title);
  if (/ (19|20)\d\d /.test(n)) return false;
  const a = normTitle(m.title);
  const b = m.orig ? normTitle(m.orig) : '';
  return (a.length > 2 && n.indexOf(a) !== -1) || (b.length > 2 && n.indexOf(b) !== -1);
}

export function isUsableVersion(item: Video) {
  if (item.duration !== null && item.duration !== undefined && item.duration < AVAIL_MIN_DURATION) return false;
  return !(item.rating < 0);
}

// Výslovně BEZ českého dabingu (vylučovací metoda – verze bez označení
// jazyka může dabing mít, např. „Super Mario Bros. ve filmu 2023 1080p"):
//   titulky bez zmínky o dabingu, jen slovenský dabing, nebo cizí
//   jazyk (EN) bez CZ.
function isNoCzDub(title: string) {
  const n = langNorm(title);
  const dub = / (dab|dabing|dabingem|dabovane|dub|dubbing) /.test(n);
  const cz = / (cz|cs|cze|cesky|czech|cestina) /.test(n);
  const sk = / (sk|svk|slovensky|slovak) /.test(n);
  const tit = / (tit|titulky|titulkami|titl|sub|subs|subtitles) /.test(n);
  const foreign = / (en|eng|english|orig|original) /.test(n);
  if (dub) return sk && !cz;
  return tit || (foreign && !cz);
}

// Začíná název videa názvem filmu (českým nebo originálním)? Odfiltruje
// pokračování/jiné filmy s podobným jménem („Návrat na zapomenutý
// ostrov" ≠ „Zapomenutý ostrov"); „Forgotten Island (Zapomenutý
// ostrov)" projde přes originální název.
function startsWithMovie(item: Video, m: Movie) {
  const n = normTitle(item.title);
  const a = normTitle(m.title);
  const b = m.orig ? normTitle(m.orig) : '';
  return (a.length > 2 && n.indexOf(a) === 0) || (b.length > 2 && n.indexOf(b) === 0);
}

// Relevantní výsledek = verze tohoto filmu:
//   letošní film: jen s jeho rokem v názvu (bez roku/jiný rok bývá
//     starší film stejného jména)
//   starší film: rok v názvu, nebo název videa začíná názvem filmu
//     a rok chybí / liší se max. o 1 (CZ vs. světová premiéra)
function isRelevantVersion(item: Video, m: Movie) {
  if (isMovieVersion(item, m)) return true;
  if (!m.year || m.year === currentYear() || !startsWithMovie(item, m)) return false;
  const years = normTitle(item.title).match(/ (19|20)\d\d /g);
  if (!years) return true;
  for (let i = 0; i < years.length; i++) {
    if (Math.abs(parseInt(years[i], 10) - parseInt(m.year, 10)) <= 1) return true;
  }
  return false;
}

// → {n: počet použitelných verzí, d: z nich ty, které CZ dabing mít
// můžou}. Nejdřív se vyfiltrují relevantní a použitelné verze (rok,
// délka, ne dislike), teprve u nich se zjišťuje dabing: „Bez dabingu"
// (d = 0) jen když jsou VŠECHNY výslovně bez něj.
export function evaluateVersions(items: Video[], m: Movie) {
  const res = { n: 0, d: 0 };
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!isUsableVersion(it) || !isRelevantVersion(it, m)) continue;
    res.n++;
    if (!isNoCzDub(it.title)) res.d++;
  }
  return res;
}

// Samotné „titulky“ bez uvedeného jazyka jsou až za výslovným CZ.
function subtitleBonus(n: string) {
  if (/ (cz|cze|cs|ceske|ceskymi|czech) (tit|titl|titulky|titulkami|sub|subs|subtitles) /.test(n) ||
      / (tit|titl|titulky|titulkami|sub|subs|subtitles) (cz|cze|cs|ceske|czech) /.test(n)) return 300;
  if (/ (en|eng|english|sk|svk|slovenske|anglicke) (tit|titl|titulky|titulkami|sub|subs|subtitles) /.test(n)) return 0;
  return / (tit|titl|titulky|titulkami) /.test(n) ? 200 : 0;
}

export function scoreVersion(item: Video, preferSubtitles = false) {
  const n = langNorm(item.title);
  // Rozlišení a hodnocení přidají nejvýš 75 bodů, nerozhodnou tedy o jazyku.
  let sc = preferSubtitles ? subtitleBonus(n) : 0;
  if (!sc && hasCzDub(n)) sc = 100;
  if (/ (2160p|4k|uhd) /.test(n)) sc += 25;
  else if (/ (1080p|1080|fhd|fullhd) /.test(n)) sc += 20;
  else if (/ (720p|hd) /.test(n)) sc += 10;
  sc += Math.min(Math.max(item.rating || 0, 0), 50);
  // nahrávka kamerou z kina / telesync – i s dabingem až na konec
  if (/ (cam|camrip|hdcam|ts|hdts|telesync|tc|telecine) /.test(n)) sc -= preferSubtitles ? 400 : 200;
  return sc;
}

// Oblíbená verze: stačí, aby to byl ten film – i bez roku v názvu
// (letošní), jen nesmí uvádět jiný rok. Dislike/CAM nevadí, vybral ji
// uživatel sám.
export function isFavoriteVersion(item: Video, m: Movie) {
  if (isMovieVersion(item, m)) return true;
  const n = normTitle(item.title);
  if (/ (19|20)\d\d /.test(n)) return false;
  const a = normTitle(m.title);
  const b = m.orig ? normTitle(m.orig) : '';
  return (a.length > 2 && n.indexOf(a) !== -1) || (b.length > 2 && n.indexOf(b) !== -1);
}
