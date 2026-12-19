import { restartVideo } from '../features/favorites/history';
import type { Card } from '../features/recommendations/state';
import { autoResolveFavDialog, markExisting, snapshotBoxes } from '../features/favorites/dialog';
import { cycleAudio, cycleSubtitles, seek, togglePlay } from '../features/player/player';
import { seriesKey } from '../features/series/detail';
import { catalog } from '../features/recommendations/state';
import { closeReco, openReco, recoNavHorizontal, recoNavVertical } from '../features/recommendations/index';
import { closeSuggestOverlay, openSuggestOverlay, submitSearch } from '../features/search/suggest';
import { noteFavoriteToggle } from '../services/favorites';
import { activeVideo, openDialog, pageType } from './dom';
import { focusEl, moveFocus, moveFocusRow, ownerVideoLink } from './navigation';
import { KEY, SEEK_STEP_SECONDS, exitApp, keyOf } from './platform';

// ------------------------------------------------------------------
// Klávesy
// ------------------------------------------------------------------
export function onKeyDown(e: KeyboardEvent) {
  const active = document.activeElement as HTMLElement;
  const type = pageType();
  const video = activeVideo();
  const dialog = openDialog();

  const code = keyOf(e);
  if (!dialog && seriesKey(code, active)) {
    e.preventDefault();
    e.stopPropagation();
    return;
  }
  // Z pole po příchodu z výsledků lze rovnou na obě strany.
  // Při editaci nejdřív dojet kurzorem na okraj textu.
  if (!dialog && (code === KEY.LEFT || code === KEY.RIGHT) && active instanceof HTMLInputElement &&
      active.classList.contains('video-search-phrase') && !e.shiftKey) {
    const all = active.selectionStart === 0 && active.selectionEnd === active.value.length &&
      document.getElementById('pt-language-switch');
    const edge = code === KEY.LEFT ? active.selectionEnd === 0 : active.selectionStart === active.value.length;
    const button = (edge || all) && document.getElementById(code === KEY.LEFT ? 'pt-language-switch' : 'pt-profile-switch');
    if (button) {
      e.preventDefault();
      e.stopPropagation();
      focusEl(button);
      return;
    }
  }
  const language = active && active.id === 'pt-language-switch';
  if (!dialog && active && (language || active.id === 'pt-profile-switch') &&
      (code === KEY.ENTER || code === KEY.BACK || code === KEY.LEFT || code === KEY.RIGHT || code === KEY.UP || code === KEY.DOWN)) {
    e.preventDefault();
    e.stopPropagation();
    const input = document.querySelector('input.video-search-phrase');
    if (code === KEY.ENTER && !e.repeat) active.click();
    if (code === (language ? KEY.RIGHT : KEY.LEFT) || code === KEY.BACK) {
      focusEl(input);
      if (input instanceof HTMLInputElement && document.getElementById('pt-language-switch')) input.select();
    }
    if (code === KEY.DOWN) moveFocusRow(1, input);
    return;
  }
  switch (code) {
    case KEY.BACK:
      e.preventDefault();
      e.stopPropagation();
      if (dialog) {
        const close = dialog.querySelector<HTMLElement>('.close-button');
        if (close) close.click();
      } else if (document.getElementById('pt-suggest')) {
        // Zpět zavře našeptávač a vrátí fokus do vyhledávání
        closeSuggestOverlay(true);
      } else if (active && active.classList &&
                 active.classList.contains('video-search-phrase')) {
        // Zpět zavře TV klávesnici – rovnou přejít na první návrh
        // našeptávače; bez návrhů jen zrušit fokus
        if (!openSuggestOverlay()) active.blur();
      } else if (active && active.id === 'pt-reco-pass') {
        active.blur();
      } else if (document.body.classList.contains('pt-reco')) {
        if (catalog.seriesQuery) openReco(undefined, '');
        else closeReco();
      } else if (type === 'home' ||
                 (type === 'favorites' && location.pathname.indexOf('/oblibena-videa') === 0)) {
        exitApp();
      } else {
        // na "právě sledovaných" a dalších stránkách vrací zpět
        history.back();
      }
      return;

    case KEY.UP:
    case KEY.DOWN:
      if (type === 'video' && !dialog) {
        e.preventDefault();
        if (code === KEY.UP && !e.repeat) restartVideo();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      // pohyb v otevřeném našeptávači
      if (active && active.classList &&
          active.classList.contains('pt-suggest-item')) {
        const item = active;
        if (code === KEY.DOWN) {
          if (item.nextElementSibling) focusEl(item.nextElementSibling);
        } else if (item.previousElementSibling) {
          focusEl(item.previousElementSibling);
        } else {
          // nahoru z první položky zpět do vyhledávání
          closeSuggestOverlay(true);
        }
        return;
      }
      if (active && active.classList &&
          active.classList.contains('pt-reco-card')) {
        recoNavVertical(active as Card, code === KEY.DOWN ? 1 : -1);
        return;
      }
      // šipka dolů ve vyhledávání otevře našeptávač (pokud web nabízí)
      if (code === KEY.DOWN &&
          active && active.classList &&
          active.classList.contains('video-search-phrase') &&
          openSuggestOverlay()) {
        return;
      }
      moveFocusRow(code === KEY.DOWN ? 1 : -1);
      return;

    case KEY.LEFT:
    case KEY.RIGHT:
      if (type === 'video' && !dialog) {
        e.preventDefault();
        seek(code === KEY.RIGHT ? SEEK_STEP_SECONDS : -SEEK_STEP_SECONDS);
        return;
      }
      // v otevřeném našeptávači doleva/doprava nic nedělá
      if (active && active.classList &&
          active.classList.contains('pt-suggest-item')) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (active && active.classList &&
          active.classList.contains('pt-reco-card')) {
        e.preventDefault();
        e.stopPropagation();
        recoNavHorizontal(active as Card, code === KEY.RIGHT ? 1 : -1);
        return;
      }
      // v gridu výsledků posouvá fokus i doleva/doprava; v inputu nechat kurzor
      if (active && active.tagName !== 'INPUT') {
        e.preventDefault();
        e.stopPropagation();
        moveFocus(code === KEY.RIGHT ? 1 : -1);
      }
      return;

    case KEY.ENTER:
      if (type === 'video' && !dialog) {
        e.preventDefault();
        togglePlay();
        return;
      }
      // OK na původním přepínači v režimu doporučení ho zavře
      if (active && active.classList &&
          active.classList.contains('pt-reco-return')) {
        e.preventDefault();
        e.stopPropagation();
        closeReco();
        return;
      }
      // OK na položce našeptávače ji otevře
      if (active && active.classList &&
          active.classList.contains('pt-suggest-item')) {
        e.preventDefault();
        e.stopPropagation();
        active.click();
        return;
      }
      if (active && active.classList &&
          active.classList.contains('video-search-phrase')) {
        e.preventDefault();
        e.stopPropagation();
        const input = active as HTMLInputElement;
        if (document.body.classList.contains('pt-reco') && catalog.seriesQuery !== null) {
          openReco(undefined, input.value.trim());
        } else submitSearch(input);
        return;
      }
      // Enter na srdíčku jen přepne oblíbené, nesmí otevřít video;
      // případný dialog s výběrem seznamů se vyřídí automaticky
      if (active && active.closest &&
          active.closest('.video-favorite')) {
        e.preventDefault();
        e.stopPropagation();
        const heart = active;
        const heartVideo = ownerVideoLink(heart);
        markExisting();
        const preBoxes = snapshotBoxes();
        heart.click();
        autoResolveFavDialog(preBoxes, heart, function (liked) {
          noteFavoriteToggle(heartVideo, liked);
        });
      }
      return;

    case KEY.MEDIA_PLAY_PAUSE:
      togglePlay();
      break;
    case KEY.MEDIA_PLAY:
      if (video) video.play();
      break;
    case KEY.MEDIA_PAUSE:
      if (video) video.pause();
      break;
    case KEY.MEDIA_STOP:
      if (video) { video.pause(); video.currentTime = 0; }
      break;
    case KEY.MEDIA_FAST_FORWARD:
      seek(SEEK_STEP_SECONDS);
      break;
    case KEY.MEDIA_REWIND:
      seek(-SEEK_STEP_SECONDS);
      break;
    case KEY.CHANNEL_UP:
      if (!video) return;
      cycleAudio();
      break;
    case KEY.CHANNEL_DOWN:
      if (!video) return;
      cycleSubtitles();
      break;
    default:
      return;
  }

  e.preventDefault();
  e.stopPropagation();
}
