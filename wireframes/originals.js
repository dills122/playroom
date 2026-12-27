// Wireframes use Playroom.direction. All the buttons are real composition anchors.
// SVG draws the lines behind the controls, using the engine's measured locations.
'use strict'
const $ = (s) => document.querySelector(s)
const sheet = $('#sheet'),
  board = $('#board'),
  page = $('#page'),
  ink = $('#ink'),
  overlay = $('#overlay')
const dial = $('#dial'),
  guides = $('#guides'),
  expand = $('#expand')
const marks = {
  orbit:
    '<ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="7"/>',
  trail:
    '<circle cx="4" cy="19" r="2"/><circle cx="20" cy="5" r="2"/><path d="M6 19h10a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h10"/>',
  fan: '<path d="M4 20V4h5v16zm5-10 5-6 4 3-9 12m6-6 6-1 1 6-13 2"/><circle cx="6.5" cy="17" r=".5"/>',
  tree: '<path d="M12 16v-5M4 8v3h16V8M12 7v4"/><rect x="1.5" y="3" width="5" height="5" rx="1"/><rect x="17.5" y="3" width="5" height="5" rx="1"/><rect x="9.5" y="2" width="5" height="5" rx="1"/><rect x="8" y="16" width="8" height="6" rx="1"/>',
  guides:
    '<path d="M4 2v20M20 2v20M2 5h20M2 19h20" stroke-dasharray="2 3"/><rect x="7" y="8" width="10" height="8" rx="1"/>',
  expand: '<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/>',
  shrink: '<path d="M10 4v6H4m16 0h-6V4M4 14h6v6m4 0v-6h6"/>',
  prev: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  reset: '<path d="M4 5v6h6M4 11a8 8 0 1 1 2 6"/>',
  Games:
    '<path d="M7 6h10q3 0 4 5l1 6q0 4-4 2l-3-3H9l-3 3q-4 2-4-2l1-6q1-5 4-5ZM6 11h4M8 9v4M16 12h.2m2-2h.2M12 6V3h3"/>',
  Movies:
    '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M10 9v6l5-3Z" fill="currentColor"/>',
  Music:
    '<path d="M9 17V6l11-3v12M9 10l11-3"/><ellipse cx="6" cy="17.5" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
  Photos:
    '<path d="M6 7H3q-1 0-1 2v9q0 2 2 2h16q2 0 2-2V9q0-2-2-2h-3l-2-3H9L7 7Z"/><circle cx="12" cy="13" r="4"/><path d="M18 10h.3"/>',
  Mail: '<rect x="2" y="5" width="20" height="15" rx="2"/><path d="m3 6 9 8 9-8M3 19l6-7m12 7-6-7"/>',
  Draw: '<path d="m3 21 1-6L17 2q1-1 3 1t2 3L9 19Zm11-16 5 5M4 15l5 4m-2-3L17 7"/>',
  Club: '<path d="M5 10A7 7 0 0 1 19 10v5q0 5-7 5t-7-5Zm7-7V1M1 11h4m14 0h4M9 15q3 3 6 0"/><circle cx="9" cy="11" r=".7"/><circle cx="15" cy="11" r=".7"/>',
  Comics:
    '<path d="M3 5q3-3 12-2 7 1 7 8t-12 7l-6 4 1-6Q-1 12 3 5Z"/><path d="M7 11h.2m4.5 0h.2m4.5 0h.2"/>',
  play: '<path d="M6 3v18l14-9Z" fill="currentColor"/>',
  sound: '<path d="M3 10h4l5-4v12l-5-4H3Zm13-1q3 3 0 6m3-9q6 6 0 12"/>',
  mountain: '<path d="M1 20 10 4l5 9 3-5 5 12Zm6-11 3 2 2-3M5 20v-1"/>',
  tent: '<path d="M3 20 14 3m7 17L10 3M1 20h22m-15 0 4-7 4 7"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  flag: '<path d="M5 22V3q4-3 8 0t8 0v10q-4 3-8 0t-8 0M2 22h6"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',
  sprout: '<path d="M12 21v-6Q3 16 3 6q9 0 9 9 0-11 9-12 0 9-9 10m-6 8h12"/>',
  heart: '<path d="M12 21C10 18 2 14 2 8c0-7 8-7 10-1 3-6 10-6 10 1 0 5-7 10-10 13Z"/>',
  bolt: '<path d="M14 1 3 14h8l-1 9 11-14h-9Z"/>',
}
const icon = (k) => `<svg viewBox="0 0 24 24" class="ic" aria-hidden="true">${marks[k]}</svg>`
const n2 = (n) => String(n).padStart(2, '0')
const star = (x, y, r = 13) =>
  `<path transform="translate(${x} ${y}) scale(${
    r / 15
  })" fill="white" stroke="var(--blue)" d="M0-18Q1-1 14 0Q1 1 0 18Q-1 1-14 0Q-1-1 0-18Z"/>`
