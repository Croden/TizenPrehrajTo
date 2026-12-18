// velký poster/backdrop fokusovaného filmu – za obsahem, nad pozadím.
// Nový obrázek se nejdřív načte, pak se prolne (0→1) přes starý
// (1→0, po doběhnutí se smaže); token zahazuje opožděné načtení
// při rychlém přepínání karet.
let recoBackdropToken = 0;
let recoBackdropUrl = '';

export function showRecoBackdrop(url: string) {
  let bg = document.getElementById('pt-reco-backdrop');
  if (!bg) {
    bg = document.createElement('div');
    bg.id = 'pt-reco-backdrop';
    document.body.appendChild(bg);
  }
  bg.className = 'pt-visible';
  if (url === recoBackdropUrl) return;
  recoBackdropUrl = url;
  const token = ++recoBackdropToken;
  const img = new Image();
  img.onload = function () {
    if (token !== recoBackdropToken) return;
    const layer = document.createElement('div');
    layer.className = 'pt-reco-layer';
    layer.style.backgroundImage = 'url("' + url + '")';
    // starší skryté vrstvy pryč, zůstane jen právě viditelná
    while (bg.childNodes.length > 1) bg.removeChild(bg.firstChild!);
    const old = bg.lastElementChild;
    bg.appendChild(layer);
    void layer.offsetWidth; // reflow, ať transition opravdu proběhne
    layer.className = 'pt-reco-layer pt-reco-layer--on';
    if (old) {
      old.className = 'pt-reco-layer';
      setTimeout(function () {
        if (old.parentNode && old !== bg.lastChild) old.parentNode.removeChild(old);
      }, 350);
    }
  };
  img.src = url;
}

export function hideRecoBackdrop() {
  const bg = document.getElementById('pt-reco-backdrop');
  if (bg) bg.className = '';
  recoBackdropUrl = '';
  recoBackdropToken++;
}
