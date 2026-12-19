const { test, expect, context, ready, rowsReady, loadMod, pauseTimers } = require('./helper');
const { catalog } = require('./catalog');
const root = 'https://prehrajto.cz';
const cs = 'Červená želva';
const en = 'The Red Turtle';
const header = '<meta charset="utf-8"><div class="header"><input class="video-search-phrase"></div>';
const cors = { 'access-control-allow-origin': '*' };
const cached = page => page.evaluate(() => JSON.parse(localStorage.getItem('tizenprehrajto.avail5') || '{}')['tmdb:901']);

async function start(browser, adult, titles, options = {}) {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.addInitScript(adult => {
    localStorage.setItem('tizenprehrajto.tmdbKey','test');
    localStorage.setItem('tizenprehrajto.profile', adult ? 'adult' : 'kids');
    window.__PT_SCRAPE__ = {perMin:100, concurrency:1, zeroRecheck:120, pause:250};
  }, adult);
  await page.addInitScript(loadMod());
  const movie = { ...catalog('/3/movie/901'), title:cs, original_title:options.fr ? 'La Tortue rouge' : en,
    original_language:options.fr ? 'fr' : 'en', release_date:'2016-01-01', genre_ids:[16] };
  await page.route(root+'/oblibena-videa/',r=>r.fulfill({ contentType:'text/html', body:header+'<main></main>' }));
  await page.route('**/3/discover/**',r=>r.fulfill({ headers:cors,json:{results:[movie],total_pages:1} }));
  const requests = { fetch:[], pages:[], translations:0 };
  await page.route('**/3/movie/901?*',r=>{
    const translation = new URL(r.request().url()).searchParams.get('language') === 'en-US';
    if (translation) requests.translations++;
    return r.fulfill({headers:cors,json:translation ? {...movie,title:en} : movie});
  });
  await page.route(root+'/hledej/**',r=>{
    const q = decodeURIComponent(new URL(r.request().url()).pathname.slice(8));
    const document = r.request().resourceType() === 'document';
    (document ? requests.pages : requests.fetch).push(q);
    const title = titles[q];
    if (title === 'blocked') return r.fulfill({ contentType:'text/html',body:header+'<main></main>' });
    if (title === 429) return r.fulfill({status:429});
    const result = title ? '<div class="video-wrapper"><a class="video--link" href="/film"><h3 class="video__title">'+title+'</h3></a></div>' : '';
    return r.fulfill({ contentType:'text/html',body:header+'<main><div id="snippet-videoListing-videoListingWrapper"><div class="video-listing">'+result+'</div></div></main>' });
  });
  await page.goto(root+'/oblibena-videa/');
  await rowsReady(page);
  return {page,requests};
}

for (const adult of [false,true]) {
  const first = adult ? en : cs;
  const other = adult ? cs : en;
  test(first+' stačí při shodě, druhý dotaz se neposílá', async ({browser})=>{
    const {page,requests} = await start(browser,adult,{[first]:first+' 2016 CZ tit 4K'},{fr:true});
    await expect.poll(()=>cached(page)).toMatchObject({n:1});
    expect(requests.fetch).toEqual([first]);
    expect(requests.translations).toBe(adult ? 1 : 0);
    await page.keyboard.press('Enter');
    await expect(page.locator('.pt-best a')).toBeFocused();
    expect(requests.pages).toEqual([first]);
    await expect(page.locator('#pt-language-switch')).toHaveText(adult ? 'CZ' : 'EN');
  });
  test(first+' bez správného filmu dohledá '+other+' a rovnou otevře funkční dotaz', async ({browser})=>{
    const {page,requests} = await start(browser,adult,{[first]:adult ? '' : first+' 2 2020', [other]:other+' 2016 720p CZ'});
    await expect.poll(()=>cached(page)).toMatchObject({n:1});
    expect(requests.fetch).toEqual([first,other]);
    await expect(page.locator('.pt-reco-card:focus .pt-reco-quality')).toHaveText('HD');
    await page.keyboard.press('Enter');
    await expect(page.locator('.pt-best a')).toBeFocused();
    expect(requests.pages).toEqual([other]);
    await page.locator('#pt-language-switch').click();
    await expect(page.locator('#pt-language-switch')).toHaveText(adult ? 'CZ' : 'EN');
    await ready(page);
    expect(requests.pages).toEqual([other,first]);
    await page.goBack();
    await rowsReady(page);
  });
  test('OK před kontrolou začne '+first+' a při neúspěchu zkusí '+other+' jen jednou',async({browser})=>{
    const {page,requests} = await start(browser,adult,{[other]:other+' 2016 CZ dabing'});
    await page.keyboard.press('Enter');
    await expect(page.locator('.pt-best a')).toBeFocused();
    expect(requests.pages).toEqual([first,other]);
    await page.goBack();
    await rowsReady(page);
    await expect(page.locator('.pt-reco-card:focus .pt-reco-title')).toHaveText(cs);
  });
}
test('Pomalý detail filmu nepředá první fokus původní kartě webu', async ({browser}) => {
  const {page} = await start(browser,false,{[cs]:cs+' 2016 CZ dabing 1080p'});
  await pauseTimers(page);
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('**/3/movie/901?*', async route => {
    await pending;
    await route.fallback();
  });
  await page.keyboard.press('Enter');
  await page.waitForURL('**/hledej/'+encodeURIComponent(cs));
  await page.clock.runFor(400);
  const earlyFocus = await page.locator('.video-wrapper a:focus').count();
  release();
  await expect(page.locator('#pt-movie')).toBeAttached();
  await page.clock.runFor(200);
  await expect(page.locator('.pt-best a')).toBeFocused();
  expect(earlyFocus).toBe(0);
});

