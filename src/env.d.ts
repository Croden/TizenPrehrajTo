declare const __STYLES__: string;
declare const __ENCRYPTED__: string;

interface Window {
  __TIZENPREHRAJTO__?: boolean;
  __PT_NOW__?: number;
  __PT_SCRAPE__?: Partial<Record<'perMin' | 'concurrency' | 'pause' | 'reserve' | 'window' | 'zeroRecheck' | 'blockedRetry', number>>;
  PalmSystem?: object;
  PtAndroid?: { exit(): void };
  webkitRequestAnimationFrame?: typeof requestAnimationFrame;
  webkitCancelAnimationFrame?: typeof cancelAnimationFrame;
  tizen?: {
    application: { getCurrentApplication(): { exit(): void } };
    tvinputdevice: { registerKey(key: string): void };
  };
}

interface Window {
  videojs?: {
    getPlayer?(name: string): VideoPlayer;
    players?: Record<string, VideoPlayer>;
  };
  sources?: { tracks?: TrackSource[] };
  tracks?: TrackSource[];
}
interface VideoPlayer {
  audioTracks?(): AudioTracks;
  textTracks?(): TextTrackList;
}
interface TrackSource {
  kind?: string;
  src?: string;
  file?: string;
  label?: string;
  srclang?: string;
  default?: boolean;
}
type AudioTracks = ArrayLike<{ enabled: boolean; label: string; language: string }>;
interface HTMLVideoElement { audioTracks?: AudioTracks & Partial<EventTarget> }
interface Element {
  __ptOrder?: number;
  __ptPre?: boolean;
  __ptOrig?: HTMLElement;
  __ptSig?: string;
  __ptReturn?: boolean;
}
interface HTMLElement {
  __ptTheme?: boolean;
  __ptScroll?: { raf: number; target: number | null };
}
