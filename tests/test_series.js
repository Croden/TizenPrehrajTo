const { test, expect, context, loadMod } = require('./helper');
const root = 'https://prehrajto.cz';
const header = '<!doctype html><meta charset="utf-8"><div class="header"><input class="video-search-phrase" placeholder="Hledat video"></div>';
const result = (title, href) => '<div class="video-wrapper"><a class="video--link" href="/'+href+'"><span class="video__title">'+title+'</span><span class="video__tag--time">22:00</span></a></div>';
const back = page => page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', {keyCode:10009})));

async function open(browser, history = [], blocked = false) {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  const searches = [];
  await page.addInitScript(list => {
    localStorage.setItem('tizenprehrajto.tmdbKey', 'test-fixture');
    if (!localStorage.getItem('tizenprehrajto.history')) localStorage.setItem('tizenprehrajto.history',JSON.stringify(list));
    sessionStorage.setItem('pt-launched','1');
  }, history);
  await page.addInitScript(loadMod());
  await page.route(root+'/**', r => {
    const path = decodeURIComponent(new URL(r.request().url()).pathname);
    let body = header+'<main><div>'+result('Film','film')+'</div></main>';
    if (path.startsWith('/hledej/')) {
      searches.push(path.slice(8));
      const hit = path.endsWith('South Park 1x2') ? result('South Park S01E02 CZ dabing HD','dil') : '';
      body = header+'<main>'+(blocked ? '' : '<div id="snippet-videoListing-videoListingWrapper"><div class="video-listing">'+
        result('South Park 1x20 CZ dabing 4K','jiny')+hit+'</div></div>')+'</main>';
    }
    if (path === '/dil') body = header+'<h1 class="title">Jiný popisek přehrávače</h1><div id="video-wrap"><div id="content_video"><video></video></div></div>'+
      '<script>Object.defineProperties(document.querySelector("video"),{duration:{value:1320},currentTime:{value:0,writable:true},paused:{value:false}})</script>';
    return r.fulfill({ contentType:'text/html; charset=utf-8', body });
  });
  await page.goto(root+'/oblibena-videa/');
  await expect(page.locator('.pt-reco-switch')).toHaveText('Filmy');
  await page.getByText('Seriály',{exact:true}).click();
  await expect(page.locator('.video-search-phrase')).toHaveAttribute('placeholder','Hledat seriál');
  await expect(page.locator('.pt-reco-card:focus')).toContainText('Simpsonovi');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.pt-reco-card:focus')).toContainText('South Park');
  return { page, searches };
}

test('seriál, historie, řady, hledání 1x2, přehrání a Zpět přes detail na poster', async ({ browser }) => {
  const { page, searches } = await open(browser,[{href:'/stary',title:'South Park 1x1 CZ',finished:true,t:1}]);
  const press = key => page.keyboard.press(key);
  await press('Enter');
  const selected = page.locator('.pt-episode:focus');
  await expect(selected).toContainText('S01E02');
  await expect(page.locator('#pt-series .pt-movie-title')).toContainText('South Park');
  await expect(page.locator('.pt-episode').first()).toContainText('Dokoukáno');
  await press('ArrowRight');
  await expect(selected).toContainText('S02E01');
  await press('ArrowLeft');
  await expect(selected).toContainText('S01E02');
  expect(searches).toEqual([]);
  await press('Enter');
  await expect(page.locator('.pt-best a:focus')).toHaveAttribute('href','/dil');
  expect(searches).toEqual(['South Park S01E02','South Park 1x2']);
  await press('Enter');
  await page.waitForFunction(() => !!localStorage.getItem('tizenprehrajto.series'));
  await page.locator('video').evaluate(v => {v.currentTime=1319; v.dispatchEvent(new Event('pause'));});
  await page.goBack();
  await page.goBack();
  await expect(selected).toContainText('S02E01');
  await press('ArrowLeft');
  await expect(page.locator('.pt-episode').nth(1)).toContainText('Dokoukáno');
  await back(page);
  await expect(page.locator('.pt-reco-card:focus')).toContainText('South Park');
  await press('ArrowUp');
  await expect(page.locator('.pt-reco-row').first().locator('.pt-reco-card:focus')).toContainText('South Park');
  await press('ArrowUp');
  await expect(page.locator('.pt-series-switch')).toBeFocused();
  await press('ArrowLeft');
  await press('Enter');
  await expect(page.locator('.pt-reco-switch')).toHaveClass(/pt-switch--active/);
  await expect(page.locator('.video-search-phrase')).toHaveAttribute('placeholder','Hledat video');
});

test('vyhledání seriálu podle názvu, při omezení webu se nepřepíná dotaz', async ({browser}) => {
  const {page, searches} = await open(browser, [], true);
  await page.fill('input','South Park');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-reco-card:focus')).toContainText('South Park');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-episode:focus')).toContainText('S01E01');
  await page.keyboard.press('Enter');
  await expect(page.locator('#pt-blocked')).toBeVisible();
  expect(searches).toEqual(['South Park S01E01']);
  await page.goBack();
  await expect(page.locator('.pt-episode:focus')).toContainText('S01E01');
  await expect(page.locator('.video-search-phrase')).toHaveValue('South Park');
  await back(page);
  await back(page);
  await expect(page.locator('.video-search-phrase')).toHaveValue('');
});

