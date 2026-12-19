import { focusEl } from '../../core/navigation';
import { KEY } from '../../core/platform';
import { adultMode } from '../../core/profile';
import { RECO_INSTANT, scrollStripToCard, scrollWindowToCard, smoothScrollWindowTo } from '../../core/scroll';
import { episodeCode, episodeQueries, nextEpisode, progressFor, type Episode, type EpisodeDetail, type Progress, type Season } from '../../domain/series';
import type { Position, TmdbResult } from '../../domain/types';
import { recentSeries } from '../../services/seriesHistory';
import { seasonDetail, seriesDetail } from '../../services/tmdb';
import { readHistory } from '../favorites/history';
import { saveRecoPos } from '../recommendations/position';
import type { Card } from '../recommendations/state';
import { saveSearchContext } from '../search/context';
import { renderMovieInfo } from '../search/movie';

const COLUMNS = 5;

interface Detail {
  root: HTMLElement;
  card: Card;
  move?: (direction: number, stayOnTab: boolean) => void;
  enter?: () => void;
  cleanup?: () => void;
  refresh?: () => void;
}
let current: Detail | undefined;

export function closeSeries(restore = true) {
  if (!current) return false;
  const { root, card } = current;
  current.cleanup?.();
  current = undefined;
  root.remove();
  document.body.classList.remove('pt-series-detail');
  if (restore && document.body.contains(card)) {
    focusEl(card, true);
    scrollStripToCard(card.__ptState.strip, card, true);
    scrollWindowToCard(card, true);
  }
  return true;
}

export function refreshSeries() {
  current?.refresh?.();
}

export function seriesKey(code: number, active: HTMLElement) {
  if (!current || active?.id === 'pt-profile-switch') return false;
  if (code === KEY.BACK && !document.getElementById('pt-suggest') && !(active instanceof HTMLInputElement)) return closeSeries();
  if (!current.root.contains(active)) return false;
  const horizontal = code === KEY.LEFT || code === KEY.RIGHT;
  if (active.classList.contains('pt-season')) {
    if (horizontal) current.move?.(code === KEY.LEFT ? -1 : 1, true);
    if (code === KEY.DOWN || code === KEY.ENTER) current.enter?.();
    return horizontal || code === KEY.DOWN || code === KEY.ENTER;
  }
  if (!active.classList.contains('pt-episode') || (!horizontal && code !== KEY.UP && code !== KEY.DOWN)) return false;
  const tiles = active.parentElement!.children;
  const index = Number(active.getAttribute('data-index'));
  const step = horizontal ? 1 : COLUMNS;
  let next = index + (code === KEY.LEFT || code === KEY.UP ? -step : step);
  if (horizontal && (next < 0 || next >= tiles.length)) {
    current.move?.(next < 0 ? -1 : 1, false);
  } else if (next < 0) {
    focusEl(current.root.querySelector('.pt-season-active'), true);
    smoothScrollWindowTo(0, RECO_INSTANT);
  } else {
    // Krátký poslední řádek – vybereme jeho poslední dostupnou kartu.
    if (code === KEY.DOWN) {
      const rowStart = (Math.floor(index / COLUMNS) + 1) * COLUMNS;
      next = Math.min(next, tiles.length - 1);
      while (next >= rowStart && tiles[next].hasAttribute('disabled')) next--;
      if (next < rowStart) return true;
    }
    if (!tiles[next].hasAttribute('disabled')) focusEl(tiles[next], RECO_INSTANT);
  }
  return true;
}