for (const editing of [false,true]) {
  test('Po přechodu na angličtinu pozdní výsledky '+(editing ? 'nepřeruší psaní' : 'dostanou doporučení a fokus'), async ({browser}) => {
    const {page,requests} = await start(browser,false,{}, {fr:true});
    await page.keyboard.press('Enter');
    await page.waitForURL('**/hledej/'+encodeURIComponent(en));
    await ready(page);
    const input = page.locator('input.video-search-phrase');
    if (editing) await input.fill('Jiný dotaz');
    await page.locator('.video-listing').evaluate((listing,title) => {
      listing.innerHTML = ['720p','4K'].map(q => '<div class="video-wrapper"><a class="video--link" href="/'+q+
        '"><h3 class="video__title">'+title+' 2016 CZ dabing '+q+'</h3></a></div>').join('');
    },en);
    const best = page.locator('.pt-best a');
    await expect(best).toHaveAttribute('href','/4K');
    await expect(editing ? input : best).toBeFocused();
    await expect.poll(()=>cached(page)).toMatchObject({query:en,n:2,other:{query:cs,n:0}});
    // Počet karet i první originál zůstanou stejné, změní se jen druhý.
    await page.locator('.video-wrapper:not(.pt-best)').last().evaluate(card => {
      card.outerHTML = card.outerHTML.replace(/4K/g,'480p');
    });
    await expect(best).toHaveAttribute('href','/720p');
    await expect(editing ? input : best).toBeFocused();
    expect(requests.pages).toEqual([cs,en]);
  });
}

test('Pozdní alternativní název doplní doporučení i v nezměněném anglickém výpisu', async ({browser}) => {
  const {page} = await start(browser,false,{[en]:'Red Turtle 2016 CZ dabing'});
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  await page.route('**/3/movie/901?*', async route => {
    if (!page.url().endsWith(encodeURIComponent(en))) return route.fallback();
    await pending;
    await route.fulfill({headers:cors,json:{id:901,title:cs,alternative_titles:{titles:[{iso_3166_1:'US',title:'Red Turtle'}]}}});
  });
  await page.keyboard.press('Enter');
  await page.waitForURL('**/hledej/'+encodeURIComponent(en));
  await ready(page);
  await expect(page.locator('.video-wrapper a')).toBeFocused();
  release();
  await expect(page.locator('.pt-best a')).toBeFocused();
});

test('Druhý název při omezení nikdy neznamená nedostupnost',async({browser})=>{
  const titles = {[cs]:'Jiný film 2016', [en]:429};
  const {page,requests} = await start(browser,false,titles);
  await expect.poll(()=>requests.fetch.length).toBeGreaterThanOrEqual(2);
  expect(await cached(page)).toBeUndefined();
  titles[en] = en+' 2016 CZ';
  await expect.poll(()=>cached(page)).toMatchObject({n:1});
  expect(requests.fetch.filter(q=>q===cs)).toHaveLength(1);
});
test('Oba názvy bez výsledků, ruční dotaz a omezení webu nezpůsobí smyčku',async({browser})=>{
  const titles = {};
  const {page,requests} = await start(browser,true,titles);
  await expect.poll(()=>cached(page)).toMatchObject({n:0});
  expect(requests.fetch).toEqual([en,cs,en,cs]);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/hledej/'+encodeURIComponent(cs));
  await ready(page);
  expect(requests.pages).toEqual([en,cs]);
  await page.goBack();
  await rowsReady(page);
  titles[en]='blocked';
  await page.keyboard.press('Enter');
  await expect(page.locator('#pt-blocked')).toBeVisible();
  expect(requests.pages).toEqual([en,cs,en]);
});