test('pozdní odpověď nepřepíše řadu a návrat bez přehrání zachová ruční výběr', async ({browser}) => {
  const { page } = await open(browser);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let started;
  const pending = new Promise(resolve => { started = resolve; });
  await page.route('**/tv/2190/season/1?**', async route => {
    started();
    await gate;
    return route.fallback();
  }, {times:1});
  await page.keyboard.press('Enter');
  await pending;
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const selected = page.locator('.pt-episode:focus');
  await expect(selected).toContainText('S02E01');
  const response = page.waitForResponse('**/tv/2190/season/1?**');
  release();
  await response;
  await page.keyboard.press('ArrowRight');
  await expect(selected).toContainText('S02E02');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted:true})));
  await expect(selected).toContainText('S02E02');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-no-episode')).toBeVisible();
  await expect(page.locator('.video-wrapper:visible')).toHaveCount(0);
  await page.goBack();
  await expect(selected).toContainText('S02E02');
});

test('rozkoukaný díl se drží v profilu i po obměně historie videí', async ({browser}) => {
  const {page} = await open(browser);
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-episode:focus')).toContainText('S01E01');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-best a:focus')).toHaveAttribute('href','/dil');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !!localStorage.getItem('tizenprehrajto.series'));
  await page.locator('video').evaluate(v => {v.currentTime=530; v.dispatchEvent(new Event('pause'));});
  await page.goBack();
  await page.evaluate(() => localStorage.setItem('tizenprehrajto.history','[]'));
  await page.goBack();
  await expect(page.locator('.pt-episode:focus')).toContainText('S01E02');
  await expect(page.locator('.pt-episode:focus')).toContainText('Rozkoukáno');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-best a:focus')).toHaveAttribute('href','/dil');
  await page.keyboard.press('Enter');
  await expect(page.locator('video')).toHaveJSProperty('currentTime',525);
  await page.goBack();
  await page.goBack();
  await expect(page.locator('.pt-episode:focus')).toContainText('Rozkoukáno');
  await back(page);
  await expect(page.locator('.pt-reco-row-title').first()).toHaveText('Naposledy sledované seriály');
  await expect(page.locator('.pt-reco-row:visible')).toHaveCount(8);
  await page.click('#pt-profile-switch');
  await expect(page.locator('.pt-reco-row-title').first()).toHaveText('Komedie');
  await page.locator('.pt-reco-card').nth(2).click();
  await expect(page.locator('.pt-episode:focus')).toContainText('S01E01');
  await expect(page.locator('.pt-episode-state')).toHaveCount(0);
});

test('opožděná hlavička a ruční úprava dotazu nepřesměruje na jiný formát epizody', async ({browser}) => {
  const {page, searches} = await open(browser);
  await page.evaluate(() => {
    const field = document.querySelector('.video-search-phrase');
    field.outerHTML = '<input class="video-search-phrase" placeholder="Dotaz">';
  });
  await expect(page.locator('.video-search-phrase')).toHaveAttribute('placeholder','Hledat seriál');
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-episode:focus')).toContainText('S01E01');
  await page.keyboard.press('Enter');
  await page.waitForSelector('body.pt-search.pt-ready',{state:'attached'});
  await page.fill('input','Ruční úprava');
  await page.waitForTimeout(550);
  expect(searches).toEqual(['South Park S01E01']);
  await expect(page.locator('input')).toHaveValue('Ruční úprava');
});

test('osm sekcí s rozdílnými prvními postery a známými komediemi v obou režimech', async ({ browser }) => {
  const { page } = await open(browser);
  for (const adult of [false, true]) {
    const rows = page.locator('.pt-reco-row:visible');
    if (adult) await page.click('#pt-profile-switch');
    await expect(rows).toHaveCount(8);
    await expect(page.locator('.pt-reco-strip .pt-reco-card:first-child')).toHaveCount(8);
    const names = await rows.locator('.pt-reco-row-title').allTextContents();
    expect(names.slice(0,2)).toEqual(['Komedie', 'České seriály']);
    expect(names).toContain(adult ? 'Krimi' : 'Pro děti');
    expect(names[2]).toBe('Nové seriály');
    expect(names[5]).toBe('Populární');
    await expect(page.locator('.pt-reco-row')).toHaveCount(16);
    const first = await page.locator('.pt-reco-strip .pt-reco-card:first-child .pt-reco-title').allTextContents();
    expect(new Set(first).size).toBe(8);
    expect((await rows.first().locator('.pt-reco-title').allTextContents()).slice(0,3))
      .toEqual(['Simpsonovi','Teorie velkého třesku','South Park']);
    await expect(rows.nth(1).locator('.pt-reco-title').first()).toHaveText('Pat a Mat');
  }
});