const ring = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="white"/>`
const svg = (content, view = '0 0 100 100') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" aria-hidden="true">${content}</svg>`
const center = (html) => `<div class="pr-center">${html}</div>`
const button = (key, label, html, cls = '') =>
  `<button class="pr-anchor ${cls}" data-key="${key}" aria-label="${label}" aria-pressed="false">${html}</button>`
const line = (d, extra = '') => `<path d="${d}" ${extra}/>`
const txt = (x, y, t, size = 18, attrs = '') =>
  `<text x="${x}" y="${y}" text-anchor="middle" stroke="none" font-family="Fredoka,sans-serif" font-weight="700" fill="currentColor" font-size="${size}" ${attrs}>${t}</text>`
const worlds = ['Games', 'Movies', 'Music', 'Photos', 'Mail', 'Draw', 'Club', 'Comics']
const globe = svg(
  `<g stroke="currentColor" fill="none" stroke-width="3">
  <circle cx="154" cy="156" r="146" fill="var(--ink)"/>
  <circle cx="150" cy="150" r="146" fill="white"/>
  <g stroke-width="1.8" transform="rotate(13 150 150)">
  ${[44, 95, 131].map((r) => `<ellipse cx="150" cy="150" rx="${r}" ry="146"/>`).join('')}
  ${[-1, 1]
    .map(
      (s) =>
        `<g transform="translate(150 150) scale(1 ${s})"><path d="M-146 0Q0 30 146 0M-134 58Q0 107 134 58M-99 107Q0 152 99 107"/></g>`
    )
    .join('')}
  </g></g>`,
  '0 0 306 306'
)
function planet() {
  const layout = {
    kind: 'orbit',
    cx: 50,
    cy: 50,
    ax: 50,
    ay: 50,
    rx: phone ? 36.5 : 37.5,
    ry: phone ? 39 : 38.5,
    start: -90,
    turn: phone ? (value - 50) * 0.18 : (value - 50) * 0.39,
    artSize: phone ? 49 : 32,
    boundary: 'oval',
    protect: 97,
    links: worlds.map((_, i) => ({ tilt: [-4, 7, -6, 5, -4, 6, -8, 5][i] })),
  }
  const html =
    center(`<div class="planet">${globe}<div class="name"></div></div>`) +
    worlds
      .map((name, i) =>
        button('planet' + i, name, `${icon(name)}<span>${name}</span>`, 'moon moon' + i)
      )
      .join('')
  const draw = () => `<g transform="translate(${W / 2} ${H / 2}) rotate(${layout.turn})">
      <ellipse rx="${(W * layout.rx) / 100}" ry="${(H * layout.ry) / 100}" stroke-width="3"/>
      <ellipse rx="${(W * layout.rx) / 100 - 13}" ry="${
    (H * layout.ry) / 100 - 12
  }" stroke-width="1.7" stroke-dasharray="7 8"/>
      <ellipse rx="${W * 0.48}" ry="${H * 0.115}" transform="rotate(${
    phone ? 107 : -9
  })" stroke="var(--blue)" stroke-width="2.3"/>
      ${ring(0, (H * layout.ry) / 100 - 12, 5)}
    </g>
    ${
      phone
        ? star(39, 266) + star(472, 511, 16) + ring(445, 212) + ring(58, 550)
        : star(85, 150, 20) +
          star(851, 453, 17) +
          star(883, 435, 9) +
          star(392, 478, 11) +
          star(630, 98, 10) +
          ring(115, 140) +
          ring(114, 493, 6) +
          ring(893, 96, 5) +
          ring(675, 447, 4)
    }
    ${ring(W * 0.27, H * 0.48, 3) + ring(W * 0.695, H * 0.59, 5)}`
  const select = (i) => {
    $('.name').innerHTML =
      i < 0 ? '<strong>Planet<br>Play</strong>' : icon(worlds[i]) + `<strong>${worlds[i]}</strong>`
  }
  return { layout, html, draw, select }
}

