import type { TmdbResult } from '../../domain/types';
import { bindAvailability } from '../../services/availability';
import { markFavoriteCard } from '../../services/favorites';
import { register, type Card, type Row, type Poster } from './state';

const images = 'https://image.tmdb.org/t/p/';
export function toPoster(movie: TmdbResult, wide: boolean, series = false): Poster {
  return {
    id: movie.id, series,
    title: movie.title || movie.name || '',
    orig: movie.original_title || movie.original_name || '',
    year: (movie.release_date || movie.first_air_date || '').slice(0, 4),
    language: movie.original_language,
    vote: movie.vote_average || 0,
    cover: images + (wide ? 'w780' + movie.backdrop_path : 'w342' + movie.poster_path),
    backdrop: images + (movie.backdrop_path ? 'w1280' + movie.backdrop_path : 'w780' + movie.poster_path),
  };
}

function createCard(): Card {
  const card = document.createElement('a') as Card;
  card.innerHTML = '<span class="pt-reco-poster"><img alt=""><span class="pt-reco-fav"></span>' +
    '<span class="pt-reco-meta"><span class="pt-reco-quality"></span><span class="pt-reco-rating"></span></span></span>' +
    '<span class="pt-reco-title"></span><span class="pt-reco-year"></span>';
  const heart = card.querySelector('.pt-reco-fav')!;
  heart.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">' +
    '<path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09' +
    'C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  return card;
}

export function bindCard(row: Row, index: number, reusable?: Card): Card {
  const card = reusable || createCard();
  const movie = row.movies[index];
  if (reusable) {
    card.querySelector('.pt-reco-quality')!.textContent = '';
    const stale = card.querySelectorAll('.pt-reco-pills, .pt-reco-badge, .pt-reco-dot');
    for (let i = 0; i < stale.length; i++) stale[i].remove();
    card.querySelector('img')!.removeAttribute('src');
  }
  card.__ptMovie = movie;
  card.__ptState = row;
  card.__ptIdx = index;
  card.className = 'pt-reco-card' + (row.cfg.wide ? ' pt-reco-card--wide' : '');
  card.href = movie.series ? '#serial-' + movie.id : '/hledej/' + encodeURIComponent(movie.title);
  card.querySelector('.pt-reco-title')!.textContent = movie.title;
  card.querySelector('.pt-reco-year')!.textContent = movie.year;
  const rating = card.querySelector<HTMLElement>('.pt-reco-rating')!;
  rating.textContent = movie.vote ? '★ ' + movie.vote.toFixed(1) : '';
  register(card);
  if (!movie.series) {
    markFavoriteCard(card);
    bindAvailability(card);
  }
  return card;
}
