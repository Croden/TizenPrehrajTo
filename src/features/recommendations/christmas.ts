import { ballArt, giftArt, penguinArt, sledArt, snowmanArt, treeArt } from './winterArt';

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
  const trees = [[92, 82], [158, 61], [372, 69], [1092, 88], [1156, 60], [1486, 74], [1700, 62], [1890, 76]];
  for (let i = 0; i < trees.length; i++) {
    const [x, height] = trees[i];
    if (x > w) continue;
    const decorated = i === 3;
    const width = Math.round(height * 150 / (decorated ? 220 : 196));
    decor.appendChild(xmasSprite('pt-xmas-sway', treeArt(width, height, decorated),
      x, width, height, 3, i * 0.7 + 0.1));
  }
  decor.appendChild(xmasSprite('pt-xmas-gifts', giftArt(false), 1061, 17, 15, 2));
  decor.appendChild(xmasSprite('pt-xmas-gifts', giftArt(true), 1123, 14, 20, 2));
  decor.appendChild(xmasSprite('pt-xmas-snowman', snowmanArt, 1290, 54, 72, 2));
  const actors = document.createElement('div');
  actors.className = 'pt-xmas-actors';
  actors.innerHTML = '<div class="pt-xmas-penguin">' + penguinArt + '</div>' +
    '<div class="pt-xmas-sled"><div class="pt-xmas-rope"></div>' + sledArt + '</div>' +
    '<div class="pt-xmas-ball"><div class="pt-xmas-bounce">' + ballArt + '</div></div>';
  decor.appendChild(actors);
  return xmasSledCss() + penguinCss();
}

export const RECO_SCENES: Record<string, typeof buildXmasScene> = { xmas: buildXmasScene };
