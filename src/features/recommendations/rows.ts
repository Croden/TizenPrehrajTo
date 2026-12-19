import { familyGenres } from '../../domain/personal';
import type { RowConfig, TmdbResult } from '../../domain/types';

// ------------------------------------------------------------------
// Doporučení – vlastní stránka s řadami filmů z TMDB (jako knihovna
// Netflixu). Otevírá se třetím přepínačem na oblíbených/sledovaných:
// obsah webu se schová (CSS přes body.pt-reco) a místo něj se vykreslí
// #pt-reco. API klíč je v buildu jen zašifrovaný – při prvním použití
// ho odemkne krátké heslo (WebCrypto) a klíč se uloží do localStorage.
// ------------------------------------------------------------------
// Řady: stálé (Populární – co sleduje internet) + promíchané (shuffle:
// náhodná startovní stránka 0..N-1 → při každém otevření jiné filmy).
// RELEASED = jen filmy, které už vyšly mimo kino (digitálně/na disku
// kdekoli na světě = existuje WEBRip/stream), nic jen z kin.
// @today / @today-N = dnešní datum / před N dny.
// wide = postery na šířku (backdrop), karta zabere dvě místa.
const RELEASED = '&with_release_type=4%7C5&release_date.lte=@today';
const NO_HORROR = '&without_genres=27';
const FAMILY_GENRES = familyGenres.join('%7C'); // rodinné|animované|fantasy|sci-fi|dobrodružné
const NEW_RELEASES: RowConfig = { title: 'Nově ke zhlédnutí', path: '/discover/movie', params: '&with_release_type=4%7C5&release_date.gte=@today-120&release_date.lte=@today&sort_by=popularity.desc&vote_count.gte=30', boxed: true };
const POPULAR: RowConfig = { title: 'Populární', path: '/discover/movie', params: '&with_release_type=4%7C5&primary_release_date.lte=@today-150&sort_by=popularity.desc&vote_count.gte=500', wide: true };
const COMEDY: RowConfig = { title: 'Komedie', path: '/discover/movie', params: RELEASED + '&with_genres=35&sort_by=popularity.desc&vote_count.gte=100', shuffle: 10 };
const TOP_RATED: RowConfig = { title: 'Vysoce hodnocené', path: '/discover/movie', params: '&primary_release_date.gte=1990-01-01&sort_by=vote_average.desc&vote_count.gte=3000', shuffle: 3, wide: true };
const ACTION: RowConfig = { title: 'Akční', path: '/discover/movie', params: RELEASED + '&with_genres=28&sort_by=popularity.desc&vote_count.gte=100', shuffle: 10 };
function personal(adult: boolean): RowConfig {
  const filter = adult ? '' : NO_HORROR + '&with_genres=' + FAMILY_GENRES;
  return { title: 'Pro vás', personal: true, path: '/discover/movie', shuffle: 5,
    params: RELEASED + filter + '&sort_by=popularity.desc&vote_average.gte=6.5&vote_count.gte=300' };
}

