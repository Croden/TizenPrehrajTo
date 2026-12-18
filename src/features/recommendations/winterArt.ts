// Kresby podle Ballness (render/ball.ts, sled.ts, winter.ts a snowman.ts).
// Každou pohyblivou část nese HTML obal. SVG zůstávají na TV statická.
export const sledArt = `
<svg viewBox="0 0 52 18" width="52" height="18" stroke="#000" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">
  <path d="M8 14L10 6H14L12 14ZM22 15L23 6H27L26 15ZM37 14L36 6H40L41 14Z" fill="#a8743a"/>
  <path d="M3 3Q22 4.1 42 2.5L42 6Q23 7.5 3 6Z" fill="#d0a264"/>
  <path d="M3 13Q23 14.4 40 12.8Q47 11.6 47 5Q47 3 50 4Q51 14 41 16Q21 17.5 3 16Z" fill="#bd8e52"/>
  <path d="M41 3Q44 8 49 4" fill="none"/>
</svg>`;

// Stín a odlesk tvoří jednu vrstvu. Pohled i mrkání mají vlastní osu.
export const ballArt = `
<div class="pt-xmas-roll">
  <svg viewBox="0 0 100 100" width="32" height="32">
    <circle cx="50" cy="50" r="46.5" fill="#bb4f00"/>
    <path d="M78 13A46.5 46.5 0 0 1 11 75A42.8 42.8 0 0 0 78 13" fill="#aa4700"/>
    <path d="M16 45A34.4 34.4 0 0 1 37.3 18" fill="none" stroke="#d0661a" stroke-width="6" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="46.5" stroke="#000" stroke-width="7" fill="none"/>
  </svg>
</div>
<div class="pt-xmas-gaze"><div class="pt-xmas-ball-eyes">
  <svg width="12" height="10"><ellipse cx="2.5" cy="5" rx="1.55" ry="4.1"/><ellipse cx="9.5" cy="5" rx="1.55" ry="4.1"/></svg>
</div></div>`;

export const penguinArt = `
<div class="pt-xmas-waddle"><div class="pt-xmas-turn">
  <svg viewBox="0 0 140 124" width="42" height="37.2" stroke="#000" stroke-width="4.6" stroke-linejoin="round">
    <g fill="#f7a41d">
      <ellipse cx="43" cy="113" rx="17" ry="8" transform="rotate(-7 43 113)"/>
      <ellipse cx="95" cy="113" rx="17" ry="8" transform="rotate(6 95 113)"/>
    </g>
    <g fill="#262a33">
      <path d="M34 28Q5 36 4 72Q4 94 24 82L42 59Z"/>
      <path d="M106 27Q133 37 136 70Q136 94 116 81L98 59Z"/>
      <path d="M70 4Q100 6 115 34Q129 58 116 87Q102 117 70 117Q37 117 24 89Q10 59 25 32Q41 6 70 4Z"/>
    </g>
    <path d="M30 37Q37 21 55 15" stroke="#454b59" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g stroke="none">
      <path fill="#fff" d="M65 113C38 113 25 89 28 63C30 36 39 21 50 21Q60 21 65 31Q71 19 82 21C94 22 101 37 103 61C104 89 93 113 65 113Z"/>
      <path fill="#dfe6ee" d="M94 30Q103 45 103 65Q104 112 65 113Q52 113 43 106Q77 119 92 84Q103 59 94 30"/>
    </g>
    <path d="M50 58Q62 54 74 59L60 73Z" fill="#f7a41d"/>
    <path d="M55 61L67 63L60 69Z" stroke="none" fill="#e2850f"/>
  </svg>
  <div class="pt-xmas-penguin-eyes">
    <svg width="12" height="7"><ellipse cx="2.1" cy="3.5" rx="1.7" ry="2.8"/><ellipse cx="9.7" cy="3.5" rx="1.7" ry="2.8"/></svg>
  </div>
</div></div>`;

// Plzeňský kulich. Na skutečné TV má lem výšku jen čtyři pixely.
function sprig(x: number, y: number, color: string) {
  return `<g transform="translate(${x} ${y})">
    <path d="M0 10V-9M0 4L-6 0M0 0L6 -5M0 -4L-5 -8M0 6L5 2" fill="none" stroke="${color}" stroke-width="2.4"/>
    <circle cy="-10" r="1.9" fill="#cf3039" stroke="none"/>
  </g>`;
}

