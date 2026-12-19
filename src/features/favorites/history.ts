import type { EpisodeRef } from '../../domain/series';
import { episodeProgress, saveEpisode } from '../../services/seriesHistory';
import { playbackContext } from '../../services/playbackContext';
import { adultMode } from '../../core/profile';

interface HistoryItem {
  href: string;
  tmdbId?: number;
  series?: EpisodeRef;
  title: string;
  thumb: string;
  t: number;
  position?: number;
  duration?: number;
  finished?: boolean;
}

const HISTORY_MAX = 20;
function historyKey() {
  return adultMode ? 'tizenprehrajto.history.adult' : 'tizenprehrajto.history';
}

export function readHistory(): HistoryItem[] {
  try {
    const list = JSON.parse(localStorage.getItem(historyKey()) || '[]');
    return Array.isArray(list) ? list.filter(item => item && typeof item.href === 'string') : [];
  } catch (e) { return []; }
}

let restart: (() => void) | null = null;
export function restartVideo() {
  if (restart) restart();
}

export function followPlayback(video: HTMLVideoElement, notify: (message: string) => void) {
  const title = document.querySelector('h1.title span, h1.title');
  const old = readHistory().filter(entry => entry.href === location.pathname)[0];
  const context = playbackContext();
  const series = context?.series || old?.series;
  const episode = series && episodeProgress(series);
  const resume = episode && (!old || episode.t > old.t) ? episode : old;
  const entry: HistoryItem = {
    href: location.pathname,
    tmdbId: context?.id || old?.tmdbId,
    series,
    title: (title?.querySelector('span')?.textContent || title?.textContent || document.title || '').replace(/\s+/g, ' ').trim(),
    thumb: document.querySelector('meta[property="og:image"]')?.getAttribute('content') || '',
    t: Date.now(),
    position: resume?.position, duration: resume?.duration, finished: resume?.finished,
  };
  let playing = !video.paused;
  let restored = false;
  let saved = 0;
  function restore() {
    if (restored || !isFinite(video.duration) || !video.duration) return;
    const pos = entry.position || 0;
    if (!entry.finished && pos >= 20 && pos < video.duration * .95 &&
        (!entry.duration || Math.abs(entry.duration - video.duration) < 60)) {
      try { video.currentTime = pos - 5; } catch { return; }
      notify('Pokračuji v přehrávání    ↑ Pustit od začátku');
    }
    restored = true;
  }
  function save() {
    if (!playing) return;
    if (restored && isFinite(video.duration) && video.duration > 0) {
      entry.duration = Math.round(video.duration);
      entry.position = Math.floor(video.currentTime);
      entry.finished = video.ended || video.currentTime >= video.duration * .95;
    }
    entry.t = saved = Date.now();
    const list = readHistory().filter(item => item.href !== entry.href);
    list.unshift(entry);
    if (entry.series) saveEpisode(entry.series, entry);
    try { localStorage.setItem(historyKey(), JSON.stringify(list.slice(0, HISTORY_MAX))); } catch (e) {}
  }
  restart = () => {
    if (!video.duration || !isFinite(video.duration)) return;
    video.currentTime = 0;
    restored = true;
    save();
    notify('Přehrávání od začátku');
  };
  video.addEventListener('loadedmetadata', restore);
  video.addEventListener('durationchange', restore);
  video.addEventListener('play', () => { playing = true; restore(); save(); });
  video.addEventListener('timeupdate', () => {
    if (!video.paused && Date.now() - saved >= 15000) save();
  });
  video.addEventListener('pause', save);
  video.addEventListener('ended', save);
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  restore();
  if (playing) save();
}

export function refreshHistory() {
  document.getElementById('pt-history')?.remove();
  renderHistory();
}

export function renderHistory() {
  if (location.pathname.indexOf('/oblibena-videa') !== 0 || document.getElementById('pt-history')) return;
  const list = readHistory().slice(0, HISTORY_MAX);
  const grid = document.querySelector('.pt-fav-grid');
  if (!list.length || !grid || !grid.parentElement) return;
  const box = document.createElement('div');
  box.id = 'pt-history';
  const h = document.createElement('h2');
  h.className = 'pt-history-title';
  h.textContent = 'Naposledy přehrávané';
  const row = document.createElement('div');
  row.className = 'pt-history-row';
  for (let i = 0; i < list.length; i++) {
    const a = document.createElement('a');
    a.className = 'pt-hist-card';
    a.href = list[i].href;
    const pic = document.createElement('span');
    pic.className = 'pt-hist-thumb';
    if (list[i].thumb) {
      const img = document.createElement('img');
      // nenačtený náhled (smazané video) → jen šedá plocha, ne rozbitá ikona
      img.onerror = function () { if (this.parentNode) this.parentNode.removeChild(this); };
      img.src = list[i].thumb;
      img.alt = '';
      pic.appendChild(img);
    }
    const t = document.createElement('span');
    t.className = 'pt-hist-title';
    t.textContent = list[i].title;
    const item = list[i];
    if (item.duration && item.position && (item.position >= 20 || item.finished)) {
      const progress = document.createElement('span');
      progress.className = 'pt-hist-progress';
      progress.style.width = (item.finished ? 100 : Math.min(100, item.position * 100 / item.duration)) + '%';
      const remaining = document.createElement('span');
      remaining.className = 'pt-hist-remaining';
      remaining.textContent = item.finished ? 'Dokoukáno' : 'Zbývá ' + Math.ceil((item.duration - item.position) / 60) + ' min';
      pic.appendChild(remaining);
      pic.appendChild(progress);
    }
    a.appendChild(pic);
    a.appendChild(t);
    row.appendChild(a);
  }
  box.appendChild(h);
  box.appendChild(row);
  grid.parentElement.insertBefore(box, grid);
}
