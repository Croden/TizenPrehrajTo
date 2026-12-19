const { catalog, poster } = require('../tests/catalog');

function listing(query, id) {
  const duration = /(?:S\d+E\d+|\d+x\d+)$/i.test(query) ? '22:00' : '01:32:00';
  const title = query || 'Shrek 2';
  const year = query ? new Date().getFullYear() : 2004;
  return `<div class="cell video-wrapper"><div class="video__picture--container">
  <a class="video video--small video--link" href="/video/${id}">
    <div class="video__header"><div class="video__tag video__tag--time">${duration}</div></div>
    <img width="100%" height="175" src="/__image/${id}.jpg">
    <div class="video__content"><h3 class="video__title">${title} ${year} CZ dabing 1080p</h3></div>
  </a></div></div>`;
}

function html(pathname, inject) {
  const search = pathname.startsWith('/hledej/');
  const phrase = search ? decodeURIComponent(pathname.slice(8)).replace(/[<>"'&]/g, '') : '';
  const count = search ? 10 : 15;
  const items = Array.from({ length: count }, (_, i) => listing(phrase, i + 1)).join('');
  const watched = pathname === '/profil/prave-sledovana-videa';
  const filters = watched ? '<div><strong>24 hodin</strong><a href="?days=7">7 dní</a><a href="?days=14">14 dní</a></div>' : '';
  const listingHtml = search ?
    `<section class="section"><div class="grid-container">
      <div class="section__header"><h1 class="title">${phrase}</h1></div>
      <div id="snippet-videoListing-filterBar"><button class="button--filters">Filtry</button></div>
      <div class="video-listing" id="snippet-videoListing-videoListingWrapper">${items}</div></div></section>` :
    `<div class="grid-container">${filters}<div class="grid-x">${items}</div></div>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Lokální katalog</title>
    <script>
      sessionStorage.setItem('pt-watched-path', '/profil/prave-sledovana-videa');
      if (location.search.indexOf('favorites') >= 0) sessionStorage.setItem('pt-launched','1');
    </script>${inject}
    <style>*{box-sizing:border-box}body{background:#1a1a1a;font-family:sans-serif;color:white;margin:0;padding:24px}
    .grid-x,.video-listing{display:flex;flex-wrap:wrap}a{color:inherit;text-decoration:none}
    .video--link{display:block}input{font-size:28px;padding:12px;width:100%}</style></head>
    <body><div class="content"><div class="header"><input type="search" class="video-search-phrase" value="${phrase}"></div>
    <main>${pathname.startsWith('/video/') ? '<p>Lokální náhled neobsahuje přehrávání. Zpět se vrátíš do katalogu.</p>' : listingHtml}</main></div></body></html>`;
}

module.exports = function offline(url, res, inject) {
  let type = 'text/html';
  let body;
  try {
    if (url.pathname.startsWith('/__tmdb/')) {
      type = 'application/json';
      body = JSON.stringify(catalog(url.pathname.slice(7) + url.search));
    } else if (url.pathname.startsWith('/__image/')) {
      type = 'image/svg+xml';
      body = poster(url.pathname);
    } else body = html(url.pathname, inject);
  } catch {
    res.writeHead(400).end();
    return;
  }
  res.writeHead(200, { 'content-type': type + '; charset=utf-8', 'cache-control': 'no-store' });
  res.end(body);
};
