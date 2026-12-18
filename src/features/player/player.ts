import { adultMode } from '../../core/profile';
import { persistentMap } from '../../core/storage';
import { selectTracks, trackKey, type Preference } from '../../domain/tracks';
import { describeVideo } from '../../domain/videoInfo';
import { observeDecoding } from '../../services/playbackFeedback';
import { originalLanguage } from '../../services/playbackContext';
import { activeVideo } from '../../core/dom';
import { parseSubtitles } from '../../domain/subtitleParser';
import { decodeEntities } from '../../services/prehrajto';
import { followPlayback } from '../favorites/history';

// ------------------------------------------------------------------
// Video stránka
// ------------------------------------------------------------------
function setPausedClass(paused: boolean) {
  document.body.classList.toggle('pt-paused', paused);
}

let seekTimer: number;
let osdTimer: number;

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
    followPlayback(video, showOsd);
    initSubtitles(video);
    video.addEventListener('play', function () {
      setPausedClass(false);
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
  remember('audio', trackKey(tracks[next], next));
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

interface Subtitle { src: string; label: string; language?: string; def: boolean }
function pageSubtitleDefs() {
  const out: Subtitle[] = [];
  const add = function (src?: string, label?: string, def?: boolean, language?: string) {
    if (!src || typeof src !== 'string') return;
    for (let i = 0; i < out.length; i++) if (out[i].src === src) return;
    out.push({ src: src, label: label || '', language, def: !!def });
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
      add(t.src || t.file, t.label || t.srclang, t['default'], t.srclang);
    }
  }
  const els = document.querySelectorAll<HTMLTrackElement>('video track');
  for (let j = 0; j < els.length; j++) {
    const k = els[j].getAttribute('kind');
    if (k && k !== 'captions' && k !== 'subtitles') continue;
    add(els[j].src, els[j].label || els[j].srclang, els[j].hasAttribute('default'), els[j].srclang);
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

let failedAutoTrack: ((idx: number) => void) | null = null;

function subtitleFailed(idx: number) {
  showOsd('Titulky se nepodařilo načíst');
  if (failedAutoTrack) failedAutoTrack(idx);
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
      if (!subsCues.length) { subtitleFailed(idx); return; }
      updateSubtitles();
    })
    .catch(function () {
      if (token === subsToken) subtitleFailed(idx);
    });
}

interface Memory extends Preference { t: number }
const choices = persistentMap<Memory>('tizenprehrajto.tracks', 120);
function choiceKey() {
  return (adultMode ? 'adult:' : 'kids:') + location.pathname;
}

function remember(track: 'audio' | 'subtitles', value: string) {
  const key = choiceKey();
  const next = choices.get(key) || { t: 0 };
  next.t = Date.now();
  next[track] = value;
  choices.set(key, next);
  choices.flush();
}

function setNative(tracks: TextTrack[], index: number) {
  const v = activeVideo();
  const lists = [tracks];
  if (v && v.textTracks) lists.push(subtitleTracks(v.textTracks));
  for (const list of lists) {
    for (let i = 0; i < list.length; i++) {
      const mode = i === index ? 'showing' : 'disabled';
      if (list[i].mode !== mode) list[i].mode = mode;
    }
  }
}

function initSubtitles(video: HTMLVideoElement) {
  if (subtitlesInitialized) return;
  subtitlesInitialized = true;
  const title = document.querySelector('h1.title span, h1.title')?.textContent || document.title;
  const info = describeVideo({title, duration: null, href: location.pathname, rating: 0});
  observeDecoding(video, info);
  const original = originalLanguage();
  let signature = '';
  const failed: Record<string, boolean> = Object.create(null);
  failedAutoTrack = idx => {
    const saved = choices.get(choiceKey());
    if (!subsDefs?.[idx] || saved?.subtitles || saved?.audio) return;
    failed[subsDefs[idx].src] = true;
    signature = '';
    applyTracks();
  };
  function applyTracks() {
    const lists = getTrackLists();
    const audio = lists.audio || [];
    const defs = pageSubtitleDefs();
    const native = lists.text ? subtitleTracks(lists.text) : [];
    const remaining = defs.filter(t => !failed[t.src]);
    const subtitles = defs.length ? remaining : native;
    const keys = [];
    for (let i = 0; i < audio.length; i++) keys.push(trackKey(audio[i], i));
    const next = keys.join(',') + '|' + subtitles.map(trackKey).join(',') + '|' + defs.map(d => d.src).join(',');
    if (next === signature) return;
    signature = next;
    const previous = subsDefs?.[subsIdx]?.src;
    subsDefs = defs;
    const pref = selectTracks(audio, subtitles, adultMode, choices.get(choiceKey()) || {}, original,
      info.cz ? 'cs' : info.sk ? 'sk' : '');
    if (pref.sound >= 0 && !audio[pref.sound].enabled) {
      for (let i = 0; i < audio.length; i++) audio[i].enabled = i === pref.sound;
    }
    if (defs.length) {
      const index = pref.text < 0 ? -1 : defs.indexOf(remaining[pref.text]);
      if (previous !== defs[index]?.src || subsIdx !== index) setSubtitleTrack(index);
      muteNativeSubtitles();
    } else if (native.length) setNative(native, pref.text);
  }
  applyTracks();
  video.addEventListener('loadedmetadata', applyTracks);
  video.addEventListener('loadeddata', applyTracks);
  video.addEventListener('playing', applyTracks);
  if (video.audioTracks?.addEventListener) video.audioTracks.addEventListener('addtrack', applyTracks);
  if (video.textTracks?.addEventListener) video.textTracks.addEventListener('addtrack', applyTracks);
  // Některé verze video.js zpřístupní stopy až po zahájení přehrávání.
  for (const delay of [500, 1500, 4000]) setTimeout(applyTracks, delay);
  video.addEventListener('timeupdate', updateSubtitles);
  video.addEventListener('seeked', updateSubtitles);
  setInterval(function () { if (!video.paused && subsDefs && subsDefs.length) updateSubtitles(); }, 200);
}
export function cycleSubtitles() {
  if (!subsDefs) subsDefs = pageSubtitleDefs();
  if (subsDefs.length) {
    let next = subsIdx + 1; // po poslední stopě se titulky vypnou
    if (next >= subsDefs.length) next = -1;
    remember('subtitles', next < 0 ? 'off' : trackKey(subsDefs[next], next));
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
  remember('subtitles', next >= primary.length ? 'off' : trackKey(primary[next], next));
  setNative(primary, next);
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
