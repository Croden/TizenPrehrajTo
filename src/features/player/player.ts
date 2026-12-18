import { activeVideo } from '../../core/dom';
import { parseSubtitles } from '../../domain/subtitleParser';
import { decodeEntities } from '../../services/prehrajto';
import { recordHistory } from '../favorites/history';

// ------------------------------------------------------------------
// Video stránka
// ------------------------------------------------------------------
function setPausedClass(paused: boolean) {
  document.body.classList.toggle('pt-paused', paused);
}

let seekTimer: number;
let osdTimer: number;
let recorded = false;
let subtitlesInitialized = false;

export function initVideoPage() {
  document.body.classList.add('pt-paused');
  let tries = 0;
  const timer = setInterval(function () {
    const video = activeVideo();
    const player = document.getElementById('content_video');
    if (!video || !player) {
      if (++tries > 60) clearInterval(timer);
      return;
    }
    clearInterval(timer);

    player.classList.remove('hidden');
    initSubtitles(video);
    video.addEventListener('play', function () {
      setPausedClass(false);
      if (!recorded) {
        recorded = true;
        recordHistory();
      }
    });
    video.addEventListener('pause', function () { setPausedClass(true); });

    const p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay zablokován – spustí se Enterem */ });

    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }, 250);
}

export function seek(delta: number) {
  const video = activeVideo();
  if (!video) return;
  let t = video.currentTime + delta;
  if (video.duration) t = Math.min(video.duration - 1, t);
  video.currentTime = Math.max(0, t);
  // při přetáčení krátce ukázat ovládací lištu s progresem
  document.body.classList.add('pt-seeking');
  clearTimeout(seekTimer);
  seekTimer = setTimeout(function () {
    document.body.classList.remove('pt-seeking');
  }, 1800);
}

// Krátká informační hláška dole na obrazovce
function showOsd(text: string) {
  let el = document.getElementById('pt-osd');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pt-osd';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add('pt-osd--visible');
  clearTimeout(osdTimer);
  osdTimer = setTimeout(function () { el.classList.remove('pt-osd--visible'); }, 2000);
}

// Seznamy stop – přednostně z video.js playeru, jinak z <video>
function getTrackLists() {
  let audio = null;
  let text = null;
  let p: VideoPlayer | null = null;
  try {
    if (window.videojs) {
      if (window.videojs.getPlayer) p = window.videojs.getPlayer('content_video');
      if (!p && window.videojs.players) {
        const ids = Object.keys(window.videojs.players);
        if (ids.length) p = window.videojs.players[ids[0]];
      }
    }
  } catch (e) { /* bez video.js */ }
  try { if (p && p.audioTracks) audio = p.audioTracks(); } catch (e) {}
  try { if (p && p.textTracks) text = p.textTracks(); } catch (e) {}
  const v = activeVideo();
  if ((!audio || !audio.length) && v) audio = v.audioTracks;
  if ((!text || !text.length) && v) text = v.textTracks;
  return { audio: audio, text: text };
}

function trackName(t: { label?: string; language?: string }, idx: number) {
  return t.label || t.language || ('stopa ' + (idx + 1));
}

export function cycleAudio() {
  const tracks = getTrackLists().audio;
  if (!tracks || tracks.length < 2) {
    showOsd('Jen jedna zvuková stopa');
    return;
  }
  let cur = 0;
  for (let i = 0; i < tracks.length; i++) {
    if (tracks[i].enabled) { cur = i; break; }
  }
  const next = (cur + 1) % tracks.length;
  for (let j = 0; j < tracks.length; j++) tracks[j].enabled = (j === next);
  showOsd('Zvuk: ' + trackName(tracks[next], next));
}

function subtitleTracks(list: TextTrackList) {
  const subs = [];
  if (list) {
    for (let i = 0; i < list.length; i++) {
      if (list[i].kind === 'subtitles' || list[i].kind === 'captions') subs.push(list[i]);
    }
  }
  return subs;
}

