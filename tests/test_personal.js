const { test, expect, context, ready, rowsReady, loadMod } = require('./helper');
const { catalog } = require('./catalog');
const root = 'https://prehrajto.cz';
const cs = 'Spider-Man: Zbrusu nový den';
const en = 'Spider-Man: Brand New Day';
const header = '<meta charset="utf-8"><div class="header"><div class="top-bar-right"><div class="suggest-wrapper">' +
  '<input type="search" class="video-search-phrase" style="height:50px" value="QUERY"></div></div></div>';
const json = (route, data) => route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
const film = (id, title, genres = [16]) => ({ ...catalog('/3/movie/' + id), title, original_title: title, genre_ids: genres });

async function setup(browser) {
  const ctx = await context(browser);
  await ctx.addInitScript(() => localStorage.setItem('tizenprehrajto.tmdbKey', 'dummy'));
  await ctx.addInitScript(loadMod());
  const page = await ctx.newPage();
  await page.route(root + '/oblibena-videa/', r => r.fulfill({ contentType: 'text/html', body: header + '<main></main>' }));
  await page.route(root + '/hledej/**', r => {
    const title = decodeURIComponent(new URL(r.request().url()).pathname.slice(8));
    return r.fulfill({ contentType: 'text/html', body: header.replace('QUERY', title) +
      '<main><div id="snippet-videoListing-videoListingWrapper"><div class="video-listing"><div class="video-wrapper">' +
      '<a class="video--link" href="/film"><h3 class="video__title">' + title + ' 2010 CZ dabing 4K</h3></a></div></div></div></main>' });
  });
  return page;
}

test('Hledání CZ → EN → CZ zachová film, vybranou verzi i návrat k posteru', async ({ browser }) => {
  const page = await setup(browser);
  const movie = { ...film(50, cs), original_title: en, original_language: 'en' };
  await page.route('**/3/discover/**', r => json(r, { results: [movie], total_pages: 1 }));
  await page.route('**/3/movie/50?*', r => json(r, movie));
  await page.goto(root + '/oblibena-videa/');
  await rowsReady(page);
  await page.keyboard.press('Enter');
  const button = page.locator('#pt-language-switch');
  const input = page.locator('.video-search-phrase');
  await expect(button).toHaveText('EN');
  await expect(button.locator('svg')).toBeVisible();
  expect((await button.boundingBox()).x).toBeLessThan((await input.boundingBox()).x);
  await expect(page.locator('.pt-best a')).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(input).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(button).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(input).toBeFocused();
  await input.evaluate(el => el.setSelectionRange(2, 2));
  await page.keyboard.press('ArrowLeft');
  await expect(input).toBeFocused();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowLeft');
  await expect(button).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button).toHaveText('CZ');
  await expect(input).toHaveValue(en);
  await expect(page.locator('.pt-best a')).toBeFocused();
  await button.click();
  await expect(input).toHaveValue(cs);
  await expect(button).toHaveText('EN');
  await page.goBack();
  await rowsReady(page);
  await expect(page.locator('.pt-reco-card:focus .pt-reco-title')).toHaveText(cs);
});

test('Neanglický originál použije anglický překlad, shodné názvy přepínač nemají', async ({ browser }) => {
  const page = await setup(browser);
  const movie = { ...film(51, 'Cesta do fantazie'), original_title: '千と千尋の神隠し', original_language: 'ja' };
  await page.route('**/3/search/movie?*', r => json(r, { results: [movie, film(52, 'Kino')] }));
  await page.route('**/3/movie/51?*', r => json(r, new URL(r.request().url()).searchParams.get('language') === 'en-US'
    ? { ...movie, title: 'Spirited Away' } : movie));
  await page.goto(root + '/hledej/' + encodeURIComponent(movie.title));
  await page.locator('#pt-language-switch').click();
  await expect(page.locator('input')).toHaveValue('Spirited Away');
  await expect(page.locator('#pt-language-switch')).toHaveText('CZ');
  await page.goto(root + '/hledej/Kino');
  await ready(page);
  await expect(page.locator('#pt-movie')).toBeVisible();
  await expect(page.locator('#pt-language-switch')).toHaveCount(0);
});

