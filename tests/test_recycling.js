const { test, expect, context, rowsReady, loadMod } = require('./helper');
const { catalog } = require('./catalog');

test('pozdní hlavička a návrat k recyklovanému posteru přes tři stránky', async ({ browser }) => {
  const ctx = await context(browser);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('tizenprehrajto.tmdbKey', 'dummy');
    localStorage.setItem('tizenprehrajto.favTitles', '[" vybrany film "]');
    localStorage.setItem('tizenprehrajto.favTitlesAt', String(Date.now()));
    localStorage.setItem('tizenprehrajto.favHrefs', '["/film"]');
    localStorage.setItem('tizenprehrajto.avail5', JSON.stringify({
      '2010|Vybraný film': { n: 1, d: 0, t: Date.now() },
    }));
  });
  await page.addInitScript(loadMod());
  await page.route('https://prehrajto.cz/oblibena-videa/', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><html><body><main></main></body></html>',
  }));
  await page.route('https://prehrajto.cz/hledej/**', route => route.fulfill({
    contentType: 'text/html', body: '<main><div id="snippet-videoListing-videoListingWrapper"></div></main>',
  }));
  await page.route('https://api.themoviedb.org/3/discover/**', route => {
    const data = catalog(route.request().url());
    // Tentýž film v různých řadách, v každé řadě pouze jednou.
    Object.assign(data.results[0], { id: 21, title: 'Vybraný film', release_date: '2010-03-01' });
    return route.fulfill({ json: data, headers: { 'access-control-allow-origin': '*' } });
  });
  await page.goto('https://prehrajto.cz/oblibena-videa/');
  const header = () => page.evaluate(() => {
    const el = document.createElement('div');
    el.className = 'header';
    el.innerHTML = '<input class="video-search-phrase">';
    const old = document.querySelector('.header');
    if (old) old.parentNode.replaceChild(el, old);
    else document.body.prepend(el);
  });
  await rowsReady(page);
  await header();
  const selected = page.locator('.pt-reco-switch.pt-switch--active');
  await expect(selected).toHaveCount(1);
  await header();
  await expect(selected).toHaveCount(1);
  const marked = page.locator('.pt-reco-card--fav .pt-reco-badge--ribbon');
  await expect(marked).toHaveCount(8);
  const focus = page.locator('.pt-reco-card:focus');
  for (let i = 1; i <= 50; i++) {
    await page.waitForFunction(i => document.activeElement.__ptState.movies.length > i, i);
    await page.keyboard.press('ArrowRight');
  }
  await expect(marked).toHaveCount(7);
  const picked = await focus.evaluate(el => ({ index: el.__ptIdx, title: el.__ptMovie.title, cover: el.__ptMovie.cover }));
  expect(picked.index).toBe(50);
  await expect(focus.locator('img')).toHaveAttribute('src', picked.cover);
  await expect(focus.locator('.pt-reco-badge--ribbon')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await page.waitForURL('**/hledej/**');
  expect(decodeURIComponent(page.url())).toContain(picked.title);
  await page.goBack();
  await rowsReady(page);
  await expect(focus.locator('.pt-reco-title')).toHaveText(picked.title);
  await expect(focus.locator('img')).toHaveAttribute('src', picked.cover);
  expect(await focus.evaluate(el => el.__ptIdx)).toBe(50);
  for (let i = 0; i < 50; i++) await page.keyboard.press('ArrowLeft');
  await expect(marked).toHaveCount(8);
  await expect(focus.locator('.pt-reco-badge--ribbon')).toHaveText('Bez dabingu');
  await expect(focus.locator('.pt-reco-title')).toHaveText('Vybraný film');
  expect(errors).toEqual([]);
});