// ----- vlastní titulky -----
// Na TV se titulky z webu nikdy nevykreslí: UA Tizenu neobsahuje
// „Chrome", video.js ho má za Safari a použije nativní <track>; VTT je
// ale na jiné doméně (premiumcdn) a <video> nemá crossorigin → stopa
// se nenačte, přestože přepnutí režimu „projde". Titulky proto stáhne
// a vykresluje mod sám (fetch – CDN posílá CORS *) do vlastní vrstvy;
// stopy webu/přehrávače se drží vypnuté, ať se na PC nezdvojí.
let subsDefs: Subtitle[] | null = null; // [{src, label}] ze stránky
let subsIdx = -1; // zobrazovaná stopa, -1 = vypnuto
let subsCues: ReturnType<typeof parseSubtitles> | null = null; // [{s, e, text}] seřazené podle začátku
let subsToken = 0;
let subsShown = '';

interface Subtitle { src: string; label: string; def: boolean }
function pageSubtitleDefs() {
  const out: Subtitle[] = [];
  const add = function (src?: string, label?: string, def?: boolean) {
    if (!src || typeof src !== 'string') return;
    for (let i = 0; i < out.length; i++) if (out[i].src === src) return;
    out.push({ src: src, label: label || '', def: !!def });
  };
  let list: TrackSource[] | null = null;
  try {
    // proměnné z inline skriptu stránky (video.js: sources.tracks
    // {src}, JW Player: tracks {file})
    if (window.sources && window.sources.tracks) list = window.sources.tracks;
    else if (window.tracks && window.tracks.length) list = window.tracks;
  } catch (e) { list = null; }
  if (list) {
    for (let i = 0; i < list.length; i++) {
      const t = list[i] || {};
      if (t.kind && t.kind !== 'captions' && t.kind !== 'subtitles') continue;
      add(t.src || t.file, t.label || t.srclang, t['default']);
    }
  }
  const els = document.querySelectorAll<HTMLTrackElement>('video track');
  for (let j = 0; j < els.length; j++) {
    const k = els[j].getAttribute('kind');
    if (k && k !== 'captions' && k !== 'subtitles') continue;
    add(els[j].src, els[j].label || els[j].srclang, els[j].hasAttribute('default'));
  }
  return out;
}

function renderCueText(el: Element | null, text: string) {
  if (!el) return;
  el.innerHTML = '';
  const stack = [el];
  const re = /<\/?([a-z]+)[^>]*>|[^<]+|</gi;
  let m;
  while ((m = re.exec(text))) {
    const tok = m[0];
    const cur = stack[stack.length - 1];
    if (m[1]) {
      const tag = m[1].toLowerCase();
      if (tag !== 'i' && tag !== 'b' && tag !== 'u') continue; // <c.x>, <v Jméno>, <font>… pryč
      if (tok.charAt(1) === '/') {
        if (stack.length > 1 && stack[stack.length - 1].tagName.toLowerCase() === tag) stack.pop();
      } else {
        const node = document.createElement(tag);
        cur.appendChild(node);
        stack.push(node);
      }
    } else {
      cur.appendChild(document.createTextNode(decodeEntities(tok)));
    }
  }
}

function decodeSubtitleBytes(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let text = '';
  try { text = new TextDecoder('utf-8').decode(bytes); } catch (e) { text = ''; }
  // české titulky bývají i ve windows-1250 – v UTF-8 pak plné „�"
  if (text.indexOf('�') !== -1) {
    try { text = new TextDecoder('windows-1250').decode(bytes); } catch (e2) {}
  }
  return text;
}

function subsLayer() {
  let el = document.getElementById('pt-subs');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pt-subs';
    el.innerHTML = '<span class="pt-subs-text"></span>';
    document.body.appendChild(el);
  }
  return el;
}

// stopy webu/video.js vypnout – vykresluje jen náš overlay
function muteNativeSubtitles() {
  const lists = [];
  const t = getTrackLists().text;
  if (t) lists.push(t);
  const v = activeVideo();
  if (v && v.textTracks && lists.indexOf(v.textTracks) === -1) lists.push(v.textTracks);
  for (let l = 0; l < lists.length; l++) {
    const subs = subtitleTracks(lists[l]);
    for (let k = 0; k < subs.length; k++) {
      if (subs[k].mode === 'showing') subs[k].mode = 'disabled';
    }
  }
}

