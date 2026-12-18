import { persistentMap } from '../core/storage';
import { mixSuggestions, watchedFilms } from '../domain/personal';
import { pickTitleMatch } from '../domain/titleParser';
import type { PersonalSelection, RowConfig, TmdbResult, WatchedFilm } from '../domain/types';
import { favoriteTitles } from './favorites';
import { searchTmdb, tmdbFetch } from './tmdb';

const ids = persistentMap<{ id: number; t: number }>('tizenprehrajto.movieIds', 60);

function resolveId(film: WatchedFilm) {
  if (film.id) return Promise.resolve(film.id);
  const key = (film.year || '') + '|' + film.title;
  const cached = ids.get(key);
  if (cached && Date.now() - cached.t < 7 * 86400000) return Promise.resolve(cached.id);
  return searchTmdb('movie', film.title, film.year).then(data => {
    const m = pickTitleMatch(data.results || [], film.title, film.year);
    const id = m && (!film.year || m.release_date?.slice(0, 4) === film.year) ? m.id : 0;
    ids.set(key, { id, t: Date.now() });
    return id;
  });
}

function relatedFilms(history: WatchedFilm[]) {
  const seeds = history.slice(0, 2);
  for (const title of favoriteTitles().slice(0, 20)) {
    const film = watchedFilms([{ title }])[0];
    if (film && !history.some(w => w.title === film.title && (!film.year || !w.year || film.year === w.year))) {
      seeds.push(film);
      break;
    }
  }
  // Volitelné zdroje nesmí zdržet celou řadu. Na další stránky už stačí Discover.
  if (!seeds.length) return Promise.resolve<TmdbResult[][]>([]);
  const lists: TmdbResult[][] = seeds.map(() => []);
  const requested: Record<number, boolean> = {};
  return new Promise<TmdbResult[][]>(resolve => {
    let done = false;
    const finish = () => {
      done = true;
      clearTimeout(timer);
      resolve(lists);
    };
    const timer = setTimeout(finish, 1800);
    Promise.all(seeds.map((film, i) => resolveId(film).then(id => {
      if (done || !id) return;
      film.id = id;
      if (requested[id]) return;
      requested[id] = true;
      return tmdbFetch({ path: '/movie/' + id + '/recommendations', params: '' }, 1)
        .then(data => { if (!done) lists[i] = data.results || []; });
    }).catch(() => {}))).then(finish);
  });
}

export function personalPage(selection: PersonalSelection, config: RowConfig, page: number, first: boolean, adult: boolean) {
  if (first && selection.firstPage) return Promise.resolve(selection.firstPage);
  const related = first ? relatedFilms(selection.watched) : Promise.resolve([]);
  const discovery = tmdbFetch(config, page).catch(() => null);
  return Promise.all([related, discovery]).then(([lists, data]) => {
    const results = mixSuggestions(lists, selection.watched, adult, data?.results);
    if (!data && !results.length) throw new Error('Doporučení nejsou dostupná');
    const result = { results, total_pages: data?.total_pages || page };
    if (first && results.length && page <= result.total_pages) selection.firstPage = result;
    return result;
  });
}
