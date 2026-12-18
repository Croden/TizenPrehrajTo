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
<svg viewBox="0 0 242 322" width="72" height="96" stroke="#000" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round">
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

export const giftsArt = `
<svg width="60" height="40" viewBox="0 0 60 40" stroke="#000" stroke-width="1.8" stroke-linejoin="round">
  <g transform="rotate(-4 19 35)">
    <path d="M5 14H33V37H5Z" fill="#1f854b"/>
    <path d="M5 19H33V23H5Z" fill="#17643e" stroke="none"/>
    <path d="M3 12H35V19H3Z" fill="#39b869"/>
    <path d="M16 12H22V37H16ZM19 12Q4 12 9 5Q14 0 19 12Q23 1 29 5Q33 12 19 12Z" fill="#ffbf23"/>
  </g>
  <g transform="rotate(5 42 37)">
    <path d="M31 22H55V37H31Z" fill="#cb3137"/>
    <path d="M29 18H57V24H29Z" fill="#ed4752"/>
    <path d="M40 18H45V37H40ZM42 18Q29 18 34 12Q39 9 42 18Q47 8 51 12Q55 18 42 18Z" fill="#ffdf91"/>
  </g>
</svg>`;
