// Hand-drawn sprites in one local sheet so the map and field guide use the same art.
const sprites = `
<defs>
  <radialGradient id="pearl" cx=".34" cy=".23" r=".8">
    <stop stop-color="#fffad4"/><stop offset=".65" stop-color="#e1dfea"/><stop offset="1" stop-color="#8580b6"/>
  </radialGradient>
  <radialGradient id="dust" cx=".26" cy=".2" r=".82">
    <stop stop-color="#ffd077"/><stop offset=".53" stop-color="#ff814a"/><stop offset="1" stop-color="#bd3241"/>
  </radialGradient>
  <radialGradient id="cream" cx=".38" cy=".24" r=".8">
    <stop stop-color="#fff6bd"/><stop offset=".63" stop-color="#f9bf71"/><stop offset="1" stop-color="#cb6d5a"/>
  </radialGradient>
  <radialGradient id="ice" cx=".27" cy=".18" r=".88">
    <stop stop-color="#98ffff"/><stop offset=".53" stop-color="#3eacfa"/><stop offset="1" stop-color="#3441c4"/>
  </radialGradient>
  <radialGradient id="shine" cx=".31" cy=".22" r=".79">
    <stop offset=".63" stop-color="#261746" stop-opacity="0"/>
    <stop offset=".8" stop-color="#301769" stop-opacity=".08"/>
    <stop offset=".87" stop-color="#331459" stop-opacity=".29"/>
    <stop offset="1" stop-color="#291554" stop-opacity=".3"/>
  </radialGradient>
  <clipPath id="disc"><circle r="65"/></clipPath>
  <g id="crater">
    <ellipse cy="3" rx="14" ry="11" fill="#fff3de"/>
    <ellipse rx="14" ry="11" fill="#8980a7"/>
    <ellipse cy="2" rx="12" ry="9" fill="#b3aebb"/>
  </g>
  <g id="moon">
    <circle r="65" fill="url(#pearl)"/>
    <use href="#crater" transform="translate(-29 -31) rotate(-38)"/>
    <use href="#crater" transform="translate(6 -42) scale(.53)"/>
    <use href="#crater" transform="translate(16 18) rotate(-12) scale(1.35)"/>
    <use href="#crater" transform="translate(-24 26) rotate(24) scale(.63)"/>
    <use href="#crater" transform="translate(44 -18) rotate(56) scale(.62)"/>
    <path d="M-31 7h1M-19 13h1M3 -8h1M24 -22h1" stroke="#9f99aa" stroke-width="6"/>
  </g>
  <g id="mars" clip-path="url(#disc)" transform="rotate(-18)">
    <circle r="65" fill="url(#dust)"/>
    <path d="M-72 -3q15 0 21 -9t32 -2q18 14 36 11c38 -6 3 20 -17 17s-16 16 -32 12s-32 -18 -40 -9M36 -47q-29 12 1 17t24 15l18 -19M-7 44q5 -20 23 -15t42 -7l1 19Z" fill="#ac3540" opacity=".62"/>
    <path d="M-61 -4l19 -1 17 9h19M6 35l24 -1" stroke="#862333" stroke-width="5"/>
    <path d="M-43 -57q10 12 22 9t19 0t39 -7l-6 -20h-80Z" fill="#fff4dd"/>
    <path d="M10 -25h1M-8 20h1M-35 34h1" stroke="#c34730" stroke-width="6"/>
  </g>
  <g id="jupiter" clip-path="url(#disc)" transform="rotate(10)">
    <circle r="65" fill="url(#cream)"/>
    <path d="M-66 -53Q1 -34 65 -53M-69 -30C-27 -15 -30 -29 11 -19Q43 -14 73 -31M-68 3q18 9 40 8C7 9 28 33 71 3M-52 42Q0 55 58 38" stroke="#c75a37" stroke-width="12"/>
    <path d="M-67 -45Q0 -23 62 -45M-72 -10Q-25 2 -8 0T66 -11M-68 23Q-18 30 -4 34T68 21M-34 54Q3 63 51 50" stroke="#ffeaca" stroke-width="8"/>
    <path d="M-70 17Q-42 24 -18 22T17 31M30 -6Q45 -6 60 -11" stroke="#986375" stroke-width="4"/>
    <ellipse cx="26" cy="18" rx="19" ry="12" fill="#fff2c9"/>
    <ellipse cx="26" cy="18" rx="15" ry="9" fill="#c73425"/>
    <path d="M18 19q5 -6 14 -3" stroke="#ff8151" stroke-width="4"/>
  </g>
  <g id="saturn" transform="rotate(-24)">
    <ellipse rx="105" ry="23" fill="none" stroke="#ffeaa4" stroke-width="17"/>
    <circle r="65" fill="url(#cream)"/>
    <g clip-path="url(#disc)">
      <path d="M-64 -46Q0 -32 64 -46M-70 -29Q0 -14 70 -29M-69 7Q0 21 69 7M-65 39Q0 52 65 39" stroke="#d6954c" stroke-width="8"/>
      <path d="M-74 -15Q0 1 74 -15M-68 30Q0 44 68 30" stroke="#fff2bb" stroke-width="8"/>
    </g>
  </g>
  <g id="ring" transform="rotate(-24)">
    <path d="M-105 0a105 23 0 0 0 210 0" stroke="#7c4770" stroke-width="25"/>
    <path d="M-105 0a105 23 0 0 0 210 0" stroke="#ffeaa4" stroke-width="18"/>
    <path d="M-102 0a102 21 0 0 0 204 0" stroke="#c9846d" stroke-width="4"/>
  </g>
  <g id="neptune" clip-path="url(#disc)" transform="rotate(-18)">
    <circle r="65" fill="url(#ice)"/>
    <path d="M-60 -41Q0 -28 65 -41M-68 -13Q2 4 69 -13M-67 24Q0 41 67 24M-48 48Q0 57 48 48" stroke="#244ba8" opacity=".44" stroke-width="10"/>
    <ellipse cx="-20" cy="19" rx="17" ry="8" fill="#2745a6"/>
    <path d="M-33 6l31 6m0 -26 35 -5M-7 26l35 -4M14 -5l28 -4" stroke="#ddffff" stroke-width="4"/>
  </g>
  <g id="gloss">
    <circle r="65" fill="url(#shine)" stroke="#1d1348" stroke-width="4"/>
    <path d="M-53 -22Q-45 -40 -29 -48M-18 -53l4 -1" stroke="#fff" opacity=".75" stroke-width="6"/>
    <path d="M21 55Q44 45 54 22" stroke="#fff" opacity=".24" stroke-width="4"/>
  </g>
  <g id="spark" fill="#fff4a6">
    <path d="M0 -13L3 -3L12 0L3 3L0 13L-3 3L-12 0L-3 -3Z"/>
  </g>
  <pattern id="field" width="267" height="193" patternUnits="userSpaceOnUse">
    <image href="stars.svg" width="267" height="193"/>
  </pattern>
  <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#151447"/><stop offset=".52" stop-color="#382370"/><stop offset="1" stop-color="#101f55"/>
  </linearGradient>
</defs>
<rect width="800" height="470" fill="url(#sky)"/>
<path d="M-10 370Q155 170 310 245T812 0V90Q526 425 286 307T-10 452" fill="#9064dd" opacity=".13"/>
<path d="M-10 380Q157 185 324 269T810 15M-10 351Q166 162 321 232T810 -28" stroke="#bc8cea" opacity=".2" stroke-width="3" fill="none"/>
<rect width="800" height="470" fill="url(#field)"/>
<path d="M114 120 C32 366 124 356 230 335S260 110 403 129S366 375 542 335S552 160 688 117" stroke="#9ad6ff" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round" fill="none"/>
<g transform="translate(272 78) rotate(-23)">
  <path d="M0 -7l-90 7 90 7" fill="#8fdaff" opacity=".7"/>
  <use href="#spark"/>
</g>
<g transform="translate(738 312) rotate(-23) scale(.8)">
  <path d="M0 -7l-90 7 90 7" fill="#8fdaff" opacity=".7"/>
  <use href="#spark"/>
</g>
<use href="#spark" x="388" y="389"/><use href="#spark" x="560" y="90"/>
<use href="#spark" x="675" y="392"/><use href="#spark" x="71" y="330"/>
`;

function drawSky(layers) {
  const sizes = { moon:.78, mars:.86, jupiter:1.1, saturn:.95, neptune:.91 };
  document.getElementById('stars').innerHTML = sprites + layers.map(({x,y,key,label}) => `
    <g transform="translate(${x} ${y})" id="spot-${key}" stroke-linecap="round" fill="none">
      <g class="sight" stroke="#ffe169">
        <circle r="84" stroke-width="3" stroke-dasharray="1 8"/>
        <path d="M-74 -45V-67H-52M52 -67H74V-45M-74 45V67H-52M52 67H74V45" stroke-width="6"/>
      </g>
      <g transform="scale(${sizes[key]})" id="art-${key}">
        <use href="#${key}"/><use href="#gloss"/>
        ${key === 'saturn' ? '<use href="#ring"/>' : ''}
      </g>
      <text class="caption" y="107" text-anchor="middle" stroke="#140f3f" stroke-width="10" paint-order="stroke" fill="#fff">${label}</text>
    </g>`).join('');
}