// A single editable cubic path. Playroom measures the length and spaces the stops.
const stops = ['sun', 'sprout', 'mountain', 'tent', 'heart', 'star', 'bolt', 'flag', 'Club']
const stopNames = [
  'Sunrise',
  'The Grove',
  'High Peak',
  'Camp',
  'Heart Lake',
  'Starry Hill',
  'Thunder',
  'Lookout',
  'Base Camp',
]
function trail() {
  const bend = (value - 50) * (phone ? 0.115 : 0.195)
  const coords = phone
    ? [
        [17, 22],
        [34, 22 - bend],
        [55, 22 - bend],
        [80, 22],
        [97, 22],
        [96, 49],
        [79, 49],
        [58, 49 + bend],
        [37, 49 + bend],
        [20, 49],
        [3, 49],
        [3, 76],
        [21, 76],
        [41, 76 - bend],
        [59, 76 - bend],
        [83, 76],
      ]
    : [
        [42, 16],
        [52, 16 - bend],
        [71, 16 + bend],
        [83, 16],
        [101, 15],
        [97, 51],
        [81, 50],
        [61, 50 - bend],
        [41, 50 + bend],
        [19, 50],
        [2, 50],
        [-2, 84],
        [17, 84],
        [29, 84 + bend],
        [48, 84 - bend],
        [58, 84],
      ]
  const layout = { kind: 'drawn', nodes: coords, pen: true, links: stops.map(() => ({})) }
  const html = stops
    .map((m, i) => button('stop' + i, stopNames[i], `<span>${n2(i + 1)}</span>${icon(m)}`, 'stop'))
    .join('')
  const draw = () => {
    const d = coords
      .map(
        ([x, y], i) =>
          (i === 0 ? 'M' : i % 3 === 1 ? 'C' : ' ') + (x * W) / 100 + ' ' + (y * H) / 100
      )
      .join(' ')
    const title = phone ? 'translate(260 54) scale(.78)' : 'translate(178 120) rotate(-7)'
    const detail = phone ? 'translate(260 715) scale(.8)' : 'translate(825 465) rotate(-4)'
    const path = (s, n, e = '') => line(d, `stroke="${s}" stroke-width="${n}" ${e}`)
    return `${path('currentColor', 46)}${path('white', 41)}${path(
      'var(--blue)',
      3.5,
      'stroke-dasharray="14 14"'
    )}
      <g transform="${title}"><path d="M-145 38q120-13 253-3l-32 9" stroke="var(--blue)" stroke-width="4"/>
      ${txt(
        0,
        17,
        'Wiggle Way',
        54,
        'letter-spacing="-2"'
      )}<path d="M-113-39l-14-22m-2 34-24-8M135 17l19 7m-16-18 19-7"/></g>
      <g transform="${detail}"><path d="M-130-36l14 3 15-7 15 7 14-7 14 6 15-7 14 6 15-7 14 5 15-5 15 6 13-6 16 6 15-6 14 6 14-7 14 6 14-5v85H-130Z" fill="white"/>
      ${txt(
        -84,
        16,
        n2((selected < 0 ? 0 : selected) + 1),
        31,
        'style="fill:var(--blue)"'
      )}<path d="M-51-22v52" stroke-dasharray="4 6"/>${txt(
      38,
      15,
      stopNames[Math.max(0, selected)],
      25
    )}</g>
      ${
        phone
          ? star(36, 51) + star(479, 703) + star(245, 500)
          : star(326, 195) +
            star(677, 401, 21) +
            star(55, 215, 10) +
            star(964, 368) +
            star(575, 190) +
            ring(350, 371) +
            ring(65, 535) +
            ring(667, 376)
      }
    `
  }
  return { layout, html, draw }
}

