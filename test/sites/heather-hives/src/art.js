// Every drawing on the site. Pure strings, so the build can print them into the HTML too.
export const INK = '#2a1a3e'
const HEATHER = '#7b3f8f', PALE = '#f6ecd0', HONEY = '#f2b632', LICHEN = '#a9b872', ROSE = '#e58fa9'
const s = (extra = '') => `stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" ${extra}`

export function bee(x, y, scale = 1, turn = 0, kind = 'worker') {
  const long = kind === 'queen' ? 20 : kind === 'wasp' ? 15 : 13
  const body = kind === 'wasp' ? '#ffe14a' : kind === 'queen' ? '#d98324' : HONEY
  const dead = kind === 'dead'
  return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${scale})">
    <g fill="#fff" fill-opacity="${dead ? 0.4 : 0.85}" stroke="${INK}" stroke-width="1.6"><ellipse cx="-2" cy="-10" rx="5" ry="10" transform="rotate(${dead ? 60 : -24})"/><ellipse cx="-2" cy="10" rx="5" ry="10" transform="rotate(${dead ? -60 : 24})"/></g>
    <ellipse cx="${-long}" rx="${long}" ry="7.5" fill="${dead ? '#b9a98a' : body}" stroke="${INK}" stroke-width="2"/>
    <path d="M${-long - 5} -7v14M${-long + 2} -7v14" stroke="${INK}" stroke-width="3.4"/>
    <circle cx="3" r="6.5" fill="${kind === 'wasp' ? INK : '#8a5a2b'}" stroke="${INK}" stroke-width="2"/><circle cx="11" r="4.4" fill="${INK}"/>
    ${kind === 'queen' ? '<circle cx="3" r="3.6" fill="#fff"/>' : ''}${kind === 'pollen' ? '<circle cx="-7" cy="11" r="4.5" fill="#ff8d2e" stroke="#2a1a3e" stroke-width="1.4"/><circle cx="-7" cy="-11" r="4.5" fill="#ff8d2e" stroke="#2a1a3e" stroke-width="1.4"/>' : ''}
  </g>`
}

// One hive, seen from the front. `boxes` is how tall it stands.
export function hive({ paint, boxes = 2, stripe = PALE }, label = '') {
  let y = 104, out = ''
  for (let i = 0; i < boxes; i++) {
    const h = i ? 19 : 29
    y -= h
    out += `<path d="M22 ${y}h76v${h}h-76z" fill="${i % 2 ? stripe : paint}" ${s()}/><path d="M50 ${y + 9}h20" ${s('stroke-width="5"')}/>`
  }
  return `<svg viewBox="0 0 120 122" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>
  <ellipse cx="60" cy="116" rx="52" ry="5" fill="${INK}" opacity=".25"/>
  <path d="M30 108l-6 11M90 108l6 11" ${s()}/><path d="M16 104h88v6h-88z" fill="#c79a5b" ${s()}/>${out}
  <path d="M44 100h32" stroke="${INK}" stroke-width="7"/>
  <path d="M14 ${y}l8-13h76l8 13z" fill="#d7dce0" ${s()}/><path d="M30 ${y - 7}h34" stroke="#fff" stroke-width="3"/>
  ${bee(100, 88, 0.55, 200)}</svg>`
}

export function shed() {
  return `<svg viewBox="0 0 120 122" aria-hidden="true"><ellipse cx="60" cy="116" rx="54" ry="5" fill="${INK}" opacity=".25"/>
  <path d="M16 56h88v60h-88z" fill="#b9d0d8" ${s()}/><path d="M34 56v60M52 56v60M86 56v60" stroke="${INK}" opacity=".35" stroke-width="2"/>
  <path d="M6 58l54-36 54 36z" fill="${HEATHER}" ${s()}/><path d="M54 76h26v40h-26z" fill="${PALE}" ${s()}/>
  <path d="M24 72h20v18h-20z" fill="${HONEY}" ${s()}/><path d="M34 72v18M24 81h20" stroke="${INK}" stroke-width="2"/>
  <path d="M90 116v-13h16v13z" fill="${HONEY}" ${s()}/><path d="M89 102h18" ${s('stroke-width="5"')}/></svg>`
}

const tuft = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0c-3-12-9-17-14-20M0 0c0-14 1-20 2-27M0 0c4-12 10-15 17-18" stroke="#5c7a3f" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="#a24fae"><circle cx="-14" cy="-20" r="5"/><circle cx="-9" cy="-13" r="4"/><circle cx="2" cy="-28" r="6"/><circle cx="1" cy="-17" r="4"/><circle cx="17" cy="-19" r="5"/><circle cx="11" cy="-12" r="4"/></g></g>`