test('Přepnutí režimu načte druhý dotaz jen jednou a při návratu obnoví správnou kvalitu',async({browser})=>{
  const {page,requests} = await start(browser,false,{[cs]:cs+' 2016 CZ dabing 720p',[en]:en+' 2016 CZ tit 4K'});
  const quality = page.locator('.pt-reco-card:focus .pt-reco-quality');
  const switchMode = async () => {
    await page.locator('#pt-profile-switch').click();
    await rowsReady(page);
    await page.locator('.pt-reco-card').first().focus();
  };
  await expect(quality).toHaveText('HD');
  await switchMode();
  await expect(quality).toHaveText('4K');
  await switchMode();
  await expect(quality).toHaveText('HD');
  await page.waitForTimeout(420);
  expect(requests.fetch).toEqual([cs,en]);
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-best a')).toBeFocused();
  expect(requests.pages).toEqual([cs]);
});

test('Neúspěšný druhý dotaz využije již nalezený film bez dalšího stažení',async({browser})=>{
  const {page,requests} = await start(browser,false,{[cs]:cs+' 2016 CZ 720p',[en]:'Krátký film 2000'});
  await expect.poll(()=>cached(page)).toMatchObject({n:1});
  await page.locator('#pt-profile-switch').click();
  await rowsReady(page);
  await page.locator('.pt-reco-card').first().focus();
  await expect.poll(()=>cached(page)).toMatchObject({n:1,other:{n:0}});
  expect(requests.fetch).toEqual([cs,en]);
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-best a')).toBeFocused();
  expect(requests.pages).toEqual([cs]);
});

test('Neanglický film při chybě překladu nepřijde o české výsledky',async({browser})=>{
  const {page,requests} = await start(browser,true,{[cs]:cs+' 2016 CZ tit 4K'},{fr:true});
  await page.route(/\/3\/movie\/901\?.*language=en-US/,r=>r.abort());
  await expect.poll(()=>cached(page)).toMatchObject({n:1});
  expect(requests.fetch).toEqual([cs]);
  await page.keyboard.press('Enter');
  await expect(page.locator('.pt-best a')).toBeFocused();
  expect(requests.pages).toEqual([cs]);
});

test('Po starém neúspěšném hledání jen v češtině je potřeba ověřit i angličtinu', async ({browser})=>{
  const {page,requests} = await start(browser,false,{[en]:en+' 2016 1080p CZ tit'});
  await page.evaluate(() => {
    localStorage.setItem('tizenprehrajto.avail5',JSON.stringify({'tmdb:901':{n:0,d:0,t:Date.now()}}));
    sessionStorage.removeItem('pt-launched');
  });
  await page.reload();
  await rowsReady(page);
  await expect(page.locator('.pt-reco-card:focus .pt-reco-badge--ribbon')).not.toHaveText('Nedostupné');
  await expect.poll(()=>cached(page)).toMatchObject({n:1});
  expect(requests.fetch).toEqual([en]);
});

test('Čekání na překlad neotevře opuštěný poster',async({browser})=>{
  const {page,requests} = await start(browser,true,{}, {fr:true});
  let release;
  const wait = new Promise(resolve=>{release=resolve;});
  await page.route(/\/3\/movie\/901\?.*language=en-US/,async r=>{
    await wait;
    await r.fulfill({headers:cors,json:{title:en}});
  });
  const translation=page.waitForRequest(/\/3\/movie\/901\?.*language=en-US/);
  await page.keyboard.press('Enter');
  await translation;
  await page.keyboard.press('ArrowDown');
  release();
  await page.waitForTimeout(300);
  expect(requests.pages).toEqual([]);
  await expect(page.locator('.pt-reco-row').nth(1).locator('.pt-reco-card').first()).toBeFocused();
});