// The antenna and bezel belong to the TV drawing. Two controls are socketed
// into it. The rest of the page is an independent arc of TV channels.
const shows = ['Space', 'Cartoons', 'Science', 'Sports', 'Comics']
const tv = svg(
  `<g stroke="currentColor" stroke-width="4" fill="white" stroke-linejoin="round" stroke-linecap="round">
  <path d="M156 115 65 19m90 95 89-70"/>${ring(65, 19, 8) + ring(244, 44, 8)}
  <path d="M115 117a42 31 0 1 1 84 0Z" fill="var(--tint)"/>
  <path d="m50 418-20 48h34l35-47m261 0 27 47h34l-12-47"/>
  <rect x="14" y="112" rx="45" width="453" height="326" fill="var(--ink)"/>
  <rect x="5" y="101" rx="45" width="453" height="326"/>
  <path d="M38 155q3-17 25-18 134-17 290-2 18 2 19 21 8 85-1 157-1 20-22 21-145 14-286 2-24-3-25-25-10-70 0-156Z" fill="var(--pale)"/>
  <path d="m48 145 317 185m-316 0 311-185" stroke="#a0aec0" stroke-width="2"/>
  ${ring(412, 171, 23) + ring(412, 234, 23)}<path d="m403 180 18-18m-9 85v-26"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M395 ${280 + i * 10}h34"/>`).join('')}
  <rect x="34" y="361" width="192" height="43" rx="12" fill="var(--tint)"/>
  ${txt(130, 391, 'Toon Tube', 27)}
  </g>`,
  '0 0 475 480'
)
function fan() {
  const reach = phone ? 150 + value * 0.14 : 76 + value * 0.12
  const arc = phone
    ? { cx: 50, cy: 54, rx: 36, ry: 29 + value * 0.085, start: 90 + reach / 2, span: -reach }
    : { cx: 40, cy: 50, rx: 32 + value * 0.16, ry: 57, start: -reach / 2, span: reach }
  const layout = {
    ...arc,
    kind: 'arc',
    ax: phone ? 50 : 30,
    ay: phone ? 28 : 48,
    artSize: phone ? 68 : 48,
    protect: 89,
    links: [
      ...shows.map((n, i) => ({ tilt: phone ? (i - 2) * -5 : (i - 2) * 4.9 })),
      { socket: [62, 79.5] },
      { socket: [81, 79.5] },
    ],
  }
  const html =
    center(`<div class="tv">${tv}<div class="screen"></div></div>`) +
    shows
      .map((name, i) =>
        button('channel' + i, name, `<b>${n2(i + 1)}</b><span>${name}</span>`, 'station')
      )
      .join('') +
    button('back', 'Previous channel', icon('prev'), 'knob') +
    button('forward', 'Next channel', icon('next'), 'knob')
  const draw = (pts) => `${pts
    .slice(0, 5)
    .map(([x, y], i) =>
      line(
        `M${phone ? 260 : 328} ${phone ? 262 : 290}L${x} ${y}`,
        `stroke="${i === selected ? 'var(--blue)' : 'currentColor'}" stroke-width="${
          i === selected ? 6 : 2.5
        }"`
      )
    )
    .join('')}
    ${
      phone
        ? star(45, 115) + star(470, 186, 20)
        : star(518, 92, 22) +
          star(549, 63) +
          star(87, 99) +
          star(902, 487, 20) +
          star(932, 460) +
          ring(916, 102) +
          ring(45, 392)
    }`
  const select = (i) =>
    ($('.screen').innerHTML = `<span>CH ${n2(i + 1)}</span><strong>${shows[i]}</strong>`)
  return { layout, html, draw, select }
}

// A branching sitemap. Each cluster has its own Playroom panel.
const topics = ['Explore', 'Make', 'Share']
const leaves = ['Sky', 'Earth', 'Sea', 'Sketch', 'Build', 'Mix', 'Post', 'Show', 'Meet']
const badges = ['sun', 'sprout', 'star', 'Draw', 'Games', 'Music', 'Mail', 'Photos', 'Club']
function tree() {
  const extra = value / 100
  const frames = phone
    ? [
        [62, 19],
        [62, 44],
        [62, 69],
      ]
    : [
        [17, 39 + extra * 5],
        [50, 31],
        [83, 39 + extra * 5],
      ]
  const panels = frames.map(([x, y]) => ({
    kind: 'arc',
    x: x - (phone ? 32 : 16),
    y: y - (phone ? 19 : 26),
    width: phone ? 64 : 32,
    height: phone ? 38 : 52,
    rx: phone ? 30 + extra * 6 : 22 + extra * 12,
    ry: phone ? 5 + extra * 7 : 33 + extra * 8,
  }))
  const trunks = phone
    ? [
        [17, 31],
        [17, 56],
        [17, 81],
      ]
    : [
        [17, 64],
        [50, 55],
        [83, 64],
      ]
  const layout = {
    kind: 'free',
    panels,
    links: [
      ...leaves.map((_, i) => ({ panel: 1 + Math.floor(i / 3), tilt: [-9, 4, 10][i % 3] })),
      ...trunks.map(([x, y], i) => ({ pin: [x, y], tilt: [-4, 3, -4][i] })),
      { pin: [phone ? 61 : 50, phone ? 91 : 88] },
    ],
  }
  const html =
    leaves
      .map((n, i) => button('leaf' + i, n, icon(badges[i]) + `<span>${n}</span>`, 'leaf'))
      .join('') +
    topics.map((n, i) => button('fork' + i, n, `<span>${n}</span>`, 'fork')).join('') +
    button('root', 'All branches', icon('sprout') + '<span>Idea Tree</span>', 'root')
  const draw = (pts) => {
    const connect = (a, b, on, k) => {
      const [x, y] = pts[a],
        [u, v] = pts[b]
      const d = phone
        ? k === 0
          ? `M${x} ${y}H${u - 26}Q${u} ${y} ${u} ${y - 26}V${v}`
          : `M${x} ${y}Q${u} ${y} ${u} ${v}`
        : `M${x} ${y}C${x} ${v} ${u} ${y} ${u} ${v}`
      return line(d, `stroke="${on ? 'var(--blue)' : 'currentColor'}" stroke-width="${on ? 7 : 3}"`)
    }
    const idx = selected === 12 ? -1 : selected >= 9 ? selected - 9 : Math.floor(selected / 3)
    let paths = ''
    for (let i = 0; i < 3; i++) {
      paths += connect(
        phone && i < 2 ? 10 + i : 12,
        9 + i,
        phone ? idx >= 0 && idx <= i : idx === i,
        1
      )
      for (let j = 0; j < 3; j++)
        paths += connect(
          9 + i,
          i * 3 + j,
          idx === i && (selected === i * 3 + j || selected >= 9),
          0
        )
    }
    return (
      paths +
      (phone
        ? star(56, 96, 21) + star(474, 682) + star(68, 322) + star(54, 491)
        : star(70, 404) +
          star(900, 492, 19) +
          star(110, 470, 22) +
          star(826, 506) +
          star(302, 68) +
          ring(695, 92) +
          ring(182, 491) +
          ring(717, 460))
    )
  }
  return { layout, html, draw }
}