function updateSubtitles() {
  // video.js přidává stopy až po loadeddata (výchozí rovnou zapnutou)
  if (subsDefs && subsDefs.length) muteNativeSubtitles();
  if (subsIdx < 0) return;
  const layer = subsLayer();
  const v = activeVideo();
  let text = '';
  if (v && subsCues) {
    const t = v.currentTime;
    // binární hledání poslední cue se začátkem <= t, pak zpět přes
    // překrývající se (víc řádků najednou)
    let lo = 0;
    let hi = subsCues.length - 1;
    let at = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (subsCues[mid].s <= t) { at = mid; lo = mid + 1; } else { hi = mid - 1; }
    }
    const parts = [];
    for (let i = at; i >= 0 && i > at - 5; i--) {
      if (subsCues[i].e > t) parts.unshift(subsCues[i].text);
    }
    text = parts.join('\n');
  }
  if (text === subsShown) return;
  subsShown = text;
  renderCueText(layer.firstElementChild, text);
  layer.className = text ? 'pt-subs--on' : '';
}

function setSubtitleTrack(idx: number) {
  subsIdx = idx;
  subsCues = null;
  subsShown = '';
  const token = ++subsToken;
  const layer = subsLayer();
  renderCueText(layer.firstElementChild, '');
  layer.className = '';
  if (idx < 0 || !subsDefs || !subsDefs[idx]) return;
  muteNativeSubtitles();
  fetch(subsDefs[idx].src)
    .then(function (res) {
      if (!res.ok) throw new Error('subs ' + res.status);
      return res.arrayBuffer();
    })
    .then(function (buf) {
      if (token !== subsToken) return;
      subsCues = parseSubtitles(decodeSubtitleBytes(buf));
      if (!subsCues.length) showOsd('Titulky se nepodařilo načíst');
      updateSubtitles();
    })
    .catch(function () {
      if (token === subsToken) showOsd('Titulky se nepodařilo načíst');
    });
}

// stránka videa: najít stopy webu, výchozí zapnout (jako přehrávač na
// PC) a navázat vykreslování na čas videa
function initSubtitles(video: HTMLVideoElement) {
  if (subtitlesInitialized) return;
  subtitlesInitialized = true;
  subsDefs = pageSubtitleDefs();
  const update = function () { updateSubtitles(); };
  video.addEventListener('timeupdate', update);
  video.addEventListener('seeked', update);
  // timeupdate chodí jen ~4× za s – mezi tím jemnější krok
  setInterval(function () { if (!video.paused) update(); }, 200);
  if (!subsDefs.length) return;
  let def = 0;
  for (let i = 0; i < subsDefs.length; i++) if (subsDefs[i].def) { def = i; break; }
  setSubtitleTrack(def);
}

export function cycleSubtitles() {
  if (!subsDefs) subsDefs = pageSubtitleDefs();
  if (subsDefs.length) {
    let next = subsIdx + 1; // po poslední stopě se titulky vypnou
    if (next >= subsDefs.length) next = -1;
    setSubtitleTrack(next);
    if (next >= 0) showOsd('Titulky: ' + (subsDefs[next].label || ('stopa ' + (next + 1))));
    else showOsd('Titulky: vypnuto');
    return;
  }
  cycleNativeSubtitles();
}

// záloha, když stránka adresy titulků neprozradí – přepínání stop
// webu/přehrávače
function cycleNativeSubtitles() {
  // video.js drží vlastní (emulovaný) seznam stop vedle nativního –
  // režim se musí přepnout v obou, jinak se titulky nevykreslí
  const lists = [];
  const t = getTrackLists().text;
  if (t) lists.push(t);
  const v = activeVideo();
  if (v && v.textTracks && lists.indexOf(v.textTracks) === -1) lists.push(v.textTracks);
  let primary = null;
  for (let i = 0; i < lists.length; i++) {
    const s = subtitleTracks(lists[i]);
    if (s.length) { primary = s; break; }
  }
  if (!primary) {
    showOsd('Žádné titulky');
    return;
  }
  let cur = -1;
  for (let j = 0; j < primary.length; j++) {
    if (primary[j].mode === 'showing') { cur = j; break; }
  }
  const next = cur + 1; // po poslední stopě se titulky vypnou
  for (let l = 0; l < lists.length; l++) {
    const subs = subtitleTracks(lists[l]);
    for (let k = 0; k < subs.length; k++) {
      subs[k].mode = (k === next ? 'showing' : 'disabled');
    }
  }
  if (next < primary.length) {
    showOsd('Titulky: ' + trackName(primary[next], next));
  } else {
    showOsd('Titulky: vypnuto');
  }
}

export function togglePlay() {
  const video = activeVideo();
  if (!video) return;
  if (video.paused) {
    const p = video.play();
    if (p && p.catch) p.catch(function () {});
  } else {
    video.pause();
  }
}
