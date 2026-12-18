import { ballArt, giftsArt, penguinArt, sledArt, snowmanArt } from './winterArt';

// Malůvky pod postery vánoční řady. Výšku drží ve shodě seasonal.css.
const XMAS_H = 104;
const XMAS_SLED_FROM = 585;
const XMAS_SLED_TO = 960;

// výška terénu (px od horního okraje scény) v bodě x
function xmasGround(x: number) {
  return 89 + 7 * Math.sin(x / 170 + 0.5) + 3 * Math.sin(x / 61) -
    31 * Math.exp(-Math.pow((x - 560) / 170, 2));
}

function xmasBackHill(x: number) {
  return 58 + 12 * Math.sin(x / 230 + 2) + 6 * Math.sin(x / 97 + 1);
}

function xmasHillPath(fn: (x: number) => number, w: number) {
  let d = 'M0 ' + XMAS_H;
  for (let x = 0; x <= w + 16; x += 16) d += 'L' + x + ' ' + fn(x).toFixed(1);
  return d + 'L' + (w + 16) + ' ' + XMAS_H + 'Z';
}

function svgWrap(viewBox: string, w: number, h: number, body: string) {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '" width="' + w + '" height="' + h + '">' + body + '</svg>';
}

function inkUnderlay(d: string) {
  return '<path d="' + d + '" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>';
}

function inkShape(d: string, fill: string) {
  return '<path d="' + d + '" fill="' + fill + '" stroke="#222" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>';
}

// stromeček: zelená patra s vlnitým lemem, sníh na špičce; hvězdu
// a ozdoby má jen jeden (star)
function xmasTreeSvg(w: number, star: boolean) {
  const trunk = 'M26 66H34V76H26Z';
  const l1 = 'M30 34L5 66Q11 71 17.5 66Q24 71 30 66Q36 71 42.5 66Q49 71 55 66Z';
  const l2 = 'M30 20L10 48Q16.5 53 23 48Q30 53 37 48Q43.5 53 50 48Z';
  const l3 = 'M30 6L15 30Q22.5 35 30 30Q37.5 35 45 30Z';
  const starD = 'M30 -6l2.5 5.2 5.7.7-4.2 4 1 5.7-5-2.7-5 2.7 1-5.7-4.2-4 5.7-.7z';
  function ball(cx: number, cy: number, fill: string) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="2.6" fill="' + fill + '" stroke="#222" stroke-width="1.2"/>';
  }
  return svgWrap('-3 -10 66 90', w, Math.round(w * 1.4),
    inkUnderlay(trunk + l1 + l2 + l3 + (star ? starD : '')) +
    inkShape(trunk, '#8a5a2b') + inkShape(l1, '#1f9a4d') + inkShape(l2, '#2bb35e') + inkShape(l3, '#3fcf75') +
    inkShape('M30 6L23 17Q26.5 21 30 17Q33.5 21 37 17Z', '#fff') +
    (star ? ball(20, 60, '#e02b2b') + ball(40, 59, '#ffb400') + ball(30, 56, '#5cc8ff') +
      ball(23, 43, '#ffb400') + ball(37, 42, '#e02b2b') + ball(30, 26, '#ffb400') +
      inkShape(starD, '#ffb400') : ''));
}

// prvek stojící na předním kopci v bodě x (sink = o kolik zapadá do sněhu)
function xmasSprite(cls: string, svg: string, x: number, w: number, h: number, sink: number, delay = 0) {
  const d = document.createElement('div');
  d.className = 'pt-xmas-sprite' + (cls ? ' ' + cls : '');
  d.style.left = Math.round(x - w / 2) + 'px';
  d.style.top = Math.round(xmasGround(x) - h + sink) + 'px';
  if (delay) d.style.animationDelay = '-' + delay + 's';
  d.innerHTML = svg;
  return d;
}

// Jediná časová osa pro saně a míček. Souřadnice saní jsou na skluznici,
// souřadnice míčku ve středu. Při jízdě je sedátko 13 px nad sněhem.
const RADIUS = 15;
const TOW = 52;

function slopeAt(x: number) {
  return Math.atan((xmasGround(x + 6) - xmasGround(x - 6)) / 12);
}

function seat(x: number) {
  const a = slopeAt(x);
  return { x: x - 4 * Math.cos(a) + 28 * Math.sin(a), y: xmasGround(x) - 28 * Math.cos(a) - 4 * Math.sin(a) };
}

function groundBall(x: number) {
  const a = slopeAt(x);
  return { x: x + RADIUS * Math.sin(a), y: xmasGround(x) - RADIUS * Math.cos(a) };
}

function move(x: number, y: number) {
  return 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)';
}

function frame(time: number, transform: string) {
  return time.toFixed(3) + '%{transform:' + transform + '}';
}

function keyframes(name: string, frames: string) {
  return '@keyframes pt-xmas-' + name + '{' + frames + '}';
}

