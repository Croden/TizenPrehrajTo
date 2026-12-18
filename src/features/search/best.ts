import { favControlFor, focusEl } from '../../core/navigation';
import { isFavoriteVersion, isMovieVersion, isUsableVersion, scoreVersion } from '../../domain/versionScoring';
import { isFavoriteHref } from '../../services/favorites';
import { parseSearchResults } from '../../services/prehrajto';
import { readSearchContext } from './context';

// vrací true, když už není co dělat (hotovo / nic vhodného)
export function injectBestPick() {
  if (document.querySelector('.pt-best')) return true;
  const ctx = readSearchContext();
  if (!ctx) return true;
  const listing = document.querySelector('#snippet-videoListing-videoListingWrapper .video-listing') ||
    document.querySelector('.video-listing');
  if (!listing) return false;
  const wrappers = listing.querySelectorAll<HTMLElement>('.video-wrapper');
  let best = null;
  for (let i = 0; i < wrappers.length; i++) {
    const item = parseSearchResults(wrappers[i].outerHTML)[0];
    if (!item) continue;
    const fav = isFavoriteHref(item.href);
    if (fav ? !isFavoriteVersion(item, ctx) : !isMovieVersion(item, ctx) || !isUsableVersion(item)) continue;
    const sc = scoreVersion(item) + (fav ? 10000 : 0);
    if (!best || sc > best.sc) best = { el: wrappers[i], sc: sc, fav: fav };
  }
  if (!best) return true;
  const clone = best.el.cloneNode(true) as HTMLElement;
  clone.classList.add('pt-best');
  if (best.fav) clone.classList.add('pt-best--fav');
  clone.__ptOrig = best.el;
  // srdíčko/dropdown webu mají id a vlastní logiku – v kopii jen
  // zrcadlo srdíčka originálu (syncBestHeart)
  const favs = clone.querySelectorAll('.video-favorite');
  for (let f = 0; f < favs.length; f++) favs[f].remove();
  const ids = clone.querySelectorAll('[id]');
  for (let k = 0; k < ids.length; k++) ids[k].removeAttribute('id');
  listing.insertBefore(clone, listing.firstChild);
  syncBestHeart();
  return true;
}

// Srdíčko v kopii nejlepší verze: kopie srdíčka originální karty (to
// web dokresluje a po kliknutí mění průběžně – volá se po změně DOM).
// Klik (OK i myš) se přepošle originálu, takže lajk/odlajk i dialog
// seznamů obslouží web jako u kterékoli karty.
export function syncBestHeart() {
  const clone = document.querySelector('.video-wrapper.pt-best');
  if (!clone) return;
  const orig = clone.__ptOrig;
  if (!orig) return;
  // srdíčko, které web dokreslil i do kopie, pryč – v kopii jen zrcadlo
  const own = clone.querySelectorAll('.video-favorite:not(.pt-fav-mirror)');
  for (let o = 0; o < own.length; o++) own[o].remove();
  const mirror = clone.querySelector('.pt-fav-mirror');
  const src = orig.querySelector<HTMLElement>('.video-favorite');
  // dokud srdíčko originálu nepřesune placeFavorites pod náhled, čekat
  const header = clone.querySelector('.video__header');
  if (!src || !src.classList.contains('pt-fav-tag') || !header) {
    if (mirror) mirror.remove();
    return;
  }
  const sig = src.className + '|' + (src.getAttribute('style') || '') + '|' + src.innerHTML;
  if (mirror && mirror.__ptSig === sig) return;
  const hadFocus = !!(mirror && document.activeElement && mirror.contains(document.activeElement));
  const copy = src.cloneNode(true) as HTMLElement;
  const ids = copy.querySelectorAll('[id]');
  for (let k = 0; k < ids.length; k++) ids[k].removeAttribute('id');
  copy.removeAttribute('id');
  copy.classList.add('pt-fav-mirror');
  copy.__ptSig = sig;
  // capture na obalu: přednost před vším uvnitř; preventDefault zastaví
  // i odkaz videa, ve kterém srdíčko leží
  copy.addEventListener('click', function (e) {
    e.preventDefault();
    e.stopPropagation();
    const cur = orig.querySelector<HTMLElement>('.video-favorite');
    if (!cur) return;
    const ctl = cur.querySelector<HTMLElement>('button, a, input') || cur;
    ctl.click();
  }, true);
  if (mirror && mirror.parentNode) mirror.parentNode.replaceChild(copy, mirror);
  else header.appendChild(copy);
  if (hadFocus) {
    const ctl2 = favControlFor(clone.querySelector('a.video--link'));
    if (ctl2) focusEl(ctl2, true);
  }
}
