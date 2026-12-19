import { prepareLanguageSwitch } from './language';
import { rememberOriginalLanguage } from '../../services/playbackContext';
import type { Movie, MovieDetail } from '../../domain/types';
import { cleanMovieQuery, normTitle } from '../../domain/titleParser';
import { getTmdbKey, movieDetail, searchTmdb } from '../../services/tmdb';
import { showRecoBackdrop } from '../backdrop';
import { readSearchContext, searchPhrase } from './context';

// ----- info o filmu na stránce hledání -----
// Mezi vyhledáváním a výsledky dlaždice z TMDB: poster na výšku,
// název, hodnocení, rok, délka, žánry, popis, režie a herci + velký
// backdrop za stránkou (jako v doporučeních). Z posteru doporučení se
// zná přímo TMDB id; při ručním hledání se dotaz očistí (rok, „cz
// dabing", kvalita…) a bere se jen film se stejným názvem – obecné
// dotazy („pohádky") tak dlaždici nemají. Nenalezeno = nic se neukáže.
export let searchMovie: Movie | null = null;

function useMovieDetails(d: MovieDetail) {
  const ctx = readSearchContext();
  const aliases = (d.alternative_titles?.titles || [])
    .filter(a => /^(CZ|SK|US|GB)$/.test(a.iso_3166_1))
    .map(a => a.title).slice(0, 6);
  if (ctx?.english) aliases.unshift(ctx.english);
  searchMovie = {
    title: ctx?.title || d.title || searchPhrase(), orig: ctx?.orig || d.original_title || '',
    year: ctx?.year || (d.release_date || '').slice(0, 4), id: d.id, vote: d.vote_average || 0,
    aliases, runtime: d.runtime, language: d.original_language || ctx?.language,
  };
  rememberOriginalLanguage(searchMovie);
  renderMovieInfo(d);
  prepareLanguageSwitch(searchMovie, ctx?.english);
}

let movieInfoState = 0; // 0 = nezačato, 1 = běží, 2 = hotovo

function findSearchMovieId() {
  const ctx = readSearchContext();
  if (ctx && ctx.id) return Promise.resolve(ctx.id);
  const q = cleanMovieQuery(ctx ? ctx.title : searchPhrase());
  if (!q.title) return Promise.resolve(null);
  const year = (ctx && ctx.year) || q.year;
  return searchTmdb('movie', q.title, year)
    .then(function (data) {
      const want = normTitle(q.title);
      const list = data.results || [];
      let best = null;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (normTitle(m.title) !== want && normTitle(m.original_title) !== want) continue;
        if (!best || (m.vote_count || 0) > (best.vote_count || 0)) best = m;
      }
      return best ? best.id : null;
    });
}

function formatRuntime(min?: number) {
  if (!min) return '';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return (h ? h + ' h ' : '') + (m ? m + ' min' : '');
}

function infoEl(tag: string, cls: string, text?: string) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text) el.textContent = text;
  return el;
}