test('Pro vás střídá historii s oblíbenými, vyřadí zhlédnuté, duplicity a horory a obnoví výběr', async ({ browser }) => {
  const page = await setup(browser);
  await page.addInitScript(() => {
    if (localStorage.getItem('tizenprehrajto.history')) return;
    localStorage.setItem('tizenprehrajto.history', JSON.stringify([{ href:'/a', title:'Viděný', tmdbId:61 }, { href:'/b', title:'Shrek 2 2004 CZ' }]));
    localStorage.setItem('tizenprehrajto.favTitles', JSON.stringify(['sam doma 1990']));
    localStorage.setItem('tizenprehrajto.favHrefs', JSON.stringify(['/sam']));
    localStorage.setItem('tizenprehrajto.favTitlesAt', String(Date.now()));
  });
  await page.route('**/3/movie/*/recommendations?*', r => {
    const id = Number(new URL(r.request().url()).pathname.split('/')[3]);
    return json(r, { total_pages:1, results: [film(61,'Viděný'), film(1,'Shrek 2'), film(65,'Horor',[27,16]),
      film(70+id,'Podobný ' + id), film(200,'Společný')] });
  });
  await page.goto(root+'/oblibena-videa/');
  await rowsReady(page);
  const titles = page.locator('.pt-reco-row').nth(3).locator('.pt-reco-title');
  await expect(titles.nth(0)).toHaveText('Podobný 61');
  await expect(titles.nth(1)).toHaveText('Podobný 1');
  await expect(titles.nth(2)).toHaveText('Podobný 3');
  await expect(titles.filter({hasText:'Společný'})).toHaveCount(1);
  await expect(titles.filter({hasText:/Viděný|Shrek|Horor/})).toHaveCount(0);
  await titles.first().click();
  await page.waitForURL('**/hledej/**');
  await page.evaluate(() => localStorage.setItem('tizenprehrajto.history','[]'));
  await page.goBack();
  await rowsReady(page);
  await expect(page.locator('.pt-reco-card:focus .pt-reco-title')).toHaveText('Podobný 61');
});

test('Pro vás použije jen historii aktivního profilu a při výpadku nabídne dostupné tipy', async ({ browser }) => {
  const page = await setup(browser);
  await page.addInitScript(() => {
    localStorage.setItem('tizenprehrajto.history', JSON.stringify([{href:'/a', title:'Viděný', tmdbId:61}]));
    localStorage.setItem('tizenprehrajto.history.adult', JSON.stringify([{href:'/b', title:'Jiný', tmdbId:62}]));
  });
  const calls = [];
  await page.route('**/3/movie/*/recommendations?*', r => {
    const id = Number(new URL(r.request().url()).pathname.split('/')[3]);
    calls.push(id);
    return id === 61 ? r.abort() : json(r, {results:[film(63,'Horor pro dospělé',[27])], total_pages:1});
  });
  await page.goto(root+'/oblibena-videa/');
  await rowsReady(page);
  const title = page.locator('.pt-reco-row').nth(3).locator('.pt-reco-title').first();
  await expect(title).toContainText('Příběh');
  expect(calls).toEqual([61]);
  await page.locator('#pt-profile-switch').click();
  await rowsReady(page);
  await expect(title).toHaveText('Horor pro dospělé');
  expect(calls).toEqual([61,62]);
});

test('Po přehrání anglické verze se uloží stejné ID filmu do historie', async ({ browser }) => {
  const page = await setup(browser);
  const movie = { ...film(50, cs), original_title: en, original_language: 'en' };
  await page.route('**/3/search/movie?*', r => json(r, {results:[movie]}));
  await page.route('**/3/movie/50?*', r => json(r, movie));
  await page.route(root+'/film', r => r.fulfill({ contentType:'text/html', body: header +
    '<h1 class="title">' + en + '</h1><div id="video-wrap"><div id="content_video"><video></video></div></div>' +
    '<script>Object.defineProperty(document.querySelector("video"),"paused",{value:false});</script>' }));
  await page.goto(root+'/hledej/'+encodeURIComponent(en));
  await expect(page.locator('#pt-language-switch')).toHaveText('CZ');
  await page.locator('a.video--link').first().click();
  await page.waitForURL('**/film');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tizenprehrajto.history') || '[]')[0]?.tmdbId)).toBe(50);
});