export function moor() {
  const tufts = [[60,540],[170,470],[236,556],[330,500],[404,410],[452,548],[520,452],[596,556],[640,430],[700,520],[780,470],[850,556],[930,500],[1000,540],[540,330],[470,350],[610,372],[100,380],[950,390],[355,585],[660,600],[500,610]]
  return `<svg class="scenery" viewBox="0 0 1040 620" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <path fill="#f4cfc6" d="M0 0h1040v620H0z"/><path fill="#f7dfb6" d="M0 120h1040v200H0z"/>
  <circle cx="560" cy="118" r="58" fill="${HONEY}"/><path d="M430 92h112M470 140h200M588 72h90" stroke="#f4cfc6" stroke-width="9" stroke-linecap="round"/>
  <path d="M0 210c120-90 220-96 330-30 80-70 190-70 270-6 110-86 260-70 440 30v416H0z" fill="#9f7fb8"/>
  <path d="M0 286c160-70 280-50 400-8 150-60 300-70 640 6v340H0z" fill="#84549a"/>
  <path d="M0 356c200-70 380-30 520 0 200-40 340-40 520-6v270H0z" fill="#b8c383"/>
  <path d="M0 452c180-50 330-22 500 6 190-34 360-26 540-10v172H0z" fill="${LICHEN}"/>
  <path d="M590 316c-40 40 40 60-20 110-60 46-150 40-130 110 6 40-20 60-60 84h110c10-60 10-78 60-108 70-40 100-60 90-100-10-34-40-50-20-96z" fill="#8fb4c4"/>
  <path d="M566 446c-40 26-84 40-92 78M600 380c4 20-6 30-20 44" stroke="#dcecf0" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g fill="#d9cfe0" stroke="${INK}" stroke-width="2">${Array.from({ length: 22 }, (_, i) => `<rect x="${650 + i * 19}" y="${352 - Math.sin(i / 7) * 8}" width="18" height="${11 + (i % 3) * 2}" rx="4"/>`).join('')}</g>
  <path d="M300 118q12-14 22 0 10-14 22 0M356 92q9-10 17 0 8-10 17 0" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>
  ${tufts.map(([x, y], i) => tuft(x, y, 0.75 + (i % 4) * 0.13)).join('')}</svg>`
}

