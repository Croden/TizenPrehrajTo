import { adultMode } from '../core/profile';
import { episodeCode, type EpisodeRef, type Progress } from '../domain/series';
import type { TmdbResult } from '../domain/types';

interface SeriesRecord { show: TmdbResult; progress: Progress }

function key() {
  return 'tizenprehrajto.series' + (adultMode ? '.adult' : '');
}

// Běžná historie má jen 20 videí. U seriálů ponecháme i starší díly.
export function recentSeries(): SeriesRecord[] {
  try {
    const rows = JSON.parse(localStorage.getItem(key()) || '[]');
    return Array.isArray(rows) ? rows.filter(item => item?.show?.id && item.progress) : [];
  } catch { return []; }
}

export function episodeProgress(ref: EpisodeRef) {
  return recentSeries().find(item => item.show.id === ref.show.id)?.progress[episodeCode(ref)];
}

export function saveEpisode(ref: EpisodeRef, video: {t: number; position?: number; duration?: number; finished?: boolean}) {
  const list = recentSeries();
  const { show, season, episode } = ref;
  const { position, duration, finished, t } = video;
  const progress = list.find(entry => entry.show.id === show.id)?.progress || {};
  progress[episodeCode(ref)] = { season, episode, position, duration, finished, t };
  const rows = list.filter(entry => entry.show.id !== show.id);
  rows.unshift({ show, progress });
  try { localStorage.setItem(key(), JSON.stringify(rows.slice(0, 30))); } catch { /* zbývá historie videí */ }
}
