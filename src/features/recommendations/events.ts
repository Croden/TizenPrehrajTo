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
  strip.addEventListener('focus', event => {
    const card = cardFor(event);
    if (!card) return;
    const row = card.__ptState;
    keepWindow(row, card.__ptIdx);
    loadCovers(row);
    prioritizeAvailability(card);
    background = setTimeout(() => {
      if (document.activeElement === card) showRecoBackdrop(card.__ptMovie.backdrop);
    }, 150);
    dwell = setTimeout(() => {
      if (document.activeElement === card) refreshAvailability(card);
    }, AVAIL_DWELL_MS);
  }, true);
  strip.addEventListener('blur', () => {
    clearTimeout(background);
    clearTimeout(dwell);
  }, true);
  strip.addEventListener('click', event => {
    const card = cardFor(event);
    if (!card) return;
    event.preventDefault();
    saveRecoPos(card);
    saveSearchContext(card.__ptMovie);
    const input = document.querySelector<HTMLInputElement>('input.video-search-phrase');
    if (input) input.value = card.__ptMovie.title;
    location.href = card.href;
  });
}