// Staré Chromium nemá líné načítání obrázků. Připravíme vždy jen
// viditelné řádky a jeden sousední na každé straně.
function watchThumbnails(list: HTMLElement) {
  let frame = 0;
  function load() {
    frame = 0;
    const tiles = list.children;
    if (!tiles.length || !tiles[0].classList.contains('pt-episode')) return;
    const first = tiles[0].getBoundingClientRect();
    const step = tiles.length > COLUMNS ? tiles[COLUMNS].getBoundingClientRect().top - first.top : first.height;
    if (step <= 0) return;
    const from = Math.max(0, Math.floor(-first.top / step) - 1) * COLUMNS;
    const to = Math.min(tiles.length, (Math.ceil((window.innerHeight - first.top) / step) + 1) * COLUMNS);
    for (let i = from; i < to; i++) {
      const img = tiles[i].querySelector<HTMLImageElement>('img[data-src]');
      if (img) {
        img.src = img.getAttribute('data-src')!;
        img.removeAttribute('data-src');
      }
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(load);
  }
  window.addEventListener('scroll', schedule);
  window.addEventListener('resize', schedule);
  return { schedule, cleanup() {
    if (frame) cancelAnimationFrame(frame);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
  } };
}

function element(tag: string, cls: string, text = '') {
  const el = document.createElement(tag);
  el.className = cls;
  el.textContent = text;
  return el;
}

function message(host: HTMLElement, text: string) {
  host.textContent = '';
  host.appendChild(element('p', 'pt-series-message', text));
}

function episodeButton(item: EpisodeDetail, ep: Episode, show: TmdbResult, card: Card,
  watched: Progress[string] | undefined, upcoming: boolean) {
  const movie = card.__ptMovie;
  const button = element('button', 'pt-episode');
  const picture = element('span', 'pt-episode-picture');
  const fallback = movie.backdrop;
  const img = document.createElement('img');
  img.alt = '';
  img.setAttribute('data-src', item.still_path ? 'https://image.tmdb.org/t/p/w300' + item.still_path : fallback);
  img.onerror = () => {
    if (img.src !== fallback) img.src = fallback;
    else img.remove();
  };
  picture.appendChild(img);
  picture.appendChild(element('span', 'pt-episode-code', episodeCode(ep)));
  if (item.vote_average) {
    const meta = element('span', 'pt-reco-meta');
    meta.appendChild(element('span', 'pt-reco-rating', '★ ' + item.vote_average.toFixed(1)));
    picture.appendChild(meta);
  }
  if (item.runtime) picture.appendChild(element('span', 'pt-episode-time', item.runtime + ' min'));
  if (watched) {
    const state = watched.finished ? '✓ Dokoukáno' : 'Rozkoukáno';
    picture.appendChild(element('span', 'pt-episode-state', state));
    const percent = watched.duration && watched.position ? 100 * watched.position / watched.duration : 0;
    if (watched.finished || percent) {
      const progress = element('span', 'pt-episode-progress');
      progress.style.width = (watched.finished ? 100 : Math.min(100, percent)) + '%';
      picture.appendChild(progress);
    }
  }
  button.appendChild(picture);
  const body = element('span', 'pt-episode-text');
  body.appendChild(element('strong', '', item.name || 'Díl ' + ep.episode));
  if (upcoming) {
    button.setAttribute('disabled', '');
    body.appendChild(element('span', 'pt-episode-overview', 'Premiéra ' + item.air_date));
  } else {
    if (item.overview) body.appendChild(element('span', 'pt-episode-overview', item.overview));
    button.onclick = () => {
      if (movie !== card.__ptMovie) return;
      const queries = episodeQueries(movie, ep, adultMode);
      const selected = { season: ep.season, episode: ep.episode, show };
      saveRecoPos(card, selected);
      saveSearchContext(movie, queries[0], {
        auto: true, series: Object.assign({ queries, runtime: item.runtime }, selected),
      });
      location.href = '/hledej/' + encodeURIComponent(queries[0]);
    };
  }
  button.appendChild(body);
  return button;
}

export function openSeries(card: Card, restore?: Position) {
  closeSeries(false);
  const movie = card.__ptMovie;
  const root = element('div', '');
  root.id = 'pt-series';
  root.tabIndex = -1;
  const view: Detail = current = { root, card };
  document.body.classList.add('pt-series-detail');
  document.getElementById('pt-reco')!.appendChild(root);
  message(root, 'Načítám seriál…');
  focusEl(root, true);
  smoothScrollWindowTo(0, true);
  seriesDetail(movie.id).then(data => {
    if (current !== view || movie !== card.__ptMovie) return;
    const { id, name, original_name, first_air_date, poster_path, backdrop_path, original_language, vote_average } = data;
    const show = { id, name, original_name, first_air_date, poster_path, backdrop_path, original_language, vote_average };
    const today = new Date().toISOString().slice(0, 10);
    const seasons = data.seasons.filter(s => s.season_number > 0 && s.episode_count && (!s.air_date || s.air_date <= today))
      .sort((a,b) => a.season_number - b.season_number);
    root.textContent = '';
    renderMovieInfo(Object.assign({ title: name, original_title: original_name, release_date: first_air_date }, data), root);
    if (!seasons.length) {
      root.appendChild(element('p', 'pt-series-message', 'Zatím nejsou k dispozici žádné řady.'));
      return;
    }
    const nav = element('div', 'pt-seasons');
    const strip = element('div', 'pt-season-strip');
    const list = element('div', 'pt-episodes');
    nav.appendChild(strip);
    root.appendChild(nav);
    root.appendChild(list);
    const thumbs = watchThumbnails(list);
    view.cleanup = thumbs.cleanup;
    let active: Season;
    let request = 0;
    let progress = readProgress();
    function readProgress() {
      const saved = recentSeries().find(item => item.show.id === id);
      return progressFor(movie, readHistory(), saved?.progress);
    }

    function select(season: Season, target: number, stayOnTab: boolean) {
      active = season;
      const token = ++request;
      const tab = strip.children[seasons.indexOf(season)] as HTMLElement;
      strip.querySelector('.pt-season-active')?.classList.remove('pt-season-active');
      tab.classList.add('pt-season-active');
      if (root.contains(document.activeElement)) {
        focusEl(tab, true);
        smoothScrollWindowTo(0, true);
      }
      scrollStripToCard(strip, tab, true);
      message(list, 'Načítám díly…');
      let focusEpisode = !stayOnTab;
      let selected: HTMLElement | undefined;
      view.enter = () => {
        focusEpisode = true;
        if (selected) focusEl(selected, true);
      };
      seasonDetail(id, season.season_number).then(({ episodes }) => {
        if (current !== view || token !== request || movie !== card.__ptMovie) return;
        if (!episodes?.length) return message(list, 'Pro tuto řadu zatím nejsou uvedené díly.');
        list.textContent = '';
        for (const item of episodes) {
          const ep = { season: season.season_number, episode: item.episode_number };
          const upcoming = !!item.air_date && item.air_date > today;
          const button = episodeButton(item, ep, show, card, progress[episodeCode(ep)], upcoming);
          if (!upcoming && (!selected || ep.episode <= target)) selected = button;
          button.setAttribute('data-index', String(list.children.length));
          list.appendChild(button);
        }
        if (focusEpisode && selected && document.activeElement === tab) focusEl(selected, true);
        thumbs.schedule();
      }).catch(() => {
        if (current !== view || token !== request) return;
        message(list, 'Díly se nepodařilo načíst. Stiskni OK pro nový pokus.');
        view.enter = () => select(season, target, false);
      });
    }

    function jump(target: Episode, stayOnTab = false) {
      select(seasons.find(s => s.season_number === target.season) || seasons[0], target.episode, stayOnTab);
    }
    view.move = (direction, stayOnTab) => {
      const season = seasons[seasons.indexOf(active) + direction];
      if (season) jump(nextEpisode([season], progress), stayOnTab);
    };
    for (const s of seasons) {
      const tab = element('button', 'pt-season', 'Řada ' + s.season_number);
      tab.onclick = () => jump(nextEpisode([s], progress));
      strip.appendChild(tab);
    }
    view.refresh = () => {
      // Při návratu z mezipaměti zůstává ruční výběr v DOM.
      const updated = readProgress();
      if (!Object.keys(updated).some(key => !progress[key] || updated[key].t > progress[key].t)) return;
      progress = updated;
      jump(nextEpisode(seasons, progress));
    };
    const selected = restore?.series?.selected;
    const played = restore && Object.keys(progress).some(key => progress[key].t >= restore.t);
    jump(selected && selected.show.id === id && !played ? selected : nextEpisode(seasons, progress));
  }).catch(() => {
    if (current === view) message(root, 'Seriál se nepodařilo načíst. Tlačítkem Zpět se vrátíš k posterům.');
  });
}
