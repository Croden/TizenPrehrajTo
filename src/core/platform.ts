export const KEY = {
  BACK: 10009,
  ENTER: 13,
  LEFT: 37,
  UP: 38,
  RIGHT: 39,
  DOWN: 40,
  MEDIA_PLAY_PAUSE: 10252,
  MEDIA_PLAY: 415,
  MEDIA_PAUSE: 19,
  MEDIA_STOP: 413,
  MEDIA_FAST_FORWARD: 417,
  MEDIA_REWIND: 412,
  CHANNEL_UP: 427,
  CHANNEL_DOWN: 428,
};

// LG webOS (aplikace z .ipk, viz webos/): jiné kódy kláves ovladače.
// Zpět = 461, Channel ▲/▼ = 33/34 (na PC PageUp/PageDown – proto jen
// na webOS). Mediální klávesy mají stejné kódy jako na Tizenu.
export const IS_WEBOS = !!window.PalmSystem || /Web0S|webOS/.test(navigator.userAgent || '');
const WEBOS_KEYS: Record<number, number> = { 461: KEY.BACK, 33: KEY.CHANNEL_UP, 34: KEY.CHANNEL_DOWN };

// Android TV (aplikace z .apk, viz android/): klávesy ovladače překládá
// na kódy Tizenu už aplikace, mod po ní chce jen ukončení
const IS_ANDROID = !!(window.PtAndroid && window.PtAndroid.exit);

export function keyOf(e: KeyboardEvent) {
  const k = e.keyCode;
  if (IS_WEBOS && WEBOS_KEYS[k]) return WEBOS_KEYS[k];
  return k;
}

export const SEEK_STEP_SECONDS = 10;

export function registerMediaKeys() {
  try {
    ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaFastForward', 'MediaRewind', 'ChannelUp', 'ChannelDown'].forEach(function (name) {
      try { if (window.tizen) window.tizen.tvinputdevice.registerKey(name); } catch (e) { /* klávesa není dostupná */ }
    });
  } catch (e) { /* mimo Tizen */ }
}

export function exitApp() {
  try {
    if (IS_WEBOS) {
      // webOS: aplikace se zavře zavřením okna (Zpět je vypnuté pro
      // systém – disableBackHistoryAPI v appinfo.json)
      window.close();
      return;
    }
    if (IS_ANDROID && window.PtAndroid) {
      window.PtAndroid.exit();
      return;
    }
    if (!window.tizen) return window.close();
    window.tizen.application.getCurrentApplication().exit();
  } catch (e) {
    try { window.close(); } catch (e2) { /* nic víc udělat nejde */ }
  }
}
