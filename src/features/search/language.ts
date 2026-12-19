import { cleanMovieQuery, normTitle } from '../../domain/titleParser';
import type { Movie } from '../../domain/types';
import { resolveEnglish } from '../../services/movieTitles';
import { readSearchContext, saveSearchContext, searchPhrase } from './context';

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
  if (knownEnglish) prepare(knownEnglish);
  else resolveEnglish(movie).then(prepare).catch(() => {});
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
    saveSearchContext(movie, query, { english });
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

// Jen první automatické otevření z posteru. Ruční přepnutí, filtry ani
// omezená stránka nesmějí samy přepnout jazyk nebo vytvořit smyčku.
export function tryAlternateSearch() {
  const ctx = readSearchContext();
  if (ctx?.series || !ctx?.auto || !document.getElementById('snippet-videoListing-videoListingWrapper')) return;
  const first = searchPhrase();
  // Při obnově stránky nebo opakování stejného dotazu už rozhoduje uživatel.
  saveSearchContext(ctx, first, { english: ctx.english });
  if (location.search || document.querySelector('.pt-best')) return;
  const replace = (english: string) => {
    if (!english) return;
    const query = first === english ? ctx.title : english;
    if (query === first) return;
    saveSearchContext(ctx, query, { english, missed: first });
    location.replace('/hledej/' + encodeURIComponent(query));
  };
  if (ctx.english) return replace(ctx.english);
  // Pomalý překlad už nesmí přerušit ruční práci s výsledky.
  let cancelled = false;
  const cancel = () => { cancelled = true; };
  const events = ['keydown', 'click', 'input', 'pagehide'];
  for (const event of events) window.addEventListener(event, cancel, true);
  resolveEnglish(ctx).catch(() => '').then(en => {
    for (const event of events) window.removeEventListener(event, cancel, true);
    if (!cancelled) replace(en);
  });
}