// The cutaway. Leader lines are drawn here so the buttons can sit on their ends.
export const PARTS = [
  { id: 'roof', name: 'Roof', y: 61 },
  { id: 'super', name: 'Super', y: 166 },
  { id: 'excluder', name: 'Excluder', y: 270 },
  { id: 'brood', name: 'Brood box', y: 374 },
  { id: 'floor', name: 'Mite floor', y: 478 },
  { id: 'door', name: 'Entrance', y: 582 },
]
export function cutaway({ paint }, frames = [], state = {}) {
  const fill = { brood: '#c98a3d', honey: HONEY, pollen: '#e8743b', empty: '#fbf3da' }
  const slab = (top, h, list) => list.map((f, i) => `<rect x="${54 + i * 25}" y="${top}" width="17" height="${h}" fill="${fill[f] || fill.empty}" stroke="${INK}" stroke-width="2"/><rect x="${51 + i * 25}" y="${top - 6}" width="23" height="7" fill="#c79a5b" stroke="${INK}" stroke-width="2"/>`).join('')
  const honey = Array.from({ length: 10 }, (_, i) => (i > 1 && i < 8 - (state.low ? 3 : 0) ? 'honey' : 'empty'))
  const mites = Math.min(24, state.mites || 0)
  return `<svg viewBox="0 0 600 660" aria-hidden="true">
  <g stroke="${INK}" stroke-width="3" stroke-dasharray="1 8" stroke-linecap="round" fill="none">${PARTS.map((p) => `<path d="M${p.id === 'door' ? 338 : 330} ${p.y}H480"/>`).join('')}</g>
  <path d="M28 84l22-46h252l22 46z" fill="#d7dce0" ${s()}/><path d="M66 52h120" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
  <g transform="translate(0 6)"><path d="M40 110h272v100H40z" fill="${paint}" ${s()}/><path d="M50 120h252v82H50z" fill="${INK}"/>${slab(130, 68, honey)}</g>
  <g transform="translate(0 30)"><path d="M36 232h280v16H36z" fill="#d7dce0" ${s()}/><path d="M48 240h258" stroke="${INK}" stroke-width="5" stroke-dasharray="4 8"/></g>
  <g transform="translate(0 41)"><path d="M40 268h272v130H40z" fill="${paint}" ${s()}/><path d="M50 278h252v112H50z" fill="${INK}"/>${slab(290, 94, frames.length ? frames : Array(10).fill('empty'))}</g>
  <g transform="translate(0 49)"><path d="M36 416h280v26H36z" fill="#fff8e4" ${s()}/>${Array.from({ length: mites }, (_, i) => `<ellipse cx="${50 + ((i * 67) % 256)}" cy="${424 + ((i * 5) % 12)}" rx="3.4" ry="2.4" fill="#a02c1c"/>`).join('')}</g>
  <g transform="translate(0 80)"><path d="M24 462h304v64H24z" fill="#c79a5b" ${s()}/><path d="M96 492h160v22H96z" fill="${INK}"/><path d="M10 526h330l12 18H0z" fill="#e0b777" ${s()}/>
  <path d="M60 544v32M292 544v32" ${s('stroke-width="9"')}/>
  ${bee(196, 503, 0.9, 180)}${bee(120, 534, 0.8, 8)}${state.low ? '' : bee(262, 536, 0.8, 190, 'pollen')}</g></svg>`
}

