// Živý test používá stejný klient jako vývojová proxy. URL, hlavičky ani chyby s URL se nelogují.
const createTmdbClient = require('./dev-tmdb');
const { chromium } = require('playwright');

async function run() {
  const tmdb = createTmdbClient();
  if (!tmdb) throw Error();
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'api.themoviedb.org') {
        const response = await tmdb(url.pathname, url.searchParams);
        return route.fulfill({ ...response, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } });
      }
      if (url.hostname === 'image.tmdb.org') return route.continue();
      if (route.request().isNavigationRequest()) return route.fulfill({ contentType: 'text/html',
        body: '<html><body><div class="header"><input class="video-search-phrase"></div><main></main></body></html>' });
      return route.abort();
    });
    await page.addInitScript(() => localStorage.setItem('tizenprehrajto.tmdbKey', 'development'));
    await page.addInitScript({ path: 'dist/userScript.js' });
    await page.goto('https://prehrajto.cz/oblibena-videa/');
    await page.waitForFunction(() => {
      const card = document.querySelector('.pt-reco-card:focus');
      return card && card.querySelector('img').naturalWidth && card.querySelector('.pt-reco-title').textContent;
    }, null, { timeout: 15000 });
    console.log('TMDB odpovědělo, první poster má název, obrázek a fokus.');
  } finally { await browser.close(); }
}

run().catch(() => { console.error('Živá kontrola selhala. Zkontroluj Chrome, .env a spojení s TMDB.'); process.exitCode = 1; });
