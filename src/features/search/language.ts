import { cleanMovieQuery, normTitle } from '../../domain/titleParser';
import type { Movie } from '../../domain/types';
import { englishTitle } from '../../services/tmdb';
import { saveSearchContext, searchPhrase } from './context';

let target: { movie: Movie; english: string; toCzech: boolean } | undefined;

export function prepareLanguageSwitch(movie: Movie, knownEnglish?: string) {
  function prepare(english: string) {
    if (!english || normTitle(movie.title) === normTitle(english)) return;
    const phrase = searchPhrase();
    const toCzech = phrase === english || (phrase !== movie.title &&
      cleanMovieQuery(phrase).title === cleanMovieQuery(english).title);
    target = { movie, english, toCzech };
    mountLanguageSwitch();
  }
  if (knownEnglish || movie.language === 'en') prepare(knownEnglish || movie.orig);
  else if (movie.id) englishTitle(movie.id).then(prepare).catch(() => {});
}

export function mountLanguageSwitch() {
  if (!target || document.getElementById('pt-language-switch')) return;
  const input = document.querySelector('.header input.video-search-phrase');
  if (!input) return;
  const { movie, english, toCzech } = target;
  const query = toCzech ? movie.title : english;
  const button = document.createElement('button');
  button.id = 'pt-language-switch';
  button.type = 'button';
  button.tabIndex = -1;
  button.setAttribute('aria-label', (toCzech ? 'Vyhledat česky ' : 'Vyhledat anglicky ') + query);
  button.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">' +
    '<circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg>' + (toCzech ? 'CZ' : 'EN');
  button.onclick = () => {
    saveSearchContext(movie, query, english);
    // Jeden krok Zpět vrátí poster i po několika změnách jazyka.
    location.replace('/hledej/' + encodeURIComponent(query));
  };
  const bar = input.closest('.top-bar-right');
  if (bar) {
    bar.classList.add('pt-language-bar');
    bar.insertBefore(button, bar.firstChild);
  } else {
    input.classList.add('pt-language-input');
    input.parentNode?.insertBefore(button, input);
  }
}