// Comb: a patch of cells, each with something in it.
const cellArt = {
  empty: ['#e9cf8c', ''], egg: ['#d9b766', '<path d="M-2 5q1-8 4-9" stroke="#fff" stroke-width="3.4" fill="none" stroke-linecap="round"/>'],
  larva: ['#d9b766', '<path d="M5-5a7 7 0 1 0 1 9" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>'],
  capped: ['#c4853c', '<circle r="8.5" fill="#d59a52"/>'], drone: ['#c4853c', '<circle r="12" fill="#dfaa66" stroke="#2a1a3e" stroke-width="1.6"/>'],
  honey: ['#f2b632', '<path d="M-6-5q5-4 9-2" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>'], pollen: ['#e8743b', '<circle r="7" fill="#ffb052"/>'],
  chalk: ['#b89a63', '<ellipse rx="8" ry="6" fill="#f7f4ee" stroke="#8c8799" stroke-width="2.5"/>'],
  sunken: ['#6d4427', '<circle r="8" fill="#4e2c18"/><path d="M-3 1l4 3 2-5z" fill="#1c0e08"/>'],
}
export function comb(pick, { cols = 9, rows = 5, over = '', label = '' } = {}) {
  const r = 17, w = r * Math.sqrt(3), W = 270, H = 154
  let cells = ''
  for (let y = 0; y < rows + 1; y++) for (let x = 0; x < cols + 1; x++) {
    const [fill, inner] = cellArt[pick(x, y)] || cellArt.empty
    cells += `<g transform="translate(${(x * w + (y % 2 ? w / 2 : 0)).toFixed(1)} ${(y * r * 1.5 + 6).toFixed(1)})"><path d="M0-17l14.7 8.5v17L0 17l-14.7-8.5v-17z" fill="${fill}" stroke="#7a4d1c" stroke-width="2.5"/>${inner}</g>`
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}><path fill="#7a4d1c" d="M0 0h${W}v${H}H0z"/>${cells}${over}</svg>`
}
const board = (inner) => `<svg viewBox="0 0 270 154" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#b9d0d8" d="M0 0h270v154H0z"/><path d="M0 0h270v74H0z" fill="#8a9fc9"/><path d="M60 58h150v22H60z" fill="${INK}"/><path d="M0 80h270l0 74H0z" fill="#e0b777"/><path d="M0 80h270M0 106h270M0 131h270" stroke="${INK}" stroke-width="3"/>${inner}</svg>`
const mid = (x, y) => Math.hypot(x - 4.5, (y - 3) * 1.2)

export const signArt = {
  eggs: () => comb((x, y) => (mid(x, y) < 3.6 ? 'egg' : 'pollen')),
  larvae: () => comb((x, y) => (mid(x, y) < 2 ? 'larva' : mid(x, y) < 3.4 ? 'egg' : 'pollen')),
  capped: () => comb((x, y) => (mid(x, y) < 3.8 ? 'capped' : 'pollen')),
  drones: () => comb((x, y) => (y > 3 ? 'drone' : 'capped')),
  stores: () => comb((x, y) => (y < 4 ? 'honey' : 'pollen')),
  queen: () => comb((x, y) => (mid(x, y) < 3 ? 'capped' : 'egg'), { over: bee(156, 78, 1.9, 14, 'queen') + bee(80, 40, 1.05, 60) + bee(210, 120, 1.05, 220) }),
  cups: () => comb(() => 'capped', { over: [70, 165].map((x, i) => `<path d="M${x} ${66 + i * 12}c-16 4-20 36-9 56 5 9 15 9 20 0 11-20 8-52-11-56z" fill="#e4b36e" stroke="${INK}" stroke-width="3"/><path d="M${x - 9} ${88 + i * 12}h16M${x - 9} ${102 + i * 12}h17" stroke="#7a4d1c" stroke-width="2" stroke-dasharray="3 3"/>`).join('') }),
  chalkbrood: () => comb((x, y) => ((x * 3 + y * 5) % 4 === 0 ? 'chalk' : 'capped')),
  foulbrood: () => comb((x, y) => ((x * 5 + y * 3) % 7 < 2 ? 'sunken' : (x + y) % 5 === 0 ? 'empty' : 'capped')),
  varroa: () => comb((x, y) => (mid(x, y) < 3 ? 'capped' : 'empty'), { over: bee(168, 78, 2.7, 0) + `<g fill="#a02c1c" stroke="${INK}" stroke-width="2"><ellipse cx="176" cy="70" rx="8" ry="6"/><ellipse cx="136" cy="88" rx="8" ry="6"/></g>` }),
  moth: () => comb(() => 'empty', { over: '<g stroke="#fff" stroke-width="3" opacity=".9" fill="none"><path d="M0 40q90 20 130 60t140 20M0 90q80-30 150-20t120-40M40 154q20-80 90-90t90-64M10 0q40 80 120 90t120 64"/></g><path d="M176 96q18-16 34 0t30-2" stroke="#f7ead0" stroke-width="12" fill="none" stroke-linecap="round"/>' }),
  pollen: () => board(bee(110, 94, 1.5, 0, 'pollen') + bee(196, 116, 1.4, 190, 'pollen') + bee(70, 30, 1.2, 30, 'pollen')),
  fanning: () => board([70, 130, 190].map((x) => bee(x, 100, 1.4, -90) + `<path d="M${x - 26} 130q-8 8 0 16M${x + 18} 130q8 8 0 16" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>`).join('')),
  wasps: () => board(bee(90, 96, 1.6, 10, 'wasp') + bee(200, 34, 1.4, 160, 'wasp') + bee(172, 118, 1.2, 200)),
  dead: () => board([[60, 100, 40], [110, 126, 190], [160, 104, 100], [214, 128, 10], [140, 142, 300]].map(([x, y, t]) => bee(x, y, 1.15, t, 'dead')).join('')),
  damp: () => board([40, 84, 130, 176, 222].map((x, i) => `<path d="M${x} ${96 + (i % 3) * 14}q-9 13 0 18 9-5 0-18z" fill="#dcecf0" stroke="${INK}" stroke-width="2.4"/>`).join('') + '<g fill="#5c7a3f" opacity=".8"><circle cx="20" cy="70" r="12"/><circle cx="246" cy="66" r="16"/><circle cx="226" cy="76" r="9"/></g>'),
}

export function weatherScene(kind, paint) {
  const sky = { sun: ['#f7dfb6', '<circle cx="450" cy="66" r="34" fill="#f2b632"/>'], cloud: ['#cfc9de', ''], breeze: ['#c9dbe2', '<path d="M60 60h150q22 0 22-18t-18-16M90 88h230q24 0 22 20t-20 14M360 50h96" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>'], rain: ['#a9b2c9', Array.from({ length: 22 }, (_, i) => `<path d="M${20 + i * 27} ${20 + ((i * 37) % 90)}l-8 20" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`).join('')] }[kind] || ['#ded3ea', '']
  const cloud = (x, y) => `<path d="M${x} ${y}q-26 0-24-20 4-16 22-14 8-22 32-18 20 2 22 20 22-2 22 16t-22 16z" fill="#fff" stroke="${INK}" stroke-width="3"/>`
  return `<svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${sky[0]}" d="M0 0h600v260H0z"/>${sky[1]}${kind === 'cloud' || kind === 'rain' ? cloud(120, 70) + cloud(400, 56) : ''}
  <path d="M0 176c120-60 220-40 320-10 100-40 180-30 280 0v94H0z" fill="#84549a"/><path d="M0 214c160-30 380-20 600 0v46H0z" fill="${LICHEN}"/>
  <g transform="translate(236 96) scale(1.25)">${hive({ paint, boxes: 3 })}</g>${tuft(110, 246, 1.2)}${tuft(470, 250, 1.3)}${tuft(540, 230, 0.9)}
  <g transform="translate(424 178)"><path d="M0 60V22h34v38z" fill="#d7dce0" ${s()}/><path d="M2 22L20-2l14 24z" fill="#d7dce0" ${s()}/><path d="M34 28h16v26H34z" fill="#a2543a" ${s()}/><path d="M20-6q-12-14 0-24t0-26" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/></g></svg>`.replace('<svg viewBox="0 0 120 122" aria-hidden="true">', '<svg width="120" height="122" viewBox="0 0 120 122">')
}

export function doorScene(signs = []) {
  const has = (x) => signs.includes(x)
  let out = bee(250, 150, 1.8, 180) + bee(360, 176, 1.8, 10)
  if (has('pollen')) out += bee(120, 176, 2, 0, 'pollen') + bee(470, 160, 2, 186, 'pollen') + bee(80, 60, 1.6, 24, 'pollen')
  if (has('fanning')) out += [180, 420, 520].map((x) => bee(x, 212, 1.9, -90)).join('')
  if (has('wasps')) out += bee(500, 60, 2.1, 160, 'wasp') + bee(300, 220, 2, 20, 'wasp')
  if (has('dead')) out += [[70, 236, 40], [240, 240, 100], [380, 240, 190], [560, 236, 10]].map(([x, y, t]) => bee(x, y, 1.6, t, 'dead')).join('')
  if (has('damp')) out += '<g fill="#5c7a3f" opacity=".85"><circle cx="30" cy="110" r="22"/><circle cx="574" cy="104" r="28"/><circle cx="544" cy="122" r="14"/></g>'
  return `<svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#8a9fc9" d="M0 0h600v124H0z"/><path d="M0 40h600M0 82h600" stroke="${INK}" stroke-width="2" opacity=".4"/><path d="M130 100h340v32H130z" fill="${INK}"/><path fill="#e0b777" d="M0 132h600v128H0z"/><path d="M0 132h600M0 172h600M0 216h600" stroke="${INK}" stroke-width="3"/>${out}</svg>`
}

export function queenScene(queen, signs = []) {
  const has = (x) => signs.includes(x)
  const pick = (x, y) => {
    const d = Math.hypot(x - 10, (y - 4) * 1.4)
    if (has('foulbrood') && (x * 5 + y * 3) % 9 === 0) return 'sunken'
    if (has('chalkbrood') && (x * 3 + y * 5) % 8 === 0) return 'chalk'
    if (d < 3 && queen && queen !== 'none') return 'egg'
    return d < 7 ? 'capped' : d < 8.4 ? 'pollen' : 'honey'
  }
  const over = (queen === 'seen' ? bee(330, 120, 2.6, 10, 'queen') : '') + bee(150, 70, 1.5, 40) + bee(460, 190, 1.5, 200) + (has('cups') ? `<path d="M210 150c-20 5-24 44-11 68 6 11 18 11 24 0 13-24 10-63-13-68z" fill="#e4b36e" stroke="${INK}" stroke-width="3"/>` : '')
  return comb(pick, { cols: 21, rows: 11, over }).replace('viewBox="0 0 270 154"', 'viewBox="0 0 600 260"').replace('h270v154H0', 'h600v260H0')
}

export function miteScene(n) {
  const shown = Math.min(120, n || 0)
  return `<svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#c79a5b" d="M0 0h600v260H0z"/><path d="M30 24h540v212H30z" fill="#fff8e4" stroke="${INK}" stroke-width="4"/><path d="M165 24v212M300 24v212M435 24v212M30 95h540M30 166h540" stroke="#a58fb8" stroke-width="2" stroke-dasharray="6 6"/>
  ${Array.from({ length: 40 }, (_, i) => `<path d="M${46 + ((i * 97) % 510)} ${40 + ((i * 53) % 184)}l5 3" stroke="#c79a5b" stroke-width="3"/>`).join('')}
  ${Array.from({ length: shown }, (_, i) => `<g transform="translate(${50 + ((i * 131) % 500)} ${42 + ((i * 71) % 176)})"><ellipse rx="8" ry="6" fill="#a02c1c" stroke="${INK}" stroke-width="2"/><path d="M-4-1q4-3 7-1" stroke="#fff" stroke-width="1.6" fill="none"/></g>`).join('')}</svg>`
}

export function frameArt(kind) {
  const fill = { brood: '#c98a3d', honey: HONEY, pollen: '#e8743b', empty: '#fbf3da' }[kind]
  const dots = { brood: '#e2b071', honey: '#ffe08a', pollen: '#ffb98a', empty: '#eadcb0' }[kind]
  return `<svg viewBox="0 0 80 74" aria-hidden="true"><path d="M2 6h76v9H2z" fill="#c79a5b" stroke="${INK}" stroke-width="2.5"/><path d="M9 15h62v54H9z" fill="${fill}" stroke="${INK}" stroke-width="3"/><g fill="${dots}">${Array.from({ length: 20 }, (_, i) => `<circle cx="${18 + (i % 5) * 11 + (Math.floor(i / 5) % 2) * 3}" cy="${24 + Math.floor(i / 5) * 12}" r="4.2"/>`).join('')}</g></svg>`
}

export function jar(full = 1, tint = HONEY) {
  const h = Math.round(46 * full)
  return `<svg viewBox="0 0 44 62" aria-hidden="true"><path d="M6 14h32v40q0 5-5 5H11q-5 0-5-5z" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M8 ${57 - h}h28v${h - 3}q0 3-3 3H11q-3 0-3-3z" fill="${tint}"/><path d="M13 22v24" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/><path d="M5 4h34v9H5z" fill="${HEATHER}" stroke="${INK}" stroke-width="3"/></svg>`
}

export function marn() {
  return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="60" r="57" fill="#cfdcf0" stroke="${INK}" stroke-width="4"/><path d="M20 112q4-34 40-34t40 34q-40 14-80 0z" fill="#fbf9fd" stroke="${INK}" stroke-width="3"/><circle cx="60" cy="58" r="23" fill="#b87a55" stroke="${INK}" stroke-width="3"/><path d="M37 60q-6 30 23 31 29-1 23-31-6 12-23 12t-23-12z" fill="#efe9f3" stroke="${INK}" stroke-width="3"/><circle cx="52" cy="56" r="2.6" fill="${INK}"/><circle cx="69" cy="56" r="2.6" fill="${INK}"/><path d="M53 74q7 5 14 0" stroke="${INK}" stroke-width="3" fill="none"/><path d="M12 42q48 14 96 0-10-6-22-8-2-20-26-20T34 34q-12 2-22 8z" fill="${HONEY}" stroke="${INK}" stroke-width="3"/><path d="M34 34q26 8 52 0" stroke="${INK}" stroke-width="5" fill="none"/></svg>`
}
