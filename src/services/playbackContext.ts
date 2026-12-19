import { matchesEpisode, type EpisodeRef } from '../domain/series';
import { matchTitle } from '../domain/versionScoring';
import type { Movie } from '../domain/types';

const KEY = 'pt-playback';
export function rememberOriginalLanguage(movie: Movie, series?: EpisodeRef) {
  const language = movie.language;
  if (!language && !movie.id) return;
  document.addEventListener('click', event => {
    const target = event.target as Element;
    const link = target.closest<HTMLAnchorElement>('a.video--link');
    if (!link || target.closest('.video-favorite')) return;
    const title = link.querySelector('.video__title')?.textContent || link.title;
    if (series ? !matchesEpisode(title, movie, series) : !matchTitle(title, movie)) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ path: link.pathname, id: series ? undefined : movie.id, series, language, t: Date.now() }));
    } catch (e) {}
  }, true);
}

export function playbackContext(): { id?: number; language?: string; series?: EpisodeRef } | undefined {
  try {
    const data = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (data && data.path === location.pathname && Date.now() - data.t < 1800000) return data;
  } catch (e) {}
}

export function originalLanguage() {
  return playbackContext()?.language || '';
}
