import { isSeriesEpisode, titleKey, videoTitleQuery } from './titleParser';
import type { TmdbResult, WatchedFilm } from './types';

export function watchedFilms(history: { title: string; tmdbId?: number; series?: unknown }[]) {
  const films: WatchedFilm[] = [];
  for (const item of history) {
    if (item.series || !item.title || isSeriesEpisode(item.title)) continue;
    const { title, year } = videoTitleQuery(item.title);
    if (!title && !item.tmdbId) continue;
    if (films.some(f => item.tmdbId && f.id ? item.tmdbId === f.id : title && title === f.title && year === f.year)) continue;
    films.push({ id: item.tmdbId, title, year });
  }
  return films;
}

export const familyGenres = [10751, 16, 14, 878, 12];

function watched(movie: TmdbResult, history: WatchedFilm[]) {
  const year = movie.release_date?.slice(0, 4);
  const title = titleKey(movie.title || '');
  const orig = titleKey(movie.original_title || '');
  return history.some(f => {
    if (f.id) return movie.id === f.id;
    if (f.year && year && f.year !== year) return false;
    const key = titleKey(f.title);
    return key && (key === title || key === orig);
  });
}

// Z každého zdroje jeden film za kolo. Discover už dostal žánrové filtry,
// podobné filmy z TMDB je potřeba ověřit jednotlivě.
export function mixSuggestions(related: TmdbResult[][], history: WatchedFilm[], adult: boolean, discover: TmdbResult[] = []) {
  const today = new Date().toISOString().slice(0, 10);
  const seen: Record<number, boolean> = {};
  const out: TmdbResult[] = [];
  const lists = related.concat([discover]);
  const offsets = lists.map(() => 0);
  let progress = true;
  while (progress && out.length < 20) {
    progress = false;
    for (let i = 0; i < lists.length && out.length < 20; i++) {
      const list = lists[i];
      while (offsets[i] < list.length) {
        const m = list[offsets[i]++];
        if (seen[m.id] || !m.poster_path || !m.title || m.adult || !m.release_date || m.release_date > today) continue;
        const genres = m.genre_ids || [];
        if (!adult && (genres.indexOf(27) >= 0 || (i < related.length && !genres.some(g => familyGenres.indexOf(g) >= 0)))) continue;
        if (watched(m, history)) continue;
        seen[m.id] = true;
        // Při návratu stačí malý výřez odpovědi bez popisů filmů.
        const { id, title, original_title, original_language, poster_path, backdrop_path, release_date, vote_average } = m;
        out.push({ id, title, original_title, original_language, poster_path, backdrop_path, release_date, vote_average });
        progress = true;
        break;
      }
    }
  }
  return out;
}
