import type { TmdbResult } from './types';

export function normTitle(str?: string) {
  let s = String(str || '').toLowerCase();
  if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ' ' + s.replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, '') + ' ';
}
const METADATA = / (cz|cze|cs|sk|svk|en|eng|dabing|dab|titulky|tit|cztit|cztitulky|czsub|czsubs|sktit|czdab|czdabin|czdabing|czen|czsk|skcz|kinorip|skdab|cesky dabing|ceske titulky|s ceskymi titulky|cesky|1080p?|720p|2160p|480p|4k|uhd|fhd|hd|hdr|hdrip|webrip|webdl|web dl|web rip|blu ray|bluray|brrip|dvdrip|x264|x265|h264|hevc|mkv|avi|mp4|cam|camrip|extended|remaster|director s cut|dolby vision|dual|multi|bez dabingu|bez titulku|original)(?= )/;
const SERIES_CUT = / (s\d{1,2}(?: ?e\d{1,3})?|e\d{1,3}|\d{1,2}x\d{1,3}|(?:serie|season|dil|dily|epizoda|epizody|ep) ?\d{1,3}|\d{1,3} (?:dil|serie|epizoda)) /;

export function isSeriesEpisode(name: string) {
  return SERIES_CUT.test(normTitle(name));
}

// Rok v závorkách má přednost. První slovo může být samotný název
// (1917, 2001), další číslo jeho součástí (Blade Runner 2049).
function parseTitle(name: string) {
  const s = normTitle(name);
  const explicit = /[(\[]\s*((?:19|20)\d\d)\s*[)\]]/.exec(name);
  const years = / ((?:19|20)\d\d)(?= )/g;
  let year = null;
  let end = s.length;
  let match;
  while ((match = years.exec(s))) {
    if (!match.index || (explicit && match[1] !== explicit[1])) continue;
    if (!explicit && +match[1] > new Date().getFullYear() + 1) continue;
    year = match[1];
    end = match.index;
  }
  const episode = SERIES_CUT.exec(s);
  if (episode && episode.index) end = Math.min(end, episode.index);
  // Hledáme až za prvním slovem, aby „Český sen“ zůstal celý.
  const start = s.indexOf(' ', 1);
  const noise = METADATA.exec(s.slice(start));
  if (noise) end = Math.min(end, start + noise.index);
  return { title: s.slice(0, end).trim(), year };
}

export const cleanMovieQuery = parseTitle;
export const videoTitleQuery = parseTitle;

const ROMAN: Record<string, string> = { ii:'2', iii:'3', iv:'4', v:'5', vi:'6', vii:'7', viii:'8', ix:'9', x:'10' };
export function titleKey(title: string) {
  return normTitle(title).trim()
    .replace(/ (ii|iii|iv|vi|vii|viii|ix)(?= |$)/g, (_, n) => ' ' + ROMAN[n])
    .replace(/ (v|x)$/, (_, n) => ' ' + ROMAN[n]);
}

// dotazy od nejpřesnějšího: celý název, pak bez posledních slov
// („avengers endgame encore" → „avengers endgame", „sam doma 1" →
// „sam doma"); na jedno slovo jen když se ubírá číslo
export function videoQueryCandidates(title: string) {
  const words = title.split(' ');
  const out = [title];
  for (let d = 1; d <= 2 && words.length - d >= 1; d++) {
    const rest = words.slice(0, words.length - d);
    const dropped = words.slice(words.length - d);
    if (rest.length < 2 && !/^\d+$/.test(dropped.join(''))) break;
    out.push(rest.join(' '));
  }
  return out;
}

// shoda názvu (český i originální, film i seriál); přednost rok, pak
// počet hlasů
export function pickTitleMatch(list: TmdbResult[], query: string, year?: string | null) {
  const want = normTitle(query);
  let best = null;
  let bestScore = -1;
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (m.media_type && m.media_type !== 'movie' && m.media_type !== 'tv') continue;
    if (!m.backdrop_path && !m.poster_path) continue;
    if (normTitle(m.title || m.name) !== want &&
        normTitle(m.original_title || m.original_name) !== want) continue;
    const y = (m.release_date || m.first_air_date || '').slice(0, 4);
    const score = (year && y === year ? 1e9 : 0) + (m.vote_count || 0);
    if (score > bestScore) { best = m; bestScore = score; }
  }
  return best;
}