export const snowmanArt = `
<svg viewBox="0 0 242 322" width="54" height="72" stroke="#000" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M89 158L50 144L43 127L37 127L41 143L28 140L15 127L10 129L18 140L4 139L5 145L28 148L58 159L89 168Z
    M160 155L208 135L224 125L231 115L236 118L229 130L219 138L230 146L225 151L210 142L162 165Z" fill="#7a4f2b"/>
  <path d="M121 186C157 185 183 211 184 249Q186 277 166 296Q144 316 120 316Q97 314 75 295Q52 276 54 249C54 214 82 186 121 186Z" fill="#fff"/>
  <path d="M158 202Q195 229 175 277Q157 308 120 313Q88 308 69 286Q112 315 151 281Q182 247 158 202" stroke="none" fill="#d5e4ef"/>
  <path d="M120 116Q162 116 169 152Q174 186 146 204Q120 219 96 203Q72 188 78 152Q84 118 120 116Z" fill="#fff"/>
  <path d="M152 132Q171 148 165 174Q154 215 111 207L99 201Q137 204 151 173Q159 150 152 132" fill="#d5e4ef" stroke="none"/>
  <path d="M110 140L116 140L119 145L115 149H110L108 145ZM108 159L114 160L116 165L112 169L106 168L105 164ZM110 181L116 180L118 185L115 189H110L108 185Z" fill="#22252b" stroke="none"/>
  <path d="M118 59C139 59 153 75 152 96Q151 125 124 131Q102 135 88 117Q76 101 88 79Q98 60 118 59Z" fill="#fff"/>
  <path d="M145 79Q158 117 122 129Q105 131 93 117Q114 128 134 111Q147 99 145 79" fill="#d5e4ef" stroke="none"/>
  <ellipse cx="103" cy="84" rx="3.5" ry="8.6" stroke="none"/><ellipse cx="120" cy="84" rx="3.5" ry="8.6" stroke="none"/>
  <path fill="#f2861c" d="M52 110L103 94L108 95L111 108L105 111L53 113Z"/>
  <path d="M70 106L104 103L108 107L103 109L59 111Z" fill="#cf6a0f" stroke="none"/>
  <path d="M83 102L82 106M94 99L93 103" fill="none" stroke-width="1.6" stroke="#7d400b"/>
  <g transform="rotate(7 119 63)">
    <path d="M106 32Q100 27 104 21Q102 15 108 14Q110 8 116 10Q120 6 124 11Q130 8 131 15Q138 17 134 24Q137 29 131 33Z" fill="#c2252f"/>
    <path d="M89 61Q86 26 118 26Q151 25 150 62Z" fill="#1f5b3d"/>
    <path d="M136 33Q148 40 147 60H137Q141 45 136 33" fill="#17462f" stroke="none"/>
    ${sprig(102, 47, '#f3ecd2')}${sprig(118, 43, '#e3c56d')}${sprig(135, 47, '#e3c56d')}
    <path d="M87 57Q88 55 92 55L147 56Q154 57 152 65Q152 73 145 72L91 71Q84 70 87 57Z" fill="#d8b45c"/>
    <path d="M140 58L148 59Q152 65 147 70H139Z" fill="#b99443" stroke="none"/>
    <path d="M97 60H110V68H97Z" fill="#143a27" stroke="none"/>
  </g>
</svg>`;

// Dva balíčky u kmene podle tree() z Ballness. Každý stojí na své části svahu.
export function giftArt(blue: boolean) {
  const box = blue ? '#3d8fe0' : '#e2413a';
  const ribbon = blue ? '#f4c531' : '#f6e7a1';
  const width = blue ? 22 : 28;
  const height = blue ? 30 : 21;
  return `<svg width="${blue ? 14 : 17}" height="${blue ? 20 : 15}" viewBox="-16 -8 32 ${height + 10}" stroke="#000" stroke-width="2.2" stroke-linejoin="round">
    <g transform="rotate(${blue ? 2 : -2})">
      <path fill="${box}" d="M${-width / 2} ${height}L${1-width / 2} 0L${width / 2} 1L${width / 2-0.5} ${height}Z"/>
      <path fill="${ribbon}" stroke="none" d="M-2.5 1h5v${height-2}h-5Z"/>
      <path fill="${ribbon}" d="M0 0Q-10 -11 -8.5 -1ZM0 0Q10 -11 8.5 -1Z"/>
    </g>
  </svg>`;
}

