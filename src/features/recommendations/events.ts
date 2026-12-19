import { openSeries } from '../series/detail';
import { adultMode } from '../../core/profile';
import { knownEnglish, resolveEnglish } from '../../services/movieTitles';
import { searchTarget } from '../../services/availabilityCache';
import { AVAIL_DWELL_MS, prioritizeAvailability, refreshAvailability } from '../../services/availability';
import { showRecoBackdrop } from '../backdrop';
import { saveSearchContext } from '../search/context';
import { saveRecoPos } from './position';
import { keepWindow, loadCovers } from './virtualization';
import type { Card, Strip } from './state';

function cardFor(event: Event) {
  return (event.target as Element).closest('.pt-reco-card') as Card;
}

export function bindRowEvents(strip: Strip) {
  let background: number;
  let dwell: number;
  let opening = 0;
  strip.addEventListener('focus', event => {
    const card = cardFor(event);
    if (!card) return;
    const row = card.__ptState;
    keepWindow(row, card.__ptIdx);
    loadCovers(row);
    background = setTimeout(() => {
      if (document.activeElement === card) showRecoBackdrop(card.__ptMovie.backdrop);
    }, 150);
    if (card.__ptMovie.series) return;
    prioritizeAvailability(card);
    dwell = setTimeout(() => {
      if (document.activeElement === card) refreshAvailability(card);
    }, AVAIL_DWELL_MS);
  }, true);
  strip.addEventListener('blur', () => {
    opening++;
    clearTimeout(background);
    clearTimeout(dwell);
  }, true);
  strip.addEventListener('click', event => {
    const card = cardFor(event);
    if (!card) return;
    event.preventDefault();
    const movie = card.__ptMovie;
    if (movie.series) return openSeries(card);
    const adult = adultMode;
    const token = ++opening;
    const open = (english?: string) => {
      if (token !== opening || movie !== card.__ptMovie || adult !== adultMode || !document.body.contains(card)) return;
      const query = searchTarget(movie, english);
      saveRecoPos(card);
      saveSearchContext(movie, query, { english, auto: true });
      const input = document.querySelector<HTMLInputElement>('input.video-search-phrase');
      if (input) input.value = query;
      location.href = '/hledej/' + encodeURIComponent(query);
    };
    const english = knownEnglish(movie);
    if (adult && english === undefined) resolveEnglish(movie).then(open, () => open());
    else open(english);
  });
}
