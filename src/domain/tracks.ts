import { normTitle } from './titleParser';
import { trackLanguage } from './videoInfo';

export interface Track { label?: string; language?: string; def?: boolean; enabled?: boolean }
export interface Preference { audio?: string; subtitles?: string }

function language(t: Track) {
  const code = trackLanguage(t.language || '');
  return code && code !== 'und' ? code : trackLanguage(t.label || '');
}

export function trackKey(track: Track, index: number) {
  return language(track) + ':' + (track.label || String(index));
}

function find(tracks: ArrayLike<Track>, test: (t: Track, i: number) => boolean) {
  for (let i = 0; i < tracks.length; i++) if (test(tracks[i], i)) return i;
  return -1;
}

export function selectTracks(audio: ArrayLike<Track>, subs: Track[], adult: boolean,
    saved: Preference, original?: string, fallbackAudio = '') {
  const forced = (t: Track) => / (forced|vynucene|vynuceny) /.test(normTitle(t.label));
  const dub = find(audio, t => language(t) === 'cs');
  const slovak = find(audio, t => language(t) === 'sk');
  const local = dub >= 0 ? dub : slovak;
  const full = (lang: string) => find(subs, t => language(t) === lang && !forced(t));
  let text = full('cs');
  if (text < 0) text = full('sk');
  let sound = local;
  if (adult && text >= 0) {
    const orig = original && trackLanguage(original);
    sound = find(audio, t => !!orig && language(t) === orig);
    if (sound < 0) sound = find(audio, t => / (original|orig) /.test(normTitle(t.label)));
    if (sound < 0 && !orig) sound = find(audio, t => language(t) === 'en');
    if (sound < 0) sound = find(audio, t => !!language(t) && language(t) !== 'cs' && language(t) !== 'sk');
    if (sound < 0) sound = local;
  }
  const manual = find(audio, (t, i) => trackKey(t, i) === saved.audio);
  if (manual >= 0) sound = manual;
  if (sound < 0) sound = find(audio, t => !!t.enabled);
  const spoken = sound >= 0 ? language(audio[sound]) : fallbackAudio;
  if (spoken === 'cs' || spoken === 'sk' && !adult) {
    text = find(subs, t => forced(t) && language(t) === spoken);
  } else if (text < 0 && subs.length) {
    text = Math.max(0, find(subs, t => !!t.def));
  }
  const remembered = find(subs, (t, i) => trackKey(t, i) === saved.subtitles);
  if (remembered >= 0) text = remembered;
  if (saved.subtitles === 'off') text = -1;
  return { sound, text };
}
