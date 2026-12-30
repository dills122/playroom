// Bubble Bay drawing kit. These are SVG fragments in local drawing units.
// map.js decides where each picture goes and which shapes are clickable.
const ink = '#102443'
const bubbles = (points) => points.map(([x, y, r]) => `
  <g transform="translate(${x} ${y}) scale(${r/10})">
    <circle r="10" fill="#b4fcff" opacity=".23"/>
    <circle r="9.5" fill="none" stroke="#9cffff" stroke-width="1.3"/>
    <path d="M-6-2Q-5-6-1-6M3 7Q6 6 7 4" fill="none" stroke="white" stroke-width="2.5"/>
  </g>`).join('')

const fish = `<path d="M0 0Q8-11 25-2L34-10 33 9 25 2Q9 11 0 0Z"/>`
const school = (x,y,s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#033c78" opacity=".55">
  ${fish}<g transform="translate(21 16) scale(.8)">${fish}</g>
  <g transform="translate(47 1) scale(.7)">${fish}</g>
  <g transform="translate(50 27) scale(.52)">${fish}</g></g>`

const coral = `<path fill="none" d="M0 0Q8-30-4-57T-7-109M3-24Q44-26 35-71M-1-43Q-38-43-35-79M-10-69Q17-68 18-101M-12-88Q-26-92-25-103M34-50Q53-48 52-71"/>`
const garden = `
  <path fill="#066c7b" d="M-10 5Q-60-67-36-169Q-24-102-2-96Q-28-165 27-221Q0-121 37-108Q14-151 74-180Q28-133 78-57L95 8Z"/>
  <path fill="#009887" d="M29 2C84-55-18-108 25-163Q47-123 67-124Q53-64 81-50Q62-126 119-131Q81-102 105-57L95 3Z"/>
  <path fill="#69c946" stroke="#084455" stroke-width="4" d="M15 2Q60-52 14-121Q76-88 57-30Q104-73 93-108Q135-65 71-13Q102-33 134-30L121 5Z"/>
  <path fill="none" stroke="#dbff71" stroke-width="5" d="M34-93Q53-61 43-40M103-78Q102-61 92-47"/>
  <g transform="translate(27 0)">
    <g stroke="#542651" stroke-width="21">${coral}</g>
    <g stroke="#f75265" stroke-width="14">${coral}</g>
    <g stroke="#ffad78" stroke-width="5" transform="translate(-2 -2)">${coral}</g>
  </g>
  <path fill="#382d70" d="M-15-23Q20-47 57-16Q100-44 140 7H-15Z"/>
  <path fill="#8061be" d="M-10-11Q7-39 46-20L32-20 11-10Z M77-18Q100-29 121-7Z"/>`

// A horizon, light shafts and two banks of coral. The sea is one painted layer.
export function water(width, height) {
  const bands = ['#6deada','#43dcd8','#30cdd8','#1dbcd4','#10abcd','#079cc7','#058cc0',
    '#047fbb','#0673b0','#0a68a7','#0b5ea1','#115497','#114b8d','#124488','#123e83','#15367a']
  return `<g stroke="none" stroke-linecap="round" stroke-linejoin="round">
    <g transform="scale(${width/800} ${height/520})">
      <rect width="800" height="520" fill="#6deada"/>
      ${bands.map((color,i) => `<path fill="${color}" d="M0 ${i*32}Q195 ${i*32-22} 370 ${i*32}T800 ${i*32-6}V520H0Z"/>`).join('')}
      <g fill="#e0ffef" opacity=".17">
        <path d="M235 0H322L132 430H0ZM350 0H381L312 438H243ZM425 0H544L734 453H505ZM555 0H580L800 313V400Z"/>
        <path d="M0 0H800V17Q744 4 666 30T514 18Q478 0 395 22T215 17T37 37L0 42Z"/>
      </g>
      <g stroke="#d5ffec" fill="none" opacity=".58">
        <path stroke-width="7" d="M0 20Q67 12 95 20T160 23M180 12Q253 26 327 11T517 10M570 25Q621 30 690 11T810 15"/>
        <path stroke-width="4" d="M33 39Q77 31 112 40M289 31Q344 21 375 28M458 29Q520 41 549 33M706 36Q736 22 812 32"/>
      </g>
      <path fill="#164787" d="M0 221L61 199 110 345 138 336 194 425 274 441 420 398 509 434 630 386 720 246 800 238V520H0Z"/>
      <path fill="#0e396a" d="M0 270L38 232 90 388 132 351 164 446 250 463 545 439 600 413 637 419 749 279 790 290 800 251V520H0Z"/>
      <path fill="#cc885b" d="M0 474Q162 412 372 457T800 445V524H0Z"/>
      <path fill="#ffd77a" d="M0 460Q142 415 369 451T800 431V510Q650 492 473 504T0 509Z"/>
      <path fill="#fff1af" d="M94 454Q196 425 364 451L179 450ZM284 481Q491 484 670 451Q531 493 284 488Z"/>
      <g fill="#c17c50"><ellipse cx="306" cy="465" rx="9" ry="3"/><ellipse cx="330" cy="470" rx="4" ry="2"/><ellipse cx="545" cy="477" rx="5" ry="3"/><ellipse cx="466" cy="495" rx="11" ry="3"/></g>
      ${school(269,65,.83)}${school(448,391,.78)}${school(45,265,.65)}
    </g>
    <g transform="translate(0 ${height}) scale(.94)">${garden}</g>
    <g transform="translate(${width} ${height}) scale(-.84 .84)">${garden}</g>
    <g transform="translate(${width/2-32} ${height-33}) rotate(-12)" fill="#ff8554" stroke="#732d4a" stroke-width="3">
      <path d="M0-22 9-6 29-3 12 6 14 21 0 12-19 18-14 2-27-10-8-9Z"/>
      <path d="M-3-11-6-4-14-5M9 1H15" stroke="#ffe78a" fill="none"/>
    </g>
    <g>${bubbles([[30,103,10],[48,81,5],[28,48,7],[width-30,254,13],[width-46,228,8],[width-23,200,5],
      [width/2+42,72,16],[width/2+64,48,6],[width/2-26,height-115,8],[width/2+3,height-96,4]])}</g>
  </g>`
}

// Captain Pip and the little yellow bathysphere, drawn in a 320 by 260 box.
export const sub = `<g stroke="${ink}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="none">
  <path fill="#7694b0" d="M65 166H24V128H69Z"/>
  <g fill="#ff8731">
    <path d="M30 151C1 128 0 86 21 89Q39 89 30 151Z"/>
    <path d="M30 149Q60 209 35 211Q15 209 30 149Z"/>
    <circle cx="30" cy="149" r="13" fill="#ffdb41"/>
  </g>
  <path d="M89 93 58 66Q39 55 43 78L58 127 82 134" fill="#ef6035"/>
  <rect x="89" y="208" width="17" height="31" rx="6" fill="#57769d"/>
  <rect x="213" y="207" width="17" height="31" rx="6" fill="#57769d"/>
  <path d="M63 231H237Q249 231 255 218L268 223Q264 248 236 248H65Z" fill="#6992b4"/>
  <path d="M78 236H222" stroke="#d6ffff" stroke-width="4"/>
  <path d="M117 64V28Q117 12 134 12H170V34H141V61" fill="#91b9c5"/>
  <path d="M124 33V26Q124 19 136 19H153" stroke="#defdfc" stroke-width="5"/>
  <rect x="153" y="6" width="24" height="33" rx="6" fill="#ffb629"/>
  <ellipse cx="175" cy="22" rx="9" ry="15" fill="#64e2f0"/>
  <rect x="202" y="32" width="34" height="51" rx="16" fill="#da4152"/>
  <path stroke="#ffc3a6" stroke-width="7" d="M211 52Q210 39 222 41"/>
  <rect x="195" y="59" width="49" height="14" rx="7" fill="#8db4c3"/>
  <path d="M241 121 294 109 307 156 261 174Z" fill="#f58123"/>
  <ellipse cx="295" cy="133" rx="15" ry="26" transform="rotate(-13 295 133)" fill="#fff8ad"/>
  <path d="M45 143Q40 82 104 63Q164 44 215 64Q269 79 276 138Q286 211 202 224Q122 239 70 202Q45 183 45 143Z" fill="#e46618"/>
  <path d="M47 146Q36 73 136 60Q255 39 273 141Q268 199 161 202Q51 204 47 146Z" fill="#ffb616" stroke="none"/>
  <path d="M54 121Q65 66 139 60Q216 49 252 97Q206 73 136 94T54 121Z" fill="#ffe955" stroke="none"/>
  <path d="M68 94Q83 77 111 75" stroke="#fffaba" stroke-width="8"/>
  <g stroke-width="2.7" fill="#8f4e31">
    <circle cx="60" cy="139" r="4"/><circle cx="69" cy="173" r="4"/><circle cx="243" cy="97" r="4"/><circle cx="260" cy="164" r="4"/>
  </g>
  <path stroke="#733626" stroke-width="6" d="M79 124V151M92 119V155"/>
  <circle cx="173" cy="137" r="91" fill="#b26318" stroke="none"/>
  <circle cx="172" cy="132" r="87" fill="#7291b5"/>
  <path d="M88 130A84 84 0 0 1 254 118L227 131 170 81 120 139Z" stroke="none" fill="#d3f9ed"/>
  <circle cx="172" cy="132" r="73" fill="#087fa2"/>
  <circle cx="174" cy="123" r="63" fill="#3bc9dc" stroke="none"/>
  <g stroke-width="3" fill="#274570">
    ${Array.from({length:10},(_,i)=>`<circle transform="rotate(${36*i} 172 132)" cx="172" cy="52" r="3"/>`).join('')}
  </g>
  <g stroke="#481a45" stroke-width="4">
    <path fill="#ea517b" d="M141 141Q149 186 113 165Q109 177 128 182Q142 188 151 176Q142 192 158 196Q174 201 179 181Q184 201 204 188Q210 184 204 172Q226 180 230 157L212 135Z"/>
    <path fill="#ff7590" d="M137 148C106 52 237 48 216 132Q209 171 170 168Q147 166 137 148Z"/>
    <path d="M140 107Q147 82 174 86" stroke="#ffc7b1" stroke-width="7"/>
    <ellipse cx="163" cy="123" rx="11" ry="18" fill="#fffcea"/>
    <ellipse cx="195" cy="120" rx="11" ry="18" fill="#fffcea"/>
    <ellipse cx="166" cy="126" rx="6" ry="12" fill="${ink}" stroke="none"/>
    <ellipse cx="198" cy="122" rx="6" ry="12" fill="${ink}" stroke="none"/>
    <path stroke="white" d="M167 120v2M199 116v2"/>
    <path d="M168 148Q186 173 195 143Q180 150 168 148Z" fill="#812250"/>
    <path d="M152 146h6M205 141h5" stroke="#e3446e" stroke-width="6"/>
    <path d="M122 124C114 62 204 43 219 109" stroke="${ink}" stroke-width="10"/>
    <path d="M122 121C114 62 204 43 219 109" stroke="#6b66dc" stroke-width="4"/>
    <rect x="114" y="112" width="23" height="43" rx="11" fill="#6762d3" transform="rotate(-12 126 132)"/>
    <path d="M121 124V136" stroke="#c5d9ff" stroke-width="5"/>
    <rect x="211" y="103" width="16" height="37" rx="8" fill="#6762d3"/>
  </g>
  <path stroke="#fff" opacity=".74" d="M114 98Q123 80 142 72M147 70l3-1M235 144Q235 156 226 165" stroke-width="7"/>
</g>`

// Each bubble is a 164 by 164 illustration with a light space for the caption.
const icons = {
  reef: `<g stroke-linecap="round" transform="translate(72 99) scale(.69)">
    <g stroke="${ink}" stroke-width="25">${coral}</g>
    <g stroke="#fc4564" stroke-width="15">${coral}</g>
    <g stroke="#ffad80" stroke-width="6" transform="translate(-2 -2)">${coral}</g>
  </g>
  <path fill="#43ab56" d="M48 97 35 77 58 87 55 70 72 94 94 94 114 74 111 90 127 83 115 102Z"/>`,
  cave: `<path d="M112 61Q124 5 80 28" fill="none"/>
    <circle cx="75" cy="28" r="10" fill="#fff783"/>
    <path d="M107 68 136 48 133 93 110 79Q101 103 65 96Q23 89 44 57Q58 38 91 44Q105 48 107 68Z" fill="#7f5aca"/>
    <path d="M46 78Q51 58 77 67Q86 77 77 91Q52 98 46 78Z" fill="#382054"/>
    <path d="M47 77 56 80 59 68 66 76 74 66Q49 62 47 77Z" fill="white" stroke-width="2"/>
    <circle cx="87" cy="57" r="12" fill="white"/><circle cx="84" cy="56" r="5"/>
    <path d="M103 70Q132 64 115 85Q104 87 103 70Z" fill="#ec9fe3"/>`,
  wreck: `<g transform="rotate(-10 82 72)">
    <rect x="41" y="33" width="83" height="61" rx="17" fill="#d86329"/>
    <rect x="41" y="55" width="83" height="42" rx="4" fill="#8e4432"/>
    <path d="M48 45H118M48 82H117" stroke="#5a3029"/>
    <path d="M52 34H62V96H52ZM103 34H113V96H103Z" fill="#ffde49"/>
    <path d="M38 58H127V68H38Z" fill="#ffb736"/>
    <rect x="73" y="57" width="19" height="21" rx="4" fill="#fff372"/>
    <path d="M82 65V70"/>
  </g><path fill="#fffbb6" stroke-width="2" d="M105 10 110 23 124 28 110 33 105 47 100 33 87 28 100 23Z"/>`,
  lab: `<g transform="rotate(12 82 68)">
    <path fill="#f0fff9" d="M68 28H96V55L121 85Q126 100 109 100H53Q39 100 43 85L68 55Z"/>
    <path fill="#83e735" stroke="none" d="M64 66Q74 60 83 65L100 67 116 87Q121 96 106 96H55Q42 96 49 86Z"/>
    <rect x="62" y="24" width="40" height="11" rx="5" fill="#ff995f"/>
    <path d="M59 87 70 73" stroke="white" stroke-width="6"/>
    <circle cx="92" cy="80" r="5" fill="#dfff98" stroke="none"/>
  </g><circle cx="58" cy="44" r="8" fill="#abff85"/><circle cx="68" cy="21" r="5" fill="#caffb8"/>`,
}
const rims = { reef: '#ff8ca9', cave: '#ba95ff', wreck: '#ffd048', lab: '#79eea9' }

export function port(key) {
  key = key.toLowerCase()
  return `<g stroke="${ink}" stroke-linejoin="round" stroke-linecap="round" stroke-width="5">
    <circle cx="82" cy="84" r="79" fill="#16305c"/>
    <circle cx="82" cy="79" r="77" fill="${rims[key]}"/>
    <path d="M11 74A71 71 0 0 1 136 34" fill="none" stroke="#fffde1" stroke-width="7"/>
    <circle cx="82" cy="79" r="65" fill="#66dfe3" stroke-width="4"/>
    <circle cx="82" cy="72" r="57" fill="#b3f6f9" stroke="none"/>
    <g stroke-width="4">${icons[key]}</g>
    <path d="M26 64Q28 48 41 41M44 37l4-3" fill="none" stroke="white" stroke-width="8"/>
    <rect x="18" y="99" width="128" height="48" rx="21" fill="var(--face)" stroke-width="4"/>
    <path d="M35 140H128" stroke="#143360" opacity=".18" stroke-width="6"/>
  </g>`
}
