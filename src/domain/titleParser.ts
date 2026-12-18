import type { TmdbResult } from './types';

export function normTitle(str?: string) {
  let s = String(str || '').toLowerCase();
  if (s.normalize) s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return ' ' + s.replace(/[^a-z0-9]+/g, ' ').replace(/^\s+|\s+$/g, '') + ' ';
}
const MOVIE_QUERY_NOISE = /(^| )(cz|sk|en|eng|dabing|dab|titulky|tit|cztit|cztitulky|czsub|czsubs|sktit|czdab|skdab|cesky|ceske|cele|cely|film|1080p|720p|2160p|480p|4k|uhd|fhd|hd|hdrip|webrip|webdl|web|bluray|brrip|dvdrip|x264|x265|h264|hevc)(?= |$)/g;

// „Shrek 2 (2004) CZ dabing 1080p" → {title: 'shrek 2', year: '2004'}
export function cleanMovieQuery(q: string) {
  let s = normTitle(q);
  let year = null;
  const ym = / (19\d{2}|20\d{2}) /.exec(s);
  if (ym && s.replace(ym[0], ' ').replace(/\s+/g, '') !== '') {
    year = ym[1];
    s = s.replace(ym[0], ' ');
  }
  s = s.replace(MOVIE_QUERY_NOISE, ' ').replace(MOVIE_QUERY_NOISE, ' ');
  return { title: s.replace(/\s+/g, ' ').replace(/^ | $/g, ''), year: year };
}
// řez u označení dílu seriálu (S01E05, 1x05, serie, díl…)
const SERIES_CUT = /(^| )(s\d{1,2}(e\d{1,3})?|e\d{1,3}|\d{1,2}x\d{1,3}|serie|season|dil|dily|epizoda|epizody|ep)(?= |$)/;

// název videa → {title, year}: před rokem, před dílem seriálu a do
// prvního „šumu" (cz, dabing, 1080p…) – za ním bývá jen kvalita
// a přezdívka uploadera.
//   „Sám doma 1 (1990) - CZ Dabing. Top2026" → sam doma 1 | 1990
//   „#Avengers_Endgame_Encore_(2026)_CZ_DABING" → avengers endgame encore | 2026
export function videoTitleQuery(name: string) {
  let s = normTitle(name);
  let year = null;
  const ym = / (19\d{2}|20\d{2}) /.exec(s);
  if (ym && ym.index > 0) {
    year = ym[1];
    s = s.slice(0, ym.index + 1);
  }
  const sm = SERIES_CUT.exec(s);
  if (sm && sm.index > 0) s = s.slice(0, sm.index + 1);
  MOVIE_QUERY_NOISE.lastIndex = 0;
  const nm = MOVIE_QUERY_NOISE.exec(s);
  MOVIE_QUERY_NOISE.lastIndex = 0;
  if (nm && nm.index > 0) s = s.slice(0, nm.index + 1);
  return { title: s.replace(/\s+/g, ' ').replace(/^ | $/g, ''), year: year };
}

export function isSeriesEpisode(name: string) {
  return SERIES_CUT.test(normTitle(name));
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