// Skupiny po RECO_GROUP_SIZE řadách, v každé stejný rytmus:
//   2× běžná · zvýrazněná (boxed) · 2× běžná · na šířku (wide) · 2× běžná
// boxed: true = červený blok, 'yellow' = žlutý (2. skupina se tím odliší),
// 'gray' = šedý (jen přes restyle sezónní řady)
// Na šířku jsou stálé řady (bez/s malým shuffle), ať se „velké"
// zobrazení nemění pořád.
const RECO_ROWS: RowConfig[] = [
  // ----- skupina 1 -----
  { title: 'Rodinné', path: '/discover/movie', params: RELEASED + '&with_genres=10751&sort_by=popularity.desc&vote_count.gte=100', shuffle: 5 },
  { title: 'Animované', path: '/discover/movie', params: RELEASED + '&with_genres=16&sort_by=popularity.desc&vote_count.gte=100', shuffle: 5 },
  NEW_RELEASES,
  personal(false),
  { title: 'Fantasy', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_genres=14&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 },
  POPULAR,
  COMEDY,
  { title: 'Náhodný tip', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_genres=' + FAMILY_GENRES + '&primary_release_date.gte=1990-01-01&sort_by=popularity.desc&vote_average.gte=7&vote_count.gte=500', shuffle: 40 },
  // ----- skupina 2 -----
  { title: 'Skryté klenoty', path: '/discover/movie', params: '&with_genres=' + FAMILY_GENRES + '&without_genres=27%2C53&primary_release_date.gte=2000-01-01&primary_release_date.lte=@today-365&sort_by=popularity.desc&vote_average.gte=7.2&vote_count.gte=300&vote_count.lte=3000', shuffle: 15 },
  { title: 'Rodinné komedie', path: '/discover/movie', params: RELEASED + '&with_genres=10751%2C35&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 },
  { title: 'Novinky pro celou rodinu', path: '/discover/movie', params: '&with_genres=10751%7C16&with_release_type=4%7C5&release_date.gte=@today-365&release_date.lte=@today&sort_by=popularity.desc&vote_count.gte=30', boxed: 'yellow' },
  { title: 'Rodinná klasika (1990–2010)', path: '/discover/movie', params: '&with_genres=10751&primary_release_date.gte=1990-01-01&primary_release_date.lte=2010-12-31&sort_by=popularity.desc&vote_count.gte=1000', shuffle: 10 },
  { title: 'České filmy a pohádky', path: '/discover/movie', params: '&with_original_language=cs&with_genres=10751%7C14%7C16%7C35&sort_by=popularity.desc&vote_count.gte=20', shuffle: 3 },
  TOP_RATED,
  { title: 'Sci-Fi', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_genres=878&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 },
  ACTION,
];
function genre(title: string, id: number): RowConfig {
  return { title, path: '/discover/movie', params: RELEASED + '&with_genres=' + id + '&sort_by=popularity.desc&vote_count.gte=100', shuffle: 8 };
}

const ADULT_ROWS: RowConfig[] = [
  genre('Thrillery', 53),
  genre('Sci-Fi', 878),
  NEW_RELEASES,
  personal(true),
  genre('Krimi', 80),
  POPULAR,
  COMEDY,
  genre('Horory', 27),

  { title: 'Skryté klenoty', path: '/discover/movie', params: '&primary_release_date.gte=2000-01-01&primary_release_date.lte=@today-365&sort_by=popularity.desc&vote_average.gte=7.2&vote_count.gte=300&vote_count.lte=3000', shuffle: 15 },
  genre('Mysteriózní', 9648),
  { title: 'Nové thrillery', path: '/discover/movie', params: '&with_genres=53&with_release_type=4%7C5&release_date.gte=@today-365&release_date.lte=@today&sort_by=popularity.desc&vote_count.gte=30', boxed: 'yellow' },
  { title: 'Filmová klasika (1990–2010)', path: '/discover/movie', params: '&primary_release_date.gte=1990-01-01&primary_release_date.lte=2010-12-31&sort_by=popularity.desc&vote_count.gte=1000', shuffle: 10 },
  { title: 'České filmy', path: '/discover/movie', params: '&with_original_language=cs&sort_by=popularity.desc&vote_count.gte=20', shuffle: 3 },
  TOP_RATED,
  genre('Fantasy', 14),
  ACTION,
];
export const RECO_GROUP_SIZE = 8;

// ----- tematické (sezónní) řady -----
// V období from..to ([měsíc, den], včetně, v rámci jednoho roku) nahradí
// řadu RECO_ROWS[replace]; mimo období je tam zase původní řada. Další
// téma (Halloween…) = další položka + scéna v RECO_SCENES + styl
// .pt-reco-row--<theme>. theme = barevný pás přes celou šířku stránky
// s malůvkami, snow = v pásu trvale padá sníh, restyle = po dobu
// sezóny jiný box u jiné řady.
// 207317 = TMDB klíčové slovo „christmas"; v dětském režimu jen rodinné/komedie/animované/fantasy.
const RECO_SEASONAL = [
  {
    from: [11, 15], to: [12, 31], replace: 0,
    // pás je červený → „Nově ke zhlédnutí" je po dobu sezóny šedé
    restyle: [{ index: 2, boxed: 'gray' }],
    adultParams: RELEASED + '&with_keywords=207317&sort_by=popularity.desc&vote_count.gte=100',
    row: { title: 'Vánoční', path: '/discover/movie', params: RELEASED + NO_HORROR + '&with_keywords=207317&with_genres=10751%7C35%7C16%7C14&sort_by=popularity.desc&vote_count.gte=100', shuffle: 3, theme: 'xmas', snow: true },
  },
];

// window.__PT_NOW__ (timestamp) = podstrčené „dnes" pro testy/náhled
function recoNow() {
  return typeof window.__PT_NOW__ === 'number' ? new Date(window.__PT_NOW__) : new Date();
}

export function activeRecoRows(d = recoNow(), adult = false) {
  const rows = (adult ? ADULT_ROWS : RECO_ROWS).slice();
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  for (let i = 0; i < RECO_SEASONAL.length; i++) {
    const s = RECO_SEASONAL[i];
    if (md < s.from[0] * 100 + s.from[1] || md > s.to[0] * 100 + s.to[1]) continue;
    rows[s.replace] = adult ? Object.assign({}, s.row, { params: s.adultParams }) : s.row;
    for (let j = 0; s.restyle && j < s.restyle.length; j++) {
      const src = rows[s.restyle[j].index];
      const copy = Object.assign({}, src);
      copy.boxed = s.restyle[j].boxed;
      rows[s.restyle[j].index] = copy;
    }
  }
  return rows;
}

// Počet hodnocení zvýhodní dlouhodobě známé seriály. Aktuální
// popularitu používáme v samostatné sekci Populární.
export function seriesRows(adult: boolean, query: string, recent: TmdbResult[]): RowConfig[] {
  if (query) return [{ title: 'Seriály pro „' + query + '“', path: '/search/tv', params: '&query=' + encodeURIComponent(query) }];
  function discover(title: string, filter: string, sort = 'vote_count.desc'): RowConfig {
    return { title, path: '/discover/tv', params: '&sort_by=' + sort + filter +
      (filter.indexOf('first_air_date.lte=') < 0 ? '&first_air_date.lte=@today' : '') + (adult ? '' : '&without_genres=80') };
  }
  const genre = (title: string, id: number) => discover(title, '&with_genres=' + id);
  const comedy = genre('Komedie', 35);
  comedy.priorityIds = [456, 1418, 2190, 1668, 1100, 2316, 48891]; // Simpsonovi, Teorie velkého třesku, South Park…
  const czech = discover('České seriály', '&with_original_language=cs');
  // Comeback, MOST!, Arabela, Návštěvníci, Chalupáři a Lajna.
  czech.priorityIds = [19384, 85328, 17784, 5464, 5322, 74401];
  const animated = genre('Animované', 16);
  animated.priorityIds = [1434, 246, 94605, 60625, 91363, 37854];
  const newShows = discover('Nové seriály', '&first_air_date.gte=@today-180&vote_count.gte=10');
  const popular = discover('Populární', '&vote_count.gte=1500', 'popularity.desc');
  const family = genre('Rodinné', 10751);
  const drama = genre('Drama', 18);
  const profile = adult ? genre('Krimi', 80) : genre('Pro děti', 10762);
  const fantasy = genre('Sci-fi a fantasy', 10765);
  const history: RowConfig = { title: 'Naposledy sledované seriály', recent, path: '', params: '' };
  const hidden = discover('Skryté klenoty', '&vote_average.gte=7.7&vote_count.gte=200&vote_count.lte=1000');
  // Stejně jako u filmů je třetí řada zvýrazněná a šestá široká.
  const rows = recent.length
    ? [history, comedy, newShows, czech, profile, popular, animated, fantasy]
    : [comedy, czech, newShows, profile, animated, popular, fantasy, hidden];
  newShows.boxed = true;
  popular.wide = true;
  const classic = discover('Seriálová klasika', '&first_air_date.lte=2005-12-31');
  classic.boxed = 'yellow';
  const best = discover('Vysoce hodnocené', '&vote_count.gte=2000', 'vote_average.desc');
  best.wide = true;
  rows.push(
    discover('Minisérie na víkend', '&with_type=2'),
    adult ? drama : family,
    classic,
    genre('Akční a dobrodružné', 10759),
    genre('Mysteriózní', 9648),
    best,
    genre('Dokumentární', 99),
    adult ? family : drama,
  );
  return rows;
}
