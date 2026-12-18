const { test, expect, context, rowsReady, loadMod } = require('./helper');

const html = '<!doctype html><html><body><div class="header"><input class="video-search-phrase"></div><main></main></body></html>';

test('500 stisků na pomalém CPU, počet karet, obrázků a práce v klidu', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Performance.enable');
  let covers = 0;
  const backgrounds = new Set();
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.hostname !== 'image.tmdb.org') return;
    if (url.pathname.includes('w1280')) backgrounds.add(url.pathname);
    else covers++;
  });
  await page.route('https://prehrajto.cz/**', r => r.fulfill({ contentType: 'text/html', body: html }));
  await page.addInitScript(() => {
    delete HTMLImageElement.prototype.loading;
    localStorage.setItem('tizenprehrajto.tmdbKey', 'dummy');
    window.scans = 0;
    const select = Document.prototype.querySelectorAll;
    Document.prototype.querySelectorAll = function (selector) {
      if (/^main a,|^a\.video--link$|^\.header__links li/.test(selector)) window.scans++;
      return select.call(this, selector);
    };
    window.latencies = [];
    window.firstFocus = 0;
    document.addEventListener('focus', e => {
      if (!window.firstFocus && e.target.matches('.pt-reco-card')) window.firstFocus = performance.now();
    }, true);
  });
  await page.addInitScript(loadMod());
  await page.goto('https://prehrajto.cz/oblibena-videa/');
  await rowsReady(page);
  await page.waitForSelector('.pt-reco-layer--on');
  const first = await page.evaluate(() => window.firstFocus);
  expect(first).toBeGreaterThan(0);
  expect(first).toBeLessThan(5000);
  const initialCovers = covers;
  expect(initialCovers).toBeGreaterThan(0);
  expect(initialCovers).toBeLessThanOrEqual(55);
  const measure = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    const { metrics } = await cdp.send('Performance.getMetrics');
    const metric = name => metrics.find(m => m.name === name).value;
    return { heap: metric('JSHeapUsedSize'), nodes: metric('Nodes'), listeners: metric('JSEventListeners') };
  };
  const initial = await measure();
  const scans = await page.evaluate(() => window.scans);
  // Dvě periody původního pollingu. Čas neurychlovat, měří se skutečná nečinnost.
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.scans)).toBe(scans);

  backgrounds.clear();
  const advance = async count => page.evaluate(async count => {
    for (let i = 0; i < count; i++) {
      const start = performance.now();
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, keyCode: 39 }));
      await new Promise(resolve => requestAnimationFrame(resolve));
      window.latencies.push(performance.now() - start);
    }
  }, count);
  for (let n = 0; n < 500; n += 5) {
    await page.waitForFunction(i => document.activeElement.__ptState.movies.length > i, n + 5);
    await advance(5);
    if (n === 15) {
      await page.waitForFunction(() => document.querySelector('.pt-reco-layer--on').style.backgroundImage.includes(document.activeElement.__ptMovie.backdrop));
      expect(backgrounds.size).toBeLessThanOrEqual(3);
    }
  }
  await page.waitForFunction(() => document.activeElement.parentNode.__ptScroll.target === null);
  const end = await measure();
  const result = await page.evaluate(() => {
    const el = document.activeElement;
    const row = el.__ptState;
    const values = window.latencies.sort((a, b) => a - b);
    return { index: el.__ptIdx, attached: row.strip.querySelectorAll('.pt-reco-card').length,
      views: Object.keys(row.views).length, total: row.movies.length,
      p95: values[Math.floor(values.length * 0.95)], max: values[values.length - 1] };
  });
  console.log({ first, initialCovers, initial, end, result });
  expect(result.index).toBe(500);
  expect(result.views).toBe(result.attached);
  expect(result.views).toBeLessThanOrEqual(33);
  expect(end.listeners - initial.listeners).toBeLessThan(30);
  expect(end.nodes - initial.nodes).toBeLessThan(1200);
  expect(end.heap - initial.heap).toBeLessThan(8 * 1024 * 1024);
  expect(result.p95).toBeLessThan(150);
  await ctx.close();
});

test('mřížka se 100 videi změří každé video jednou za krok', async ({ browser }) => {
  const ctx = await context(browser);
  await ctx.addInitScript(loadMod());
  const page = await ctx.newPage();
  const items = Array.from({ length: 100 }, (_, i) =>
    `<a class="video--link" href="/${i}" style="display:inline-block;width:18%;height:100px">${i}</a>`).join('');
  await page.route('https://prehrajto.cz/**', r => r.fulfill({ contentType: 'text/html',
    body: html.replace('<main>', '<main><div id="snippet-videoListing-videoListingWrapper">' + items + '</div>') }));
  await page.goto('https://prehrajto.cz/hledej/test');
  await page.waitForSelector('a.video--link:focus');
  const counts = await page.evaluate(() => {
    const rect = Element.prototype.getBoundingClientRect;
    let count = 0;
    Element.prototype.getBoundingClientRect = function () { count++; return rect.call(this); };
    return [39, 40].map(keyCode => {
      count = 0;
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, keyCode }));
      return { count, target: document.activeElement.textContent };
    });
  });
  console.log(counts);
  expect(counts.map(c => c.target)).toEqual(['1', '6']);
  for (const step of counts) expect(step.count).toBeLessThanOrEqual(106);
  await ctx.close();
});