// Patra z tierPath v Ballness, sníh na větvích zjednodušený pro výšku 60–88 px.
// Hvězda má stejný obrys jako sběratelská hvězda z render/star.ts.
const decorations = `
  <path fill="none" stroke-width="6" d="M25 173Q76 187 124 163M38 135Q77 145 113 128M53 102Q77 111 103 96"/>
  <path fill="none" stroke="#f6e7a1" stroke-width="3" d="M25 173Q76 187 124 163M38 135Q77 145 113 128M53 102Q77 111 103 96"/>
  <circle cx="33" cy="187" r="5" fill="#e2413a"/>
  <circle cx="70" cy="190" r="5.5" fill="#f4c531"/>
  <circle cx="120" cy="179" r="5" fill="#3d8fe0"/>
  <circle cx="50" cy="150" r="5" fill="#e2413a"/>
  <circle cx="95" cy="150" r="5" fill="#f08a2c"/>
  <circle cx="67" cy="116" r="5" fill="#e2413a"/>
  <circle cx="100" cy="113" r="4.5" fill="#f4c531"/>
  <circle cx="72" cy="82" r="4.5" fill="#3d8fe0"/>
  <circle cx="85" cy="61" r="4" fill="#e2413a"/>
  <path fill="#ffd53d" stroke-width="3" d="M76 2Q73 8 71 14Q65 14 59 15Q63 21 67 26Q66 33 66 40Q72 37 78 32Q83 36 89 39Q89 32 88 26Q93 21 97 15Q90 14 84 14Q80 8 76 2Z"/>
  <path fill="#e9a41c" stroke="none" d="M68 37L78 30L86 34L85 24L94 17L86 26L87 36L78 30.5Z"/>`;

export function treeArt(width: number, height: number, decorated: boolean) {
  return `<svg viewBox="${decorated ? '0 0 150 220' : '0 24 150 196'}" width="${width}" height="${height}" stroke="#000" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#6d4526" d="M66 218L69 180H83L85 218Z"/>
  <path fill="#2f8a4c" d="M70 128Q40 162 10 188Q20 200 28 199Q36 192 43 190Q53 198 61 197Q70 192 77 190Q87 198 95 197Q103 192 110 191Q120 198 128 197Q137 192 144 186Q110 159 84 128Z"/>
  <path fill="#236b3b" stroke="none" d="M13 188Q78 164 141 186L128 195L110 189L95 195L77 188L61 195L43 188L28 197Z"/>
  <path fill="#fff" d="M48 149Q30 165 18 180Q25 184 35 174Q38 169 44 175Q46 161 51 164Q57 165 48 149ZM101 145Q112 154 118 164Q112 170 107 160Q104 165 100 158Q90 164 101 145ZM130 173Q137 177 140 183Q126 188 130 173Z"/>
  <path fill="#2f8a4c" d="M65 95Q45 127 19 151Q29 159 36 159Q42 154 48 154Q55 163 62 162Q69 155 74 153Q82 159 89 159Q95 154 101 152Q108 162 115 161Q122 155 127 149Q101 124 83 95Z"/>
  <path fill="#236b3b" stroke="none" d="M22 151Q74 130 124 149L115 159L101 150L89 157L74 151L62 160L48 152L36 157Z"/>
  <path fill="#fff" d="M47 118Q39 126 36 133Q44 142 47 129Q58 135 47 118ZM98 114Q113 129 122 144Q117 147 111 140Q105 145 102 133Q94 137 93 128Q92 124 98 114Z"/>
  <path fill="#2f8a4c" d="M66 65Q55 95 34 117Q45 128 52 127Q58 121 64 119Q72 126 78 125Q85 120 90 119Q98 125 105 125Q112 120 117 115Q97 92 88 65Z"/>
  <path fill="#236b3b" stroke="none" d="M37 117Q75 97 114 115L105 123L90 117L78 123L64 117L52 125Z"/>
  <path fill="#fff" d="M55 86Q44 100 37 113Q43 118 48 106Q55 113 56 98Q70 101 55 86ZM99 87Q104 94 106 101Q96 105 94 95Z"/>
  <path fill="#2f8a4c" d="M76 29Q63 62 46 87Q56 97 60 96Q65 91 69 87Q74 97 78 96Q83 91 87 90Q92 97 96 96Q101 91 105 85Q91 59 79 29Z"/>
  <path fill="#236b3b" stroke="none" d="M49 87Q79 67 102 85L96 94L87 88L78 94L69 85L60 94Z"/>
  <path fill="#fff" d="M61 59Q56 66 54 73Q71 74 61 59ZM89 48Q97 65 102 80Q95 79 94 70Q88 73 86 60Q77 59 89 48Z"/>
  ${decorated ? decorations : ''}
</svg>`;
}