export function renderMovieInfo(d: MovieDetail, host?: HTMLElement) {
  if (document.getElementById('pt-movie')) return;
  const title = d.title || d.original_title || '';
  if (!title) return;
  const box = infoEl('div', '');
  box.id = 'pt-movie';
  let poster: HTMLElement | null = null;
  if (d.poster_path) {
    // pozadí místo <img>: výška se řídí boxem (přesah nahoře i dole),
    // šířka se dopočítá (fitMoviePoster)
    poster = infoEl('div', 'pt-movie-poster');
    poster.style.backgroundImage = 'url("https://image.tmdb.org/t/p/w342' + d.poster_path + '")';
    box.appendChild(poster);
  }
  const body = infoEl('div', 'pt-movie-body');
  const h = infoEl('h2', 'pt-movie-title', title);
  body.appendChild(h);
  if (d.original_title && normTitle(d.original_title) !== normTitle(title)) {
    body.appendChild(infoEl('p', 'pt-movie-orig', d.original_title));
  }
  const meta = infoEl('div', 'pt-movie-meta');
  if (typeof d.vote_average === 'number' && d.vote_average > 0) {
    meta.appendChild(infoEl('span', 'pt-movie-chip pt-movie-chip--rating', '\u2605 ' + d.vote_average.toFixed(1)));
  }
  const year = (d.release_date || '').slice(0, 4);
  if (year) meta.appendChild(infoEl('span', 'pt-movie-chip', year));
  const rt = formatRuntime(d.runtime);
  if (rt) meta.appendChild(infoEl('span', 'pt-movie-chip', rt));
  const genres = [];
  for (const genre of d.genres || []) genres.push(genre.name);
  if (genres.length) meta.appendChild(infoEl('span', 'pt-movie-chip pt-movie-chip--plain', genres.join(', ')));
  if (meta.firstChild) body.appendChild(meta);
  if (d.tagline) body.appendChild(infoEl('p', 'pt-movie-tagline', d.tagline));
  if (d.overview) body.appendChild(infoEl('p', 'pt-movie-overview', d.overview));
  const credits = d.credits || {};
  const directors = [];
  const crew = credits.crew || [];
  for (let c = 0; c < crew.length && directors.length < 2; c++) {
    if (crew[c].job === 'Director') directors.push(crew[c].name);
  }
  const cast = [];
  const cl = credits.cast || [];
  for (let a = 0; a < cl.length && cast.length < 6; a++) cast.push(cl[a].name);
  const addCredit = function (label: string, names: string[]) {
    if (!names.length) return;
    const p = infoEl('p', 'pt-movie-credit');
    p.appendChild(infoEl('span', 'pt-movie-label', label + ' '));
    p.appendChild(document.createTextNode(names.join(', ')));
    body.appendChild(p);
  };
  addCredit('Režie:', directors);
  addCredit('Hrají:', cast);
  box.appendChild(body);
  // mezi vyhledávání a výsledky: před nadpis sekce (Filtry), jinak
  // před výpis
  const anchor = document.querySelector('main .section__header') ||
    document.getElementById('snippet-videoListing-filterBar') ||
    document.getElementById('snippet-videoListing-videoListingWrapper');
  if (!host) document.body.classList.add('pt-movie-info');
  if (host) {
    host.appendChild(box);
  } else if (anchor && anchor.parentNode) {
    anchor.parentNode.insertBefore(box, anchor);
  } else {
    const main = document.querySelector('main') || document.body;
    main.insertBefore(box, main.firstChild);
  }
  if (poster) {
    fitMoviePoster(box, poster);
    // písmo webu se může dočíst později a změnit výšku textu
    setTimeout(function () { fitMoviePoster(box, poster); }, 600);
    if (!host) window.addEventListener('load', function () { fitMoviePoster(box, poster); });
  }
  if (d.backdrop_path || d.poster_path) {
    if (!host) document.body.classList.add('pt-movie-bg');
    showRecoBackdrop(d.backdrop_path
      ? 'https://image.tmdb.org/t/p/w1280' + d.backdrop_path
      : 'https://image.tmdb.org/t/p/w780' + d.poster_path);
  }
}

// Poster přesahuje box o MOVIE_POSTER_OVER nahoře i dole, výška se
// tedy řídí boxem. Šířka = výška × 2/3 (postery TMDB jsou 2:3), aby se
// obrázek neořezával; text dostane odsazení podle šířky posteru. Širší
// poster může text zalomit a box zvýšit – proto pár kol do ustálení.
// (aspect-ratio stará platforma neumí)
const MOVIE_POSTER_OVER = 18;
const MOVIE_POSTER_LEFT = 20;
const MOVIE_POSTER_GAP = 30;

function fitMoviePoster(box: HTMLElement, poster: HTMLElement) {
  for (let i = 0; i < 4; i++) {
    const h = box.offsetHeight + 2 * MOVIE_POSTER_OVER;
    const w = Math.round(h * 2 / 3);
    if (!h || poster.offsetWidth === w) return;
    poster.style.width = w + 'px';
    box.style.paddingLeft = (MOVIE_POSTER_LEFT + w + MOVIE_POSTER_GAP) + 'px';
  }
}

// krok pro layoutSettled: true = vyřešeno (dlaždice vložená / žádná)
export function movieInfoStep() {
  if (movieInfoState === 2) return true;
  if (movieInfoState === 1) return false;
  const ctx = readSearchContext();
  if (ctx?.series) {
    const { show, season, episode } = ctx.series;
    rememberOriginalLanguage(ctx, { show, season, episode });
    movieInfoState = 2;
    return true;
  }
  if (!getTmdbKey()) { movieInfoState = 2; return true; }
  movieInfoState = 1;
  findSearchMovieId()
    .then(function (id) {
      if (!id) return null;
      return movieDetail(id);
    })
    .then(function (d) { if (d) useMovieDetails(d); })
    .catch(function () {})
    .then(function () { movieInfoState = 2; });
  return false;
}
