import type { Video } from './types';
import { normTitle } from './titleParser';

export function trackLanguage(value: string) {
  const n = normTitle(value);
  if (/ (cz|cs|cze|ces|cesky|cestina|czech) /.test(n)) return 'cs';
  if (/ (sk|svk|slk|slo|slovensky|slovencina|slovak) /.test(n)) return 'sk';
  if (/ (en|eng|english|anglicky|anglictina) /.test(n)) return 'en';
  return n.trim().split(' ')[0];
}

// Značka jazyka patří k následujícímu „dab“ nebo „tit“. Po rozpoznání
// titulků jejich jazyk vyjmeme, aby z „SK dab CZ tit“ nevznikl CZ zvuk.
export function describeVideo(item: Video) {
  const n = normTitle(item.title)
    .replace(/ (cz|sk|en)(cz|sk|en)(?= )/g, ' $1 $2')
    .replace(/ czdabin /g, ' cz dabing ')
    .replace(/ bez (cz|ceskeho|ceskych) (dabingu|titulku) /g, ' bez $2 ')
    .replace(/^ cesky (?!(dab|dabing|dub) )/, ' ')
    .replace(/ (cz|cs|cze|sk|svk|en|eng)(tit|titl|titulky|titulkami|sub|subs|dab|dabing|dub)(?= )/g, ' $1 $2')
    .replace(/ (cs|cze|ceske|ceskymi|czech|cestina)(?= )/g, ' cz')
    .replace(/ (svk|slovenske|slovak)(?= )/g, ' sk')
    .replace(/ (eng|english|anglicke)(?= )/g, ' en');
  const noDub = / (bez dabingu|nedabovany|no dub) /.test(n);
  const noSub = / (bez titulku|no subs) /.test(n);
  let audio = n.replace(/ (titl|titulky|titulkami|sub|subs|subtitles)(?= )/g, ' tit')
    .replace(/ tit (cz|sk|en)(?= )(?!(?: dab| dub))/g, ' $1 tit');
  const tit = !noSub && / tit /.test(audio);
  let czSub = false, skSub = false, foreignSub = false;
  if (tit) {
    audio = audio.replace(/ (cz|sk|en|de|pl|ru) tit(?= )| tit (cz|sk|en|de|pl|ru)(?= |$)/g, (_, a, b) => {
      const language = a || b;
      if (language === 'cz') czSub = true;
      else if (language === 'sk') skSub = true;
      else foreignSub = true;
      return ' ';
    });
  }
  const dub = !noDub && / (dab|dabing|dabingem|dabovane|dub|dubbing) /.test(audio);
  const sk = / (sk|slovensky) /.test(audio);
  const en = / en /.test(audio);
  const original = / (orig|original) /.test(audio);
  const foreign = en || / (de|pl|ru|fr|ita|german|orig|original) /.test(audio);
  const explicit = / (cz|cesky) /.test(audio);
  const cz = !noDub && (explicit || (dub && !sk && !foreign));
  const unknown = !cz && !sk && !foreign && !tit && !noDub;
  const subtitles = !tit ? '' : / (natvrdo|hardsub|vypalene|pevne) /.test(n) ? 'hard'
    : / (softsub|vypinatelne|externi|srt|vtt) /.test(n) ? 'soft' : 'unknown';
  const dubbing = !dub ? '' : / (ai|umela inteligence) /.test(n) ? 'AI' :
    / (amatersky|fan|fanmade) /.test(n) ? 'amatérský' : / (oficialni|official) /.test(n) ? 'oficiální' : 'unknown';
  const resolution = / (2160p?|4k|uhd) /.test(n) ? '4K' : / (1080p?|fhd|full ?hd) /.test(n) ? '1080p' :
    / (720p?|hd) /.test(n) ? '720p' : / (480p|sd) /.test(n) ? '480p' : '';
  const source = / (cam|camrip|kinorip|hdcam|telesync|ts|hdts|tc|telecine) /.test(n) ? 'CAM' :
    / (blu ?ray|bdrip|brrip|bdremux) /.test(n) ? 'BluRay' : / web ?dl /.test(n) ? 'WEB-DL' :
    / web ?rip /.test(n) ? 'WEBRip' : / hdtv /.test(n) ? 'HDTV' : / dvd ?rip /.test(n) ? 'DVDRip' : '';
  const stereo3d = / (3d|h ?sbs|full ?sbs|sbs|half sbs|h ?ou|side by side) /.test(n);
  const codec = / (hevc|[xh] ?265) /.test(n) ? 'HEVC' : / (avc|[xh] ?264) /.test(n) ? 'H.264' : / av1 /.test(n) ? 'AV1' : '';
  const hdr = / (dolby vision|dovi|dv) /.test(n) ? 'Dolby Vision' : / hdr(10)? /.test(n) ? 'HDR' : / sdr /.test(n) ? 'SDR' : '';
  const sound = / atmos /.test(n) ? 'Atmos' : / 5 1 /.test(n) ? '5.1' : / stereo /.test(n) ? 'Stereo' : '';
  const edition = / extended /.test(n) ? 'Extended' : / director ?s cut /.test(n) ? "Director's Cut" :
    / remaster(ed)? /.test(n) ? 'Remaster' : '';
  const mbps = item.bytes && item.duration ? Math.round(item.bytes * 8 / item.duration / 100000) / 10 : 0;
  return { cz, sk, en, original, foreign, unknown, noDub, czSub, skSub, foreignSub, tit, subtitles, dubbing,
    confidence: unknown ? 'unknown' : explicit && dub || tit || noDub ? 'explicit' : 'likely',
    resolution, source, stereo3d, codec, hdr, sound, edition, mbps };
}

export type VideoInfo = ReturnType<typeof describeVideo>;

export function qualityLabel(info: VideoInfo) {
  return [info.resolution, info.source, info.stereo3d ? '3D' : '', info.codec, info.hdr, info.sound, info.edition,
    info.mbps ? '≈ ' + info.mbps + ' Mb/s' : '', info.dubbing === 'AI' || info.dubbing === 'amatérský' ? info.dubbing + ' dabing' : '',
    info.subtitles === 'hard' ? 'Titulky natvrdo' : info.subtitles === 'soft' ? 'Volitelné titulky' : ''].filter(Boolean).join(' · ');
}
