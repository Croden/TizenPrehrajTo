import { syncSeriesInput } from './recommendations/index';
import { refreshSearchResults } from '../core/lifecycle';
import { mountLanguageSwitch } from './search/language';
import { mountProfileSwitch } from './profileSwitch';
import { addSwitchButton, alignPagination, alignPremiumToSearch, moveTimeFilters, placeFavorites,
  tidyAccountBar, tidyFavoritesLayout } from './layout';
import { renderHistory } from './favorites/history';
import { syncBestHeart } from './search/best';

// Web vkládá hlavičku, srdíčka a výsledky i po DOMContentLoaded. Pozorujeme
// jejich kontejnery, změny posterů a animací do úprav původního webu nepatří.
export function observeLayout(type: string) {
  const listing = type === 'search' || type === 'favorites';
  let pending = false;
  let observer: MutationObserver;

  function watch() {
    if (!observer) return;
    const header = document.querySelector('.header');
    const main = document.querySelector('main');
    const options = { childList: true, subtree: true, characterData: true };
    if (header) {
      observer.observe(header, options);
      if (header.parentElement) observer.observe(header.parentElement, { childList: true });
    }
    if (listing && main) {
      if (main.parentElement && main.parentElement !== header) observer.observe(main.parentElement, { childList: true });
      observer.observe(main, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    }
    // Když web nejdřív vykreslí jen obal, zachytit i pozdější přidání kontejneru.
    if (!header || (listing && !main)) observer.observe(document.body, options);
  }

  function refresh() {
    pending = false;
    if (observer) observer.disconnect();
    try {
      if (type === 'home' || listing) mountProfileSwitch();
      if (type === 'search') mountLanguageSwitch();
      tidyAccountBar();
      if (type === 'home') alignPremiumToSearch();
      if (type === 'favorites') {
        addSwitchButton();
        syncSeriesInput();
        if (tidyFavoritesLayout()) renderHistory();
        moveTimeFilters();
      }
      if (listing) {
        if (type === 'search' && document.body.classList.contains('pt-ready')) refreshSearchResults();
        placeFavorites();
        if (type === 'search') syncBestHeart();
        alignPagination();
      }
    } finally { watch(); }
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(refresh);
  }

  if (window.MutationObserver) {
    observer = new MutationObserver(records => {
      for (const change of records) {
        const el = change.target.nodeType === 1 ? change.target as Element : change.target.parentElement;
        if (!el || el.closest('#pt-reco, #pt-history, #pt-reco-backdrop, #pt-subs, #pt-suggest')) continue;
        if (change.type === 'attributes' && !el.closest('.video-favorite, .pagination')) continue;
        schedule();
        return;
      }
    });
  } else {
    let tries = 0;
    const fallback = setInterval(() => {
      schedule();
      if (++tries === 10) clearInterval(fallback);
    }, 500);
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule);
  refresh();
}
