const { test, expect, context, ready, rowsReady, loadMod } = require('./helper');
const { catalog } = require('./catalog');
const root = 'https://prehrajto.cz';
const header = '<meta charset="utf-8"><div class="header"><input class="video-search-phrase"></div>';
const result = (href, title, time = '01:36:00') => '<div class="video-wrapper"><a class="video--link" href="/' + href +
  '"><div class="video__tag--time">' + time + '</div><div class="video__tag--size">2 GB</div><h3 class="video__title">' + title + '</h3></a></div>';

test('výsledky aktualizují dostupnost podle ID, detail odmítne krátké video a smazání zneplatní cache', async ({ browser }) => {
  const ctx = await context(browser);
  await ctx.addInitScript(() => localStorage.setItem('tizenprehrajto.tmdbKey', 'dummy'));
  await ctx.addInitScript(loadMod());
  const page = await ctx.newPage();
  let requests = 0;
  await page.route(root + '/oblibena-videa/', r => r.fulfill({ contentType:'text/html', body: header + '<main></main>' }));
  await page.route('https://api.themoviedb.org/3/discover/**', r => {
    const data = catalog(r.request().url());
    data.results = [catalog('/3/movie/1'), ...data.results.slice(1).map(m => ({...m,release_date:'2010'}))];
    return r.fulfill({ json:data, headers:{'access-control-allow-origin':'*'} });
  });
  await page.route(root + '/hledej/**', r => {
    if (r.request().resourceType() !== 'document') requests++;
    const list = r.request().resourceType() === 'document' ?
      result('a','Shrek 2 2004 SK dabing CZ titulky 1080p') + result('b','Shrek 2 2004 CZ dabing 4K','00:43:00') : result('b','Shrek 2 2004 CZ dabing');
    return r.fulfill({contentType:'text/html',body:header+'<main><div id="snippet-videoListing-videoListingWrapper"><div class="video-listing">'+list+'</div></div></main>'});
  });
  await page.route(root+'/a', r => r.fulfill({contentType:'text/html',body:header+'<main><h1>Video bylo smazáno</h1></main>'}));
  await page.goto(root+'/oblibena-videa/');
  await rowsReady(page);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/hledej/**');
  await ready(page);
  await expect(page.locator('.pt-best a')).toHaveAttribute('href','/a');
  const cached = () => page.evaluate(() => JSON.parse(localStorage.getItem('tizenprehrajto.avail5')||'{}')['tmdb:1']);
  await expect.poll(cached).toMatchObject({n:1, d:0, sub:1,kids:{href:'/a'}});
  const before = requests;
  await page.goBack();
  await rowsReady(page);
  await expect(page.locator('.pt-reco-card:focus .pt-reco-badge--ribbon')).toHaveText('Bez dabingu');
  const card = page.locator('.pt-reco-card:focus');
  await expect(card.locator('.pt-reco-info')).toHaveCount(0);
  const quality = card.locator('.pt-reco-poster .pt-reco-quality');
  await expect(quality).toHaveText('FHD');
  const box = await quality.boundingBox();
  const rating = await card.locator('.pt-reco-rating').boundingBox();
  expect(box.x + box.width).toBeLessThan(rating.x);
  expect(box.y).toBe(rating.y);
  const poster = await card.locator('.pt-reco-poster').boundingBox();
  expect(rating.x + rating.width).toBeCloseTo(poster.x + poster.width - 6, 0);
  expect(box.y).toBeCloseTo(poster.y + 6, 0);
  expect(box.x).toBeGreaterThan(poster.x + poster.width / 2);
  for (const selector of ['.pt-reco-quality', '.pt-reco-rating']) {
    await expect(card.locator(selector)).toHaveCSS('color', 'rgb(255, 180, 0)');
    await expect(card.locator(selector)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.75)');
  }
  await expect(page.locator('.pt-reco-quality:visible')).toHaveCount(1);
  if (process.env.SHOT) await card.screenshot({animations: 'disabled', path: require('path').join(process.env.SHOT, 'quality.png')});
  await page.locator('#pt-profile-switch').click();
  await rowsReady(page);
  await expect(page.locator('.pt-reco-card').first().locator('.pt-reco-badge--ribbon')).toHaveCount(0);
  expect(requests).toBe(before);
  await page.goto(root+'/a');
  await ready(page);
  await expect.poll(cached).toBeUndefined();
});

const movieHtml = header + `<h1 class="title">Kino 2019</h1><div id="video-wrap"><div id="content_video"><video></video></div></div>
<script>
const v = document.querySelector('video');
window.sounds = [{language:'en',label:'Original',enabled:true},{language:'cs',label:'Česky',enabled:false}];
window.videojs = {getPlayer:()=>({audioTracks:()=>sounds})};
window.sources = {tracks:[{src:'/sk.vtt',srclang:'sk',label:'SK',default:true},{src:'/cz.vtt',srclang:'cs',label:'CZ'}]};
Object.defineProperties(v,{duration:{value:6000},currentTime:{value:0,writable:true},paused:{value:false,writable:true}});
v.play=()=>v.dispatchEvent(new Event('play'));
</script>`;

test('zvuk, titulky, paměť, pokračování, začátek a oddělené historie', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.addInitScript(loadMod());
  await page.route(root+'/**', r => {
    const path = new URL(r.request().url()).pathname;
    if (path.endsWith('.vtt')) return r.fulfill({body:'WEBVTT\n\n00:00:00.000 --> 00:00:10.000\n'+path+'\n'});
    return r.fulfill({contentType:'text/html',body:path === '/kino' ? movieHtml : header+'<main><div>'+result('x','Jiné')+'</div></main>'});
  });
  const video = page.locator('video');
  const open = async () => {
    await page.goto(root+'/kino');
    await page.waitForSelector('body.pt-video:not(.pt-paused)',{state:'attached'});
  };
  const time = t => video.evaluate((v,t) => {v.currentTime=t; v.dispatchEvent(new Event('pause'));},t);
  const key = code => page.evaluate(keyCode => window.dispatchEvent(new KeyboardEvent('keydown',{keyCode})),code);
  const sound = () => page.evaluate(() => window.sounds.find(s=>s.enabled).language);
  await open();
  expect(await sound()).toBe('cs');
  await expect(page.locator('#pt-subs')).not.toBeVisible();
  await time(1210);
  await page.goto(root+'/oblibena-videa/');
  await ready(page);
  await expect(page.locator('.pt-hist-progress')).toBeVisible();
  await expect(page.locator('.pt-hist-remaining')).toContainText('80 min');
  await page.locator('#pt-profile-switch').click();
  await expect(page.locator('#pt-history')).toHaveCount(0);
  await open();
  expect(await sound()).toBe('en');
  await expect(video).toHaveJSProperty('currentTime',0);
  await expect(page.locator('#pt-subs')).toContainText('/cz.vtt');
  await key(427);
  await key(428);
  await open();
  expect(await sound()).toBe('cs');
  await expect(page.locator('#pt-subs')).not.toBeVisible();
  await page.evaluate(()=>localStorage.setItem('tizenprehrajto.profile','kids'));
  await open();
  await expect(video).toHaveJSProperty('currentTime',1205);
  await page.keyboard.press('ArrowUp');
  await expect(video).toHaveJSProperty('currentTime',0);
  await time(5990);
  await open();
  await expect(video).toHaveJSProperty('currentTime',0);
});

test('opakované chyby dekodéru mění pořadí pouze na tomto zařízení a úspěch ho obnoví', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.addInitScript(() => sessionStorage.setItem('pt-search-ctx', JSON.stringify({title:'Kino',year:'2019',t:Date.now()})));
  await page.addInitScript(loadMod());
  await page.route(root+'/**', r => r.fulfill({ contentType:'text/html', body:r.request().url().includes('hledej') ?
    header+'<main><div id="snippet-videoListing-videoListingWrapper"><div class="video-listing">'+result('a','Kino 2019 CZ 4K HEVC')+result('b','Kino 2019 CZ 1080p x264')+'</div></div></main>' :
    movieHtml.replace('Kino 2019','Kino 2019 CZ 4K HEVC') }));
  const play = async code => {
    await page.goto(root+'/a');
    await page.waitForSelector('body.pt-video:not(.pt-paused)',{state:'attached'});
    await page.locator('video').evaluate((v, code) => {
      Object.defineProperty(v,'error',{value: code ? {code} : null});
      v.dispatchEvent(new Event(code ? 'error' : 'playing'));
    },code);
  };
  const expected = async href => {
    await page.goto(root+'/hledej/Kino');
    await ready(page);
    await expect(page.locator('.pt-best a')).toHaveAttribute('href',href);
  };
  await play(2);
  await play(3);
  await expected('/a');
  await play(3);
  await expected('/b');
  await play(0);
  await expected('/a');
});

test('nedostupné české titulky nahradí slovenská stopa, ruční vypnutí zůstane', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem('tizenprehrajto.profile','adult'));
  await page.addInitScript(loadMod());
  await page.route(root+'/**', r => {
    const path = new URL(r.request().url()).pathname;
    if(path === '/cz.vtt') return r.fulfill({status:404});
    if(path === '/sk.vtt') return r.fulfill({body:'WEBVTT\n\n00:00:00.000 --> 00:00:10.000\nslovensky\n'});
    return r.fulfill({contentType:'text/html',body:movieHtml});
  });
  await page.goto(root+'/kino');
  await expect(page.locator('#pt-subs')).toContainText('slovensky');
  await page.evaluate(() => {
    for(let i=0;i<2;i++) window.dispatchEvent(new KeyboardEvent('keydown',{keyCode:428}));
  });
  await expect(page.locator('#pt-osd')).toHaveText('Titulky: vypnuto');
  await expect(page.locator('#pt-subs')).not.toBeVisible();
});

test('přepnutí režimu vyřadí čekající kontroly předchozích řad', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    localStorage.setItem('tizenprehrajto.tmdbKey', 'dummy');
    window.__PT_NOW__ = new Date(2026, 4, 1).getTime();
    window.__PT_SCRAPE__ = {perMin:100, concurrency:1};
  });
  await page.addInitScript(loadMod());
  await page.route(root+'/oblibena-videa/', r=>r.fulfill({contentType:'text/html',body:header+'<main></main>'}));
  let adult = false;
  await page.route('https://api.themoviedb.org/3/discover/**', r => {
    const data = catalog(r.request().url());
    data.results = data.results.slice(0,4).map((m,i)=>({...m,id:(adult?50:20)+i,title:(adult?'Nový ':'Starý ')+i,release_date:new Date().getFullYear()+'-01-01'}));
    return r.fulfill({json:data, headers:{'access-control-allow-origin':'*'}});
  });
  const calls = [];
  let release;
  const wait = new Promise(resolve=>{release=resolve;});
  await page.route(root+'/hledej/**', async r=>{
    const title = decodeURIComponent(new URL(r.request().url()).pathname.slice(8));
    calls.push(title);
    if(calls.length===1) await wait;
    await r.fulfill({contentType:'text/html',body:'<div id="snippet-videoListing-videoListingWrapper">'+result('v',title+' '+new Date().getFullYear()+' CZ')+'</div>'});
  });
  await page.goto(root+'/oblibena-videa/');
  await rowsReady(page);
  await expect.poll(()=>calls.length).toBe(1);
  adult = true;
  await page.locator('#pt-profile-switch').click();
  await rowsReady(page);
  release();
  await expect.poll(()=>calls.length).toBe(5);
  expect(calls.slice(1).every(q=>q.startsWith('Nový'))).toBe(true);
});
