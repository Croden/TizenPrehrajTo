function parseCueTime(str: string) {
  const m = /(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})/.exec(str);
  if (!m) return NaN;
  return (parseInt(m[1] || '0', 10) * 3600) + parseInt(m[2], 10) * 60 +
    parseInt(m[3], 10) + parseInt((m[4] + '00').slice(0, 3), 10) / 1000;
}

// WebVTT i SRT → [{s, e, text}]; text zůstává se značkami, vykreslí
// se bezpečně přes renderCueText (jen i/b/u, nic jako HTML)
export function parseSubtitles(raw: string) {
  const blocks = String(raw).replace(/^﻿/, '').replace(/\r\n?/g, '\n').split(/\n{2,}/);
  const cues = [];
  for (let i = 0; i < blocks.length; i++) {
    const lines = blocks[i].split('\n');
    for (let j = 0; j < lines.length; j++) {
      if (lines[j].indexOf('-->') === -1) continue;
      const parts = lines[j].split('-->');
      const s = parseCueTime(parts[0]);
      const e = parseCueTime(parts[1]);
      const text = lines.slice(j + 1).join('\n').replace(/^\s+|\s+$/g, '');
      if (!isNaN(s) && !isNaN(e) && text) cues.push({ s: s, e: e, text: text });
      break;
    }
  }
  cues.sort(function (a, b) { return a.s - b.s; });
  return cues;
}
