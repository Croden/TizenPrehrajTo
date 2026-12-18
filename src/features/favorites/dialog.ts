// U videa v oblíbených otevře klik na srdíčko dialog s výběrem
// seznamů. Na TV ho obsloužíme automaticky: skrytý (body.pt-fav-auto)
// se v něm odklikne checkbox seznamu a dialog se zavře – odlajknutí
// i lajknutí tak funguje na jeden stisk. Dialog neznáme předem,
// pozná se podle checkboxů, které po kliknutí získaly rozměry
// (visibility:hidden z pt-fav-auto layout zachovává).
function hasLayout(el: Element) {
  const r = el.getBoundingClientRect();
  return r.width > 0 || r.height > 0;
}

// označit vše, co v DOM existuje před kliknutím na srdíčko – nové
// prvky (dialog/popover) se pak poznají podle chybějící značky
export function markExisting() {
  const all = document.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) all[i].__ptPre = true;
}

// snímek checkboxů před kliknutím: prvek + zda měl rozměry
export function snapshotBoxes() {
  const all = document.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
  const snap = [];
  for (let i = 0; i < all.length; i++) {
    snap.push({ el: all[i], vis: hasLayout(all[i]) });
  }
  return snap;
}

// onDone(liked): true = video přidáno do oblíbených, false = odebráno
export function autoResolveFavDialog(preBoxes: ReturnType<typeof snapshotBoxes>, heart: HTMLElement, onDone: (liked: boolean) => void) {
  document.body.classList.add('pt-fav-auto');
  let tries = 0;
  const timer = setInterval(function () {
    const all = document.querySelectorAll<HTMLInputElement>('input[type=checkbox]');
    const fresh = [];
    for (let i = 0; i < all.length; i++) {
      let known = null;
      for (let k = 0; k < preBoxes.length; k++) {
        if (preBoxes[k].el === all[i]) { known = preBoxes[k]; break; }
      }
      // nový checkbox, nebo starý (znovupoužitý popover), který
      // teprve teď dostal rozměry
      if (!known || (!known.vis && hasLayout(all[i]))) fresh.push(all[i]);
    }
    if (!fresh.length) {
      // dialog se neobjevil (lajk proběhl rovnou) – po 2 s skončit
      if (++tries > 20) {
        clearInterval(timer);
        document.body.classList.remove('pt-fav-auto');
        if (onDone) onDone(true);
      }
      return;
    }
    clearInterval(timer);
    // zaškrtnutý checkbox = video v seznamu → odškrtnout (odlajkne);
    // jinak zaškrtnout první (lajkne)
    let target = null;
    for (let j = 0; j < fresh.length; j++) {
      if (fresh[j].checked) { target = fresh[j]; break; }
    }
    const unlike = !!target;
    if (!target) target = fresh[0];
    // kořen dialogu = nejvyšší nově vzniklý předek checkboxu
    let root: Element | null = target;
    while (root.parentElement && root.parentElement !== document.body &&
           !root.parentElement.__ptPre) {
      root = root.parentElement;
    }
    if (root === target) {
      root = (target.closest &&
        target.closest('.reveal, .dialog, .modal, [class*="popup"], [class*="tooltip"], [class*="dialog"], [class*="favorite-list"]')) ||
        target.parentElement;
    }
    // trvale neviditelný (visibility kvůli zachování layoutu pro
    // příští detekci) – nesmí zůstat „viset" na obrazovce
    if (root && root.classList) root.classList.add('pt-fav-dialog');
    target.click();
    if (onDone) onDone(!unlike);
    // chvíli počkat, ať web stihne změnu odeslat, pak dialog zavřít
    setTimeout(function () {
      const close = root && root.querySelector &&
        root.querySelector<HTMLElement>('.close-button, [data-close], button[class*="close"]');
      if (close) {
        close.click();
      } else if (heart && heart.click) {
        // popover bez zavíracího tlačítka se zavírá dalším klikem
        // na srdíčko (toggle)
        heart.click();
      }
      document.body.classList.remove('pt-fav-auto');
    }, 400);
  }, 100);
}