function xmasSledCss() {
  const top = XMAS_SLED_FROM;
  const bottom = XMAS_SLED_TO;
  let sled = '';
  let ball = '';
  let roll = '';
  let rope = '';
  function placeSled(time: number, x: number) {
    sled += frame(time, move(x, xmasGround(x)) + ' rotate(' + slopeAt(x).toFixed(4) + 'rad)');
  }
  function placeBall(time: number, center: { x: number; y: number }) {
    ball += frame(time, move(center.x, center.y));
  }
  // Provázek je uvázaný v zadním rohu sedátka. Směr k míčku
  // počítáme v souřadnicích saní, které jsou na svahu nakloněné.
  function towLine(time: number, x: number, center: { x: number; y: number }) {
    const a = slopeAt(x);
    const dx = center.x - x;
    const dy = center.y - xmasGround(x);
    const left = -22 - dx * Math.cos(a) - dy * Math.sin(a);
    const up = -11 + dx * Math.sin(a) - dy * Math.cos(a);
    const length = Math.sqrt(left * left + up * up) - RADIUS + 2;
    const turn = Math.atan2(up, left).toFixed(4);
    rope += frame(time, 'rotate(' + turn + 'rad) scaleX(' + (length / 25).toFixed(3) + ')');
  }

  function jump(at: number, x: number, onto: boolean) {
    const deck = seat(x);
    const snow = groundBall(x - TOW);
    for (let i = 0; i <= 8; i++) {
      const t = onto ? i / 8 : 1 - i / 8;
      const center = {
        x: snow.x + (deck.x - snow.x) * t,
        y: snow.y + (deck.y - snow.y) * t - 44 * t * (1 - t),
      };
      placeBall(at + i / 2, center);
      towLine(at + i / 2, x, center);
    }
  }

  // Rozjezd, dojezd a čekání dole. Náklon i sedátko sledují tečnu svahu.
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = top + (bottom - top) * t * t * (3 - 2 * t);
    placeSled(t * 14, x);
    placeBall(t * 14, seat(x));
  }
  const stowed = 'rotate(2.4rad) scaleX(0)';
  rope += frame(0, stowed) + frame(21, stowed);
  jump(22, bottom, false);

  // Po seskoku se míček odvaluje po sněhu. Úhel v radiánech je délka
  // projetého oblouku dělená poloměrem. Oči se pohybují nezávisle.
  let previous = groundBall(bottom - TOW);
  let angle = 0;
  for (let i = 0; i <= 24; i++) {
    const phase = i / 24;
    const time = 28 + 55 * phase;
    // Krátké zrychlení po dopadu a zpomalení před naskočením.
    const t = phase - Math.sin(2 * Math.PI * phase) * 0.065;
    const x = bottom + (top - bottom) * t;
    const center = groundBall(x - TOW);
    const dx = center.x - previous.x;
    const dy = center.y - previous.y;
    angle -= Math.sqrt(dx * dx + dy * dy) / RADIUS;
    roll += frame(time, 'rotate(' + angle.toFixed(4) + 'rad)');
    placeSled(time, x);
    if (i < 24) {
      placeBall(time, center);
      towLine(time, x, center);
    }
    previous = center;
  }
  jump(83, top, true);
  rope += frame(88, stowed) + frame(100, stowed);
  placeSled(100, top);
  placeBall(100, seat(top));
  // Za letu dokončí poslední otáčku, aby začátek a konec smyčky navazovaly.
  const turns = Math.round(angle / (2 * Math.PI));
  const resting = 'rotate(' + turns * 360 + 'deg)';
  roll += frame(87, resting) + frame(100, resting);
  return keyframes('sled', sled) + keyframes('ball', ball) + keyframes('roll', roll) + keyframes('rope', rope);
}

// Mezi dvěma stromky je samostatný úsek pro tučňáka. Při obratu
// přepne pohled, ale stále se kolébá kolem bodu mezi nožkami.
function penguinCss() {
  let path = '';
  for (let i = 0; i <= 16; i++) {
    const x = 209 + 14 * Math.min(i, 16 - i);
    path += frame(100 * i / 16, move(x, xmasGround(x) + 1));
  }
  return keyframes('penguin', path);
}

// scéna do .pt-reco-decor šířky w; vrací CSS, které k ní patří
function buildXmasScene(decor: HTMLElement, w: number) {
  decor.innerHTML = svgWrap('0 0 ' + w + ' ' + XMAS_H, w, XMAS_H,
    '<path d="' + xmasHillPath(xmasBackHill, w) + '" fill="#fff" opacity="0.35"/>' +
    '<path d="' + xmasHillPath(xmasGround, w) + '" fill="#fff"/>');
  const trees = [[92, 56], [158, 34], [372, 46], [1092, 58], [1156, 36], [1486, 48], [1700, 38], [1890, 52]];
  for (let i = 0; i < trees.length; i++) {
    if (trees[i][0] > w) continue;
    // všechny se pohupují (každý jinak posunutý), hvězdu a ozdoby má jen ten největší
    decor.appendChild(xmasSprite('pt-xmas-sway', xmasTreeSvg(trees[i][1], i === 3),
      trees[i][0], trees[i][1], Math.round(trees[i][1] * 1.4), 5, i * 0.7 + 0.1));
  }
  decor.appendChild(xmasSprite('pt-xmas-gifts', giftsArt, 1218, 60, 40, 2));
  decor.appendChild(xmasSprite('pt-xmas-snowman', snowmanArt, 1330, 72, 96, 2));
  const actors = document.createElement('div');
  actors.className = 'pt-xmas-actors';
  actors.innerHTML = '<div class="pt-xmas-penguin">' + penguinArt + '</div>' +
    '<div class="pt-xmas-sled"><div class="pt-xmas-rope"></div>' + sledArt + '</div>' +
    '<div class="pt-xmas-ball"><div class="pt-xmas-bounce">' + ballArt + '</div></div>';
  decor.appendChild(actors);
  return xmasSledCss() + penguinCss();
}

export const RECO_SCENES: Record<string, typeof buildXmasScene> = { xmas: buildXmasScene };
