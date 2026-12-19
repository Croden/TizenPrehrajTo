import { refreshSeries } from './features/series/detail';
import { refreshHistory } from './features/favorites/history';
import { refreshProfile } from './core/profile';
import { applyProfile } from './features/profileSwitch';
import { customJs } from './customJs';
import { pageType, whenDomReady } from './core/dom';
import { onKeyDown } from './core/keyboard';
import { autofocusOnce, isAppLaunch, revealWhenSettled } from './core/lifecycle';
import { registerMediaKeys } from './core/platform';
import { CUSTOM_CSS, forceDarkTheme, injectCss, markLoading } from './core/styles';
import { observeLayout } from './features/observeLayout';
import { initWatchedBackdrop } from './features/favorites/watched';
import { addSwitchButton } from './features/layout';
import { initVideoPage } from './features/player/player';
import { openReco } from './features/recommendations/index';
import { clearRecoPos, isBackNavigation, readRecoPos } from './features/recommendations/position';
import { flushAvailability, invalidateDeletedVideo } from './services/availabilityCache';
import { reloadAvailability } from './services/availability';
import { initThumbRotation } from './features/thumbnails';
import { getTmdbKey } from './services/tmdb';

function start() {
  markLoading();
  forceDarkTheme();
  // skript webu v <head> může atribut nastavit až po startu modu
  document.addEventListener('DOMContentLoaded', forceDarkTheme);

  // Původní homepage se nepoužívá – rovnou na oblíbená. Nepřihlášeného
  // ale web z oblíbených přesměruje zpět na / (kvůli přihlášení), proto
  // pojistka proti smyčce: podruhé do 15 s už homepage nechat.
  if (location.pathname === '/' || location.pathname === '') {
    let lastHomeRedirect = 0;
    try { lastHomeRedirect = parseInt(sessionStorage.getItem('pt-home-redirect') || '0', 10) || 0; } catch (e) {}
    if (Date.now() - lastHomeRedirect > 15000) {
      try { sessionStorage.setItem('pt-home-redirect', String(Date.now())); } catch (e) {}
      location.replace('/oblibena-videa/');
      return;
    }
  }

  // odchod ze stránky: obsah hned zmizí do pozadí (místo zamrzlé staré
  // stránky během načítání nové); pojistka, kdyby navigace neproběhla
  let leaveTimer: number = 0;
  window.addEventListener('pagehide', flushAvailability);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushAvailability(); });
  window.addEventListener('beforeunload', function () {
    flushAvailability();
    markLoading();
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(function () {
      document.documentElement.classList.remove('pt-loading');
    }, 4000);
  });
  window.addEventListener('pageshow', function (ev) {
    if (ev.persisted && document.body && document.body.classList.contains('pt-ready')) {
      document.documentElement.classList.remove('pt-loading');
      if (document.body.classList.contains('pt-favorites')) reloadAvailability();
      if (refreshProfile()) applyProfile(true);
      else { refreshHistory(); refreshSeries(); }
    }
  });

  injectCss();
  // na TV se skript spouští ještě před parsováním dokumentu – zkoušet
  // vložit CSS (a třídu pt-loading) co nejdřív, aby původní web vůbec
  // neprobliknul
  // MutationObserver zachytí vznik <html> hned při parsování (10ms timer
  // byl pomalejší než parser – web se stihl vykreslit bez stylů)
  if (CUSTOM_CSS && !document.getElementById('tizenprehrajto-styles')) {
    const earlyDone = function () {
      markLoading();
      injectCss();
      return !!document.getElementById('tizenprehrajto-styles');
    };
    const cssTimer = setInterval(function () {
      if (earlyDone()) clearInterval(cssTimer);
    }, 10);
    if (window.MutationObserver) {
      try {
        const earlyObs = new MutationObserver(function () {
          if (earlyDone()) {
            earlyObs.disconnect();
            clearInterval(cssTimer);
          }
        });
        earlyObs.observe(document, { childList: true, subtree: true });
      } catch (e) { /* zůstává timer */ }
    }
  }
  registerMediaKeys();
  window.addEventListener('keydown', onKeyDown, true);

  whenDomReady(function () {
    refreshProfile();
    markLoading();
    injectCss();
    const type = pageType();
    const launch = isAppLaunch();
    document.body.classList.add('pt-' + type);
    if (type === 'other') invalidateDeletedVideo();
    if (type === 'video') initVideoPage();
    if (type === 'search' || type === 'favorites') initThumbRotation();
    if (type === 'favorites') {
      addSwitchButton();
      initWatchedBackdrop();
      // návrat z hledání vybraného posteru – otevřít doporučení tam, kde byl
      // pozice se obnoví jen při návratu tlačítkem Zpět (z hledání) a hned
      // se spotřebuje – jinak by každé další načtení oblíbených/sledovaných
      // vracelo do doporučení
      const recoPos = isBackNavigation() ? readRecoPos() : null;
      clearRecoPos();
      if (recoPos && getTmdbKey()) {
        openReco(recoPos);
      } else if (launch && location.pathname.indexOf('/oblibena-videa') === 0) {
        // spuštění aplikace = rovnou doporučení (od začátku, fokus na
        // první poster); oblíbená jsou o přepínač vedle
        clearRecoPos();
        openReco();
      }
    }
    observeLayout(type);
    revealWhenSettled(type);

    // Na stránce hledání řídí fokus až výběr nejlepší verze.
    if (type === 'home' || type === 'favorites') {
      let tries = 0;
      const timer = setInterval(function () {
        const input = document.querySelector('input.video-search-phrase');
        if (input || ++tries > 20) {
          clearInterval(timer);
          autofocusOnce(type);
        }
      }, 250);
    }
    customJs();
  });
}

start();
