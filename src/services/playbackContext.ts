import { matchTitle } from '../domain/versionScoring';
import type { Movie } from '../domain/types';

const KEY = 'pt-playback';
export function rememberOriginalLanguage(movie: Movie) {
  const language = movie.language;
  if (!language) return;
  document.addEventListener('click', event => {
    const target = event.target as Element;
    const link = target.closest<HTMLAnchorElement>('a.video--link');
    if (!link || target.closest('.video-favorite')) return;
    const title = link.querySelector('.video__title')?.textContent || link.title;
    if (!matchTitle(title, movie)) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ path: link.pathname, language, t: Date.now() }));
    } catch (e) {}
  }, true);
}

export function originalLanguage() {
  try {
    const data = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (data && data.path === location.pathname && Date.now() - data.t < 1800000) return data.language;
  } catch (e) {}
  return '';
}