test('hodnocení patří konkrétnímu dílu vpravo nahoře a bez hlasů se nezobrazí', async ({browser}) => {
  const { page } = await open(browser);
  await page.route('**/tv/2190/season/1?**', r => r.fulfill({
    json: { episodes: [
      { episode_number: 1, vote_average: 7.864 },
      { episode_number: 2, vote_average: 9 },
      { episode_number: 3, vote_average: 0 },
      { episode_number: 4 }
    ] }, headers: {'access-control-allow-origin':'*'}
  }));
  await page.keyboard.press('Enter');
  const pictures = page.locator('.pt-episode-picture');
  const first = pictures.first().locator('.pt-reco-rating');
  const second = pictures.nth(1).locator('.pt-reco-rating');
  await expect(first).toHaveText('★ 7.9');
  await expect(first).toBeVisible();
  const image = await pictures.first().boundingBox();
  const badge = await first.boundingBox();
  expect(badge.y - image.y).toBeCloseTo(6);
  expect(image.x + image.width - badge.x - badge.width).toBeCloseTo(6);
  await pictures.nth(1).hover();
  await expect(second).toBeVisible();
  await expect(second).toHaveText('★ 9.0');
  await page.mouse.move(0, 0);
  await page.keyboard.press('ArrowRight');
  await expect(first).toBeHidden();
  await expect(second).toBeVisible();
  await expect(pictures.locator('.pt-reco-rating')).toHaveCount(2);
});

test('mřížka epizod s náhledy, skok po pěti, poslední krátký řádek a rychlá změna řady', async ({browser}) => {
  const { page } = await open(browser);
  await page.route('**/tv/2190/season/1?**', r => r.fulfill({
    json: { episodes: Array.from({length: 37}, (_,i) => ({
      episode_number: i+1, name: 'Díl '+(i+1), overview:'Popis dílu', runtime:23,
      still_path: i === 1 ? null : '/still-'+i+'.jpg'
    })) }, headers: {'access-control-allow-origin':'*'}
  }));
  const press = key => page.keyboard.press(key);
  await press('Enter');
  const selected = page.locator('.pt-episode:focus');
  const tiles = page.locator('.pt-episode');
  await expect(selected).toContainText('S01E01');
  await expect(page.locator('.pt-series-help')).toHaveCount(0);
  await expect(selected.locator('img')).toHaveAttribute('src',/still-0.jpg$/);
  await expect(tiles.nth(1).locator('img')).toHaveAttribute('src',/scene-2190.jpg$/);
  await expect(tiles.nth(36).locator('img[src]')).toHaveCount(0);
  const coords = await tiles.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
  expect(coords.filter(y => y === coords[0])).toHaveLength(5);
  await press('ArrowRight');
  await expect(selected).toContainText('S01E02');
  await press('ArrowDown');
  await expect(selected).toContainText('S01E07');
  await press('ArrowRight');
  for (let i=0; i<6; i++) await press('ArrowDown');
  await expect(selected).toContainText('S01E37');
  await expect(selected.locator('img')).toHaveAttribute('src',/still-36.jpg$/);
  await expect(selected).toBeInViewport();
  for (let i=0; i<8; i++) await press('ArrowUp');
  await expect(page.locator('.pt-season-active')).toBeFocused();
  await press('ArrowRight');
  await expect(page.locator('.pt-season-active')).toHaveText('Řada 2');
  await press('ArrowDown');
  await expect(selected).toContainText('S02E01');
});

test('druhá osmička se načte při přechodu, dětský režim vynechá krimi i v ostatních žánrech', async ({ browser }) => {
  const { page } = await open(browser);
  const loaded = () => page.evaluate(() => performance.getEntriesByType('resource')
    .map(entry => new URL(entry.name)).filter(url => url.pathname === '/3/discover/tv')
    .map(url => [url.searchParams.get('with_genres'), url.searchParams.get('without_genres')]));
  await expect.poll(loaded).toHaveLength(8);
  const selected = page.locator('.pt-reco-card:focus');
  // Dokončení síťových požadavků ještě nezaručuje vykreslení posterů.
  const rows = page.locator('.pt-reco-row:visible');
  await expect(rows.filter({ has: page.locator('.pt-reco-card') })).toHaveCount(8);
  for (let i=0; i<8; i++) {
    await expect(rows.nth(i).locator('.pt-reco-card:focus')).toBeVisible();
    await page.keyboard.press('ArrowDown');
  }
  await expect(selected).toBeVisible();
  const names = page.locator('.pt-reco-row-title:visible');
  await expect(names).toHaveCount(8);
  await expect(names.first()).toHaveText('Minisérie na víkend');
  await expect(names.nth(2)).toHaveText('Seriálová klasika');
  await expect(names.nth(5)).toHaveText('Vysoce hodnocené');
  await expect.poll(loaded).toHaveLength(16);
  const requests = await loaded();
  expect(requests.every(([genre, excluded]) => genre !== '80' && excluded === '80')).toBe(true);
  expect(requests).toContainEqual(['35','80']);
  await page.keyboard.press('ArrowUp');
  await expect(names.first()).toHaveText('Komedie');
  await page.click('#pt-profile-switch');
  await expect.poll(loaded).toHaveLength(24);
  expect((await loaded()).slice(16)).toContainEqual(['80', null]);
});
