import { persistentMap } from '../core/storage';
import type { VideoInfo } from '../domain/videoInfo';

// Chyby dekodéru jsou lokální pro tuto TV. Výpadky sítě nic neříkají o formátu.
const failures = persistentMap<{ t: number; count: number }>('tizenprehrajto.decode', 64);
const format = (info: VideoInfo) => [info.codec, info.resolution, info.hdr].join('|');

export function compatibilityPenalty(info: VideoInfo) {
  if (!info.codec) return 0;
  const entry = failures.get(format(info));
  return entry && entry.count >= 2 && Date.now() - entry.t < 30 * 86400000 ? 400 : 0;
}

export function observeDecoding(video: HTMLVideoElement, info: VideoInfo) {
  if (!info.codec) return;
  const key = format(info);
  let failed = false;
  function onError() {
    if (failed || !video.error || (video.error.code !== 3 && video.error.code !== 4)) return;
    failed = true;
    const previous = failures.get(key);
    const count = previous && Date.now() - previous.t < 30 * 86400000 ? previous.count : 0;
    failures.set(key, { t: Date.now(), count: count + 1 });
    failures.flush();
  }
  video.addEventListener('error', onError);
  onError();
  if (failures.get(key)) video.addEventListener('playing', () => {
    if (!failed) {
      failures.set(key, { t: Date.now(), count: 0 });
      failures.flush();
    }
  });
}
