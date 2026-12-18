// ----- badge na posteru -----
// Obecná infrastruktura pro štítky na posteru. Sloty:
//   'ribbon'      – šikmá páska přes levý horní roh (jen jedna)
//   ostatní slot  – štítek („pill") vlevo dole (~10 % od spodu); víc
//                   štítků se skládá nad sebe, pořadí dle PILL_ORDER
// kind = barva/druh (např. 'red', 'yellow'), text null = badge pryč.
const PILL_ORDER = ['reco', 'new'];

export function setCardBadge(card: Element, slot: string, text: string | null, kind: string | null) {
  const poster = card.querySelector('.pt-reco-poster');
  if (!poster) return;
  let parent: Element | null = poster;
  if (slot !== 'ribbon') {
    parent = poster.querySelector('.pt-reco-pills');
    if (!parent) {
      if (!text) return;
      parent = document.createElement('span');
      parent.className = 'pt-reco-pills';
      poster.appendChild(parent);
    }
  }
  let badge = parent.querySelector('.pt-reco-badge--' + slot);
  if (!text) {
    if (badge) parent.removeChild(badge);
    return;
  }
  if (!badge) {
    badge = document.createElement('span');
    badge.__ptOrder = PILL_ORDER.indexOf(slot);
    let before = null;
    for (let i = 0; i < parent.children.length; i++) {
      if ((parent.children[i].__ptOrder || 0) > badge.__ptOrder) { before = parent.children[i]; break; }
    }
    parent.insertBefore(badge, before);
  }
  badge.className = 'pt-reco-badge' + (slot === 'ribbon' ? '' : ' pt-reco-badge--pill') +
    ' pt-reco-badge--' + slot + (kind ? ' pt-reco-badge--' + kind : '');
  badge.textContent = text;
}
