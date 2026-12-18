const { test, expect, context, ready, rowsReady, loadMod } = require('./helper');

const input = '<input class="video-search-phrase" type="search" style="height:50px">';
const header = '<div class="header"><div class="top-bar-right"><div class="suggest-wrapper">' +
  '<form class="form-search"><div class="form__group--search">' + input + '</div></form></div></div></div>';
const result = (id, name) => '<div class="video-wrapper"><a class="video--link" href="/' + id +
  '"><div class="video__tag--time">01:32:00</div><h3 class="video__title">' + name + '</h3></a></div>';

test('Přepínání režimu ovladačem, opětovné načtení a hledání', async ({ browser }) => {
  const ctx = await context(browser);
  await ctx.addInitScript(() => {
    localStorage.setItem('tizenprehrajto.tmdbKey', 'test');
    window.__PT_NOW__ = new Date(2026, 11, 24).getTime();
  });
  await ctx.addInitScript(loadMod());
  const page = await ctx.newPage();
  const search = page.locator('.video-search-phrase');
  const mode = page.getByRole('switch', { name: 'Režim pro dospělé' });
  const titles = page.locator('.pt-reco-row-title');
  const best = page.locator('.pt-best a.video--link');
  await page.route('https://prehrajto.cz/oblibena-videa/', r => r.fulfill({ contentType: 'text/html', body:
    header + '<main><div>' + result('f', 'Kino') + '</div></main>' }));
  await page.route('https://prehrajto.cz/hledej/**', r => r.fulfill({ contentType: 'text/html', body:
    '<div class="header">' + input + '</div><main><div id="snippet-videoListing-videoListingWrapper"><div class="video-listing">' +
    result('dub', 'Kino 2019 CZ dabing 4K') + result('sub', 'Kino 2019 CZ tit') +
    result('other', 'Kino 2 2022 CZ tit 4K') + result('series', 'Kino S01E02 CZ tit 4K') + '</div></div></main>' }));
  await page.goto('https://prehrajto.cz/oblibena-videa/');
  await ready(page);
  await rowsReady(page);
  await expect(mode).toHaveAttribute('aria-checked', 'false');
  const fieldBox = await search.boundingBox();
  const modeBox = await mode.boundingBox();
  expect(modeBox.x).toBeGreaterThan(fieldBox.x + fieldBox.width);
  expect(modeBox.y).toBe(fieldBox.y);
  await expect(titles.nth(3)).toHaveText('Pro vás');
  await expect(titles.nth(7)).toHaveText('Náhodný tip');
  await expect(titles.nth(1)).toHaveText('Animované');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(search).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.pt-switch-row :focus')).toHaveCount(1);
  await page.keyboard.press('ArrowUp');
  await search.fill('xy');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await expect(search).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(mode).toBeFocused();
  await page.keyboard.press('Enter');
  await rowsReady(page);
  await expect(mode).toBeFocused();
  await expect(mode).toHaveAttribute('aria-checked', 'true');
  await expect(titles).toHaveCount(16);
  await expect(titles.nth(3)).toHaveText('Pro vás');
  await expect(titles.nth(7)).toHaveText('Horory');
  await expect(page.locator('.pt-reco-decor')).toHaveCount(1);
  await page.keyboard.press('ArrowLeft');
  await expect(search).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.pt-switch-row :focus')).toHaveCount(1);

  await page.goto('https://prehrajto.cz/hledej/Kino');
  await ready(page);
  await expect(mode).toHaveAttribute('aria-checked', 'true');
  await expect(best).toHaveAttribute('href', '/sub');
  await search.evaluate(el => { el.value = 'Kino'; el.setSelectionRange(0, 0); });
  await page.keyboard.press('ArrowUp');
  await expect(search).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(mode).toBeFocused();
  await page.evaluate(() => sessionStorage.setItem('pt-search-ctx', JSON.stringify({ title: 'Kino', year: '2019', t: Date.now() })));
  await mode.click();
  await expect(best).toHaveAttribute('href', '/dub');
  await mode.press('Enter');
  await expect(best).toHaveAttribute('href', '/sub');
  await page.evaluate(() => localStorage.setItem('tizenprehrajto.favHrefs', JSON.stringify(['/dub'])));
  await page.reload();
  await ready(page);
  await expect(best).toHaveAttribute('href', '/dub');
  await expect(page.locator('.pt-best--fav')).toHaveCount(1);
});

test('Změna režimu v hledání vrací na začátek nové nabídky', async ({ browser }) => {
  const ctx = await context(browser);
  await ctx.addInitScript(() => {
    localStorage.setItem('tizenprehrajto.tmdbKey', 'test');
    window.__PT_NOW__ = new Date(2026, 4, 1).getTime();
  });
  await ctx.addInitScript(loadMod());
  const page = await ctx.newPage();
  await page.route('https://prehrajto.cz/**', route => route.fulfill({ contentType: 'text/html',
    body: header + '<main><div id="snippet-videoListing-videoListingWrapper"><div class="video-listing"></div></div></main>' }));
  await page.goto('https://prehrajto.cz/oblibena-videa/');
  await ready(page);
  await rowsReady(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/hledej/**');
  await ready(page);
  await page.locator('#pt-profile-switch').click();
  await page.goBack();
  await rowsReady(page);
  await expect(page.locator('.pt-reco-row-title').first()).toHaveText('Thrillery');
  await expect(page.locator('.pt-reco-card').first()).toBeFocused();
  await page.locator('#pt-profile-switch').click();
  await rowsReady(page);
  await expect(page.locator('.pt-reco-row-title').first()).toHaveText('Rodinné');
});
