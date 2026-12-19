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
  if (pathname === '/3/discover/tv' || pathname === '/3/search/tv' || pathname.startsWith('/3/tv/')) {
    const names = { 456: 'Simpsonovi', 1418: 'Teorie velkého třesku', 2190: 'South Park', 20475: 'Pat a Mat' };
    const show = id => ({ id, name: names[id] || 'Seriál ' + id, original_name: names[id] || 'Series ' + id,
      first_air_date: '1997-08-13', original_language: 'en', vote_average: 8.4,
      poster_path: '/' + id + '.jpg', backdrop_path: '/scene-' + id + '.jpg' });
    if (pathname.includes('/season/')) return { episodes: [1,2].map(episode_number => ({
      episode_number, still_path: '/still-' + episode_number + '.jpg', name: 'Epizoda ' + episode_number, runtime: 22, overview: 'Další příběh ze života v horském městečku.'
    })) };
    if (pathname.startsWith('/3/tv/')) return { ...show(Number(pathname.split('/')[3])),
      genres: [{name:'Komedie'}], overview: 'Čtyři kamarádi z městečka South Park v Coloradu.',
      seasons: [0,1,2].map(season_number => ({ season_number, episode_count: 2 })) };
    const page = Number(params.get('page'));
    const genre = Number(params.get('with_genres')) || 0;
    const ids = Array.from({length:20}, (_,i) => 100000 + genre*100 + page*20 + i);
    if (page === 1) {
      // Překryv žánrů jako na živém TMDB, včetně společného prvního posteru.
      ids[0] = 65733;
      if (genre === 35) ids.splice(4,3,1418,2190,456);
      if (params.get('with_original_language') === 'cs') ids[1] = 20475;
      if (pathname === '/3/search/tv') ids[0] = 2190;
    }
    return { page, total_pages: 3, results: ids.map(show) };
  }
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
