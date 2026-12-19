import { normTitle, videoTitleQuery } from './titleParser';
import type { Movie, RowConfig, TmdbResult } from './types';

export type Show = Pick<Movie, 'id' | 'title' | 'orig'>;
export interface Episode { season: number; episode: number }
export interface Season { season_number: number; episode_count: number; air_date?: string }
export interface EpisodeDetail {
  episode_number: number;
  vote_average?: number;
  still_path?: string;
  name?: string;
  overview?: string;
  runtime?: number;
  air_date?: string;
}
export interface SeriesDetail extends TmdbResult {
  seasons: Season[];
  genres?: { name: string }[];
  overview?: string;
  tagline?: string;
}
export interface EpisodeRef extends Episode { show: TmdbResult }
export interface EpisodeSearch extends EpisodeRef { queries: string[]; runtime?: number }
interface HistoryVideo {
  title: string;
  series?: EpisodeRef;
  t: number;
  position?: number;
  duration?: number;
  finished?: boolean;
}
export type Progress = Record<string, Episode & Pick<HistoryVideo, 't' | 'position' | 'duration' | 'finished'>>;

const marker = / (?:s ?(\d{1,2}) ?e ?(\d{1,3})|(\d{1,2}) ?x ?(\d{1,3})|(\d{1,2}) serie (\d{1,3}) (?:dil|epizoda))(?= )/;

export function episodeNumber(title: string): Episode | null {
  const match = marker.exec(normTitle(title));
  if (!match) return null;
  return { season: +(match[1] || match[3] || match[5]), episode: +(match[2] || match[4] || match[6]) };
}

export function matchesEpisode(title: string, show: Show, ep: Episode) {
  const found = episodeNumber(title);
  if (!found || found.season !== ep.season || found.episode !== ep.episode) return false;
  const text = normTitle(title);
  if (/ (trailer|ukazka|upoutavka|teaser|bonus) /.test(text)) return false;
  const prefix = text.slice(0, text.search(marker)).trim();
  const cleaned = videoTitleQuery(prefix).title;
  const names = [normTitle(show.title).trim(), normTitle(show.orig).trim()].filter(Boolean);
  if (names.length === 2 && names[0] !== names[1]) {
    names.push(names[0] + ' ' + names[1], names[1] + ' ' + names[0]);
  }
  return names.some(name => name === prefix || name === cleaned);
}

function pad(n: number) { return (n < 10 ? '0' : '') + n; }
export function episodeCode(ep: Episode) {
  return 'S' + pad(ep.season) + 'E' + pad(ep.episode);
}

export function episodeQueries(show: Show, ep: Episode, adult: boolean) {
  const titles = [show.title];
  if (show.orig && normTitle(show.orig) !== normTitle(show.title)) titles.push(show.orig);
  if (adult) titles.reverse();
  const queries = [];
  for (const code of [episodeCode(ep), ep.season + 'x' + ep.episode]) {
    for (const title of titles) queries.push(title + ' ' + code);
  }
  return queries;
}

export function progressFor(show: Show, history: HistoryVideo[], saved: Progress = {}) {
  const progress: Progress = Object.assign({}, saved);
  for (const item of history) {
    const ep = item.series || episodeNumber(item.title);
    if (!ep || (item.series ? item.series.show.id !== show.id : !matchesEpisode(item.title, show, ep))) continue;
    const key = episodeCode(ep);
    const { position, duration, finished, t } = item;
    if (!progress[key] || progress[key].t < t) {
      progress[key] = { season: ep.season, episode: ep.episode, position, duration, finished, t };
    }
  }
  return progress;
}

export function nextEpisode(seasons: Season[], progress: Progress): Episode {
  const first = { season: seasons[0].season_number, episode: 1 };
  let latest;
  for (const code of Object.keys(progress)) {
    const item = progress[code];
    if ((!latest || item.t > latest.t) && seasons.some(s => s.season_number === item.season)) latest = item;
  }
  if (!latest) return first;
  if (latest.finished) {
    for (const s of seasons) {
      if (s.season_number < latest.season) continue;
      const start = s.season_number === latest.season ? latest.episode + 1 : 1;
      for (let i = start; i <= s.episode_count; i++) {
        const ep = { season: s.season_number, episode: i };
        if (!progress[episodeCode(ep)]?.finished) return ep;
      }
    }
  }
  return { season: latest.season, episode: latest.episode };
}

// Posuzujeme jen úvod viditelný na TV. Seriál ve více žánrech zůstane
// dohledatelný v každém z nich, opakovaný poster ale odsouváme doprava.
export function seriesOrder() {
  const visible: Record<number, boolean> = {};
  const leading: Record<number, boolean> = {};
  return (results: TmdbResult[], cfg: Pick<RowConfig, 'priorityIds' | 'wide'>) => {
    const list = results.filter(m => m.poster_path && (!cfg.wide || m.backdrop_path));
    const priority = cfg.priorityIds || [];
    const ranked = priority.map(id => list.find(m => m.id === id)).filter((m): m is TmdbResult => !!m)
      .concat(list.filter(m => priority.indexOf(m.id) < 0));
    const fresh = ranked.filter(m => !visible[m.id]);
    // Stejná normalizace jako u hledání epizod. Samotné nelatinkové
    // názvy nedokážeme spolehlivě spárovat s výsledky prehrajto.cz.
    const searchable = (m: TmdbResult) => normTitle(m.name).trim() || normTitle(m.original_name).trim();
    const ordered = fresh.filter(searchable).concat(fresh.filter(m => !searchable(m)),
      ranked.filter(m => visible[m.id] && !leading[m.id]), ranked.filter(m => leading[m.id]));
    if (ordered.length) leading[ordered[0].id] = true;
    for (const m of ordered.slice(0, cfg.wide ? 4 : 8)) visible[m.id] = true;
    return ordered;
  };
}
