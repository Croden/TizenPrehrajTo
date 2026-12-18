import { persistentMap } from '../core/storage';
import { normTitle } from '../domain/titleParser';
import type { Movie } from '../domain/types';
import { englishTitle } from './tmdb';

const names = persistentMap<{ title: string; t: number }>('tizenprehrajto.englishTitles', 400);
export const flushTitles = names.flush;
const pending: Record<number, Promise<string> | undefined> = {};

// Prázdný řetězec znamená jeden společný dotaz, undefined dosud neznámý překlad.
function distinct(movie: Movie, title: string) {
  return normTitle(movie.title) === normTitle(title) ? '' : title;
}

export function knownEnglish(movie: Movie) {
  if (movie.language === 'en' && movie.orig) return distinct(movie, movie.orig);
  if (!movie.id || !movie.language) return '';
  const saved = names.get(String(movie.id));
  if (saved && Date.now() - saved.t < 30 * 86400000) return distinct(movie, saved.title);
  return undefined;
}

// Detail v angličtině potřebují jen neanglické originály. Kontrola dostupnosti
// a stisk OK nad stejným filmem sdílejí jeden rozpracovaný dotaz.
export function resolveEnglish(movie: Movie): Promise<string> {
  const known = knownEnglish(movie);
  if (known !== undefined) return Promise.resolve(known);
  const id = movie.id;
  const running = pending[id];
  if (running) return running;
  const request = new Promise<string>((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('TMDB timeout')), 1800);
    englishTitle(id).then(title => {
      clearTimeout(timeout);
      names.set(String(id), { title, t: Date.now() });
      resolve(distinct(movie, title));
    }, err => { clearTimeout(timeout); reject(err); });
  });
  pending[id] = request;
  const clear = () => { delete pending[id]; };
  request.then(clear, clear);
  return request;
}
