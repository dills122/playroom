'use strict'
// Draw in the same two design spaces as the original four. Only the engine
// positions controls. A drawing can join the resolved centers, even after a move.
const blue = 'var(--blue)',
  pale = 'var(--tint)',
  black = 'currentColor',
  face = 'var(--face)'
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const range = (lo, hi) => lo + ((hi - lo) * value) / 100
const round = (x, y, r, fill = 'white', stroke = black, thick = 3) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${thick}"/>`
const oval = (x, y, w, h, fill = 'white', stroke = black) =>
  `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${fill}" stroke="${stroke}"/>`
const rect = (x, y, w, h, r = 8, fill = 'white', stroke = black) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`
const place = (x, y, body, rot = 0, scale = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">${body}</g>`
const path = (d, fill = 'none', stroke = black, thickness = 3) =>
  line(d, `fill="${fill}" stroke="${stroke}" stroke-width="${thickness}"`)
const glyph = (x, y, k, s = 32, color = black) =>
  `<g color="${color}" stroke="currentColor" stroke-width="1.75" fill="none" transform="translate(${
    x - s / 2
  } ${y - s / 2}) scale(${s / 24})">${marks[k]}</g>`
const word = (x, y, t, size = 22, color = black) => txt(x, y, t, size, `style="fill:${color}"`)
const heading = (x, y, t, size = 46, angle = -5) =>
  place(
    x,
    y,
    word(0, 0, t, size) +
      path(
        `M${-size * t.length * 0.21} 12q${size * t.length * 0.21}-6 ${
          size * t.length * 0.42
        } 2l-24 5`,
        'none',
        blue,
        4
      ),
    angle
  )
const cloud = (x, y, k = 1) =>
  place(x, y, path('M-61 14Q-85-17-51-18C-56-57 15-72 21-24Q42-33 49-9Q82-7 69 14Z', 'white'), 0, k)
const shine = (x, y) => place(x, y, path('M-23-15l-15-12M-7-24l-7-18M8-24l8-19', 'none', blue, 4))
const poly = (a, fill, stroke) =>
  path('M' + a.map(([x, y]) => x + ' ' + y).join('L') + 'Z', fill, stroke)
const polar = (x, y, r, angle) => [x + r * Math.cos(angle), y + r * Math.sin(angle)]
const percent = (x, y) => [(x / W) * 100, (y / H) * 100]
const free = (pts) => ({
  kind: 'free',
  links: pts.map(([x, y, tilt = 0]) => ({ free: percent(x, y), tilt })),
})
const symbols = [
  'Games',
  'sun',
  'Music',
  'heart',
  'bolt',
  'sprout',
  'Photos',
  'star',
  'Draw',
  'Club',
  'Mail',
  'Comics',
]
const labels = [
  'Play',
  'Discover',
  'Music',
  'Favorites',
  'Rush',
  'Grow',
  'Photos',
  'Stars',
  'Draw',
  'Club',
  'Mail',
  'Read',
]
function tile(i, label, w, h, graphic) {
  return `<button type="button" aria-pressed="false" aria-label="${label}" class="pr-anchor cut" data-key="item${i}" style="width:${
    w / 100
  }em;height:${h / 100}em">${svg(graphic, `0 0 ${w} ${h}`)}</button>`
}
const token = (i, size = 74, mark = symbols[i], label = labels[i]) =>
  tile(
    i,
    label,
    size,
    size,
    round(size / 2, size / 2, size / 2 - 2, face) + glyph(size / 2, size / 2, mark, size * 0.55)
  )
const chosen = (i) => (i === selected ? blue : black)
const wash = (i) => (i === selected ? pale : 'white')
const drawKit = {
  hex: (x, y, r) => seq(6, (i) => polar(x, y, r, Math.PI * (i / 3 - 0.5))),
  burst: (x, y, r, ratio, count) =>
    seq(count * 2, (i) => polar(x, y, i % 2 ? r * ratio : r, Math.PI * (i / count - 0.5))),
}
