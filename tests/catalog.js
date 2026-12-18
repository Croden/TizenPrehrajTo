// Malý deterministický katalog pro Playwright i lokální náhled.
const films = ['Shrek 2', 'Hodný dinosaurus', 'Sám doma', 'Avengers Endgame', 'Přátelé'];
const queries = ['shrek 2', 'hodny dinosaurus', 'sam doma', 'avengers endgame', 'pratele'];

function movie(id) {
  const title = films[id - 1] || 'Příběh ' + id;
  const year = [2004, 2015, 1990, 2019, 1994][id - 1] ||
    (id % 100 < 4 ? new Date().getFullYear() : 2010);
  return {
    id, title, original_title: title, release_date: year + '-01-01', vote_average: 7.6, vote_count: 600,
    poster_path: '/' + id + '.jpg', backdrop_path: '/scene-' + id + '.jpg',
  };
}

function catalog(url) {
  const { pathname, searchParams: params } = new URL(url, 'https://api.themoviedb.org');
  if (pathname.startsWith('/3/search/')) {
    const id = queries.indexOf(params.get('query')) + 1;
    const match = movie(id);
    return { results: !id ? [] : id === 5 ?
      [{ media_type: 'tv', name: match.title, first_air_date: match.release_date, backdrop_path: match.backdrop_path }] :
      [{ ...match, media_type: 'movie' }] };
  }
  if (pathname.endsWith('/recommendations')) {
    const seed = Number(pathname.split('/')[3]);
    return { total_pages: 1, results: Array.from({length: 10}, (_, i) => ({...movie(seed * 100 + 10 + i), genre_ids:[16]})) };
  }
  if (pathname.startsWith('/3/movie/')) {
    return { ...movie(Number(pathname.split('/').pop())), runtime: 93, genres: [{ name: 'Komedie' }],
      overview: 'Příběh o přátelství a odvaze, který se odehrává v pohádkovém království.',
      credits: { cast: [{ name: 'Hana Malá' }], crew: [{ name: 'Jan Nový', job: 'Director' }] } };
  }
  const page = Number(params.get('page'));
  params.delete('api_key');
  params.delete('page');
  const hash = [...(pathname + params)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 100003, 1);
  return { page, total_pages: 500, results: Array.from({ length: 20 }, (_, i) => movie(hash * 100000 + page * 100 + i)) };
}

function poster(path) {
  const n = Number(path.match(/(\d+)\.jpg/)?.[1] || 0);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="342" height="513"><rect width="100%" height="100%" fill="hsl(${n % 360},40%,32%)"/><circle cx="171" cy="210" r="118" fill="hsl(${(n + 42) % 360},45%,46%)"/></svg>`;
}
module.exports = { catalog, poster };
