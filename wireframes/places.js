'use strict'
// The panel gutters stay open as the frames lean. The comic itself is the menu.
function comic() {
  const gutter = range(-1, 1)
  const frames = phone
    ? [
        [148, 141, 248, 188],
        [397, 141, 192, 188],
        [260, 365, 476, 208],
        [111, 601, 183, 221],
        [359, 601, 275, 221],
      ]
    : [
        [171, 150, 270, 232],
        [532, 150, 416, 232],
        [860, 150, 203, 232],
        [310, 417, 548, 262],
        [782, 417, 360, 262],
      ]
  // Shift the shared gutter. The neighboring panel grows into the space it leaves.
  const split = (left, right, amount) => {
    frames[left][0] += amount / 2
    frames[left][2] += amount
    frames[right][0] += amount / 2
    frames[right][2] -= amount
  }
  split(0, 1, gutter * (phone ? 43 : 109))
  split(3, 4, -gutter * (phone ? 48 : 126))
  const layout = free(frames.map(([x, y]) => [x, y]))
  const names = ['ZAP!', 'WHOOSH!', 'POP!', 'CLICK!', 'BOOM!']
  const html = frames
    .map(([x, y, w, h], i) => {
      const cx = w / 2,
        cy = h / 2,
        r = Math.min(cx, cy)
      const content =
        rect(3, 3, w - 6, h - 6, 4, face) +
        (i % 2 === 0
          ? repeat(24, (j) => {
              let t = (Math.PI * j) / 12,
                c = Math.cos(t),
                s = Math.sin(t),
                l = Math.min((cx - 10) / Math.abs(c), (cy - 10) / Math.abs(s))
              return path(
                'M' +
                  polar(cx, cy, r * (j % 2 ? 0.56 : 0.8), t).join(' ') +
                  'L' +
                  polar(cx, cy, l, t).join(' '),
                'none',
                black,
                j % 2 ? 1.5 : 3
              )
            })
          : repeat(10, (k) =>
              repeat(Math.floor(w / 21), (j) =>
                round(13 + j * 21, 14 + (k * (h - 28)) / 9, k % 2 ? 2 : 3, '#b6c4dc', 'none')
              )
            )) +
        (i % 2
          ? oval(cx, cy, w * 0.42, h * 0.31, 'white')
          : poly(drawKit.burst(cx, cy, r * 0.91, 0.61, 11), 'white')) +
        place(
          cx,
          cy,
          word(0, 13, names[i], Math.min(w / 5.8, phone ? 34 : 50), blue),
          i % 2 ? 6 : -10
        ) +
        rect(1, 1, 48, 33, 1, 'white') +
        word(25, 24, n2(i + 1), 21)
      return tile(i, names[i], w, h, content)
    })
    .join('')

  return { layout, html, draw: () => '', resizePanels: true }
}

function city() {
  const n = phone ? 5 : 7,
    pitch = (W - 32) / n,
    w = pitch - 22
  const base = H - 70
  const blocks = seq(n, (i) => [
    16 + pitch * (i + 0.5),
    base - 100 - [0.22, 0.68, 0.41, 0.93, 0.38, 0.66, 0.2][i] * range(180, phone ? 489 : 331),
  ])
  const layout = free(blocks)
  const html = repeat(n, (i) =>
    tile(
      i,
      labels[i],
      w + 4,
      phone ? 72 : 76,
      rect(2, 1, w, 69, 10, face) +
        glyph((w + 4) / 2, 25, symbols[i], 33) +
        word((w + 4) / 2, 59, labels[i], phone ? 16 : 20)
    )
  )
  const draw = (pts) =>
    heading(phone ? 132 : 207, phone ? 100 : 91, 'Skyline', phone ? 47 : 59) +
    cloud(W * 0.87, H * 0.14, 0.67) +
    pts
      .map(([x, y], i) => {
        const h = base - y
        return place(
          x,
          y,
          path(`M${-w / 2} 0l14-31h${w}v${h + 7}L${w / 2} ${h}Z`, pale) +
            rect(-w / 2, 0, w, h, 0) +
            path(`M0 0v-55h26l-9 9 9 10H0`, wash(i), chosen(i)) +
            repeat(Math.floor((h - 64) / 29), (j) =>
              repeat(3, (k) =>
                rect(
                  (k - 1) * w * 0.28 - 6,
                  51 + j * 29,
                  12,
                  16,
                  1,
                  (i * 7 + j + k) % 4 === 0 ? blue : wash(i)
                )
              )
            ) +
            rect(-18, h - 29, 36, 29, 3, pale)
        )
      })
      .join('') +
    path(`M10 ${base}H${W - 8}`) +
    line(`M10 ${base + 28}H${W - 8}`, 'stroke-dasharray="22 17" stroke-width="4"')
  return { layout, html, draw }
}

function tunnel() {
  const centerY = H / 2
  const sides = [-1, 1]
  const depth = range(-1, 1)
  const coords = seq(3, (i) => [
    (phone ? [205, 138, 74] : [400, 257, 139])[i],
    (phone ? [286, 178, 78] : [194, 123, 56])[i] + [4, 20, 9][i] * depth,
  ])
  const layout = free([
    ...coords.flatMap(([x, y], i) =>
      sides.map((s) => [W / 2 + x * s, centerY + (i === 1 ? -1 : 1) * y * 0.85])
    ),
    [W / 2, centerY],
  ])
  const html = repeat(7, (i) => {
    if (i === 6)
      return tile(
        i,
        'Exit',
        phone ? 90 : 135,
        phone ? 110 : 170,
        rect(1, 2, phone ? 88 : 133, phone ? 106 : 167, 6, face) +
          glyph(phone ? 45 : 67, phone ? 45 : 69, 'next', 46) +
          word(phone ? 45 : 67, phone ? 89 : 132, 'EXIT', 22)
      )
    const j = Math.floor(i / 2),
      w = phone ? [86, 78, 52][j] : [149, 103, 76][j],
      h = phone ? [144, 114, 86][j] : [162, 125, 103][j]
    const cut = 18 - j * 3
    return tile(
      i,
      labels[i],
      w,
      h,
      poly(
        i % 2
          ? [
              [1, cut],
              [w - 1, 1],
              [w - 1, h - 1],
              [1, h - cut],
            ]
          : [
              [1, 1],
              [w - 1, cut],
              [w - 1, h - cut],
              [1, h - 1],
            ],
        face
      ) +
        glyph(w / 2, h * 0.43, symbols[i], Math.min(w * 0.63, 52)) +
        word(w / 2, h * 0.73, n2(i + 1), 21, blue)
    )
  })
  const draw = () =>
    place(
      W / 2,
      centerY,
      repeat(5, (j) => {
        const w = W * [0.483, 0.331 + depth * 0.016, 0.195 + depth * 0.016, 0.105, 0.065][j],
          h = H * [0.466, 0.322 + depth * 0.016, 0.19 + depth * 0.016, 0.147, 0.08][j]
        return rect(-w, -h, 2 * w, 2 * h, 0, 'none', j === 3 ? blue : black)
      }) +
        sides
          .map(
            (s) =>
              path(`M${-W * 0.483} ${H * 0.466 * s} L${W * 0.483} ${-H * 0.466 * s}`) +
              path(`M${W * 0.483 * s} 0H0L${W * 0.147 * s} ${H * 0.466}`)
          )
          .join('') +
        rect(-89, -H * 0.427, 178, 43, 5) +
        word(0, -H * 0.427 + 31, 'Warp Hall', 29)
    )
  return { layout, html, draw }
}

function shelf() {
  const books = [
    'Tall Tales',
    'Space Files',
    'Joke Book',
    'Secret Codes',
    'Lab Notes',
    'Jungle Club',
    'The Odd Index',
  ]
  const pitch = phone ? 89 : 73
  const centers = seq(7, (i) => [
    W / 2 + Math.sin(i * 1.91 + value * 0.038) * (phone ? 46 : 146),
    H / 2 + (i - 3) * pitch,
    (i % 2 ? 1 : -1) * 1.2,
  ])
  const layout = free(centers)
  const html = books
    .map((t, i) => {
      const w = (phone ? 389 : 657) - [56, 9, 23, 0, 41, 84, 15][i],
        h = phone ? 75 : 54
      return tile(
        i,
        t,
        w,
        h,
        rect(1, 1, w - 2, h - 2, 12, face) +
          path(`M26 1v${h - 2}m9 0V1M${w - 26} 1v${h - 2}m-9 0V1`) +
          word(w / 2, h / 2 + 10, t, phone ? 27 : 32) +
          glyph(phone ? 61 : 77, h / 2, symbols[i], 28, blue) +
          word(w - (phone ? 60 : 75), h / 2 + 9, n2(i + 1), 22)
      )
    })
    .join('')
  return {
    layout,
    html,
    draw: (pts) =>
      star(52, 52) +
      star(W - 62, H - 62) +
      path(`M20 ${H - 21}H${W - 20}`) +
      pts
        .map(([x, y], i) => {
          const end = x + (phone ? 137 : 255)
          return i === selected ? path(`M${end} ${y}h33v64l-16-9-17 9Z`, blue) : ''
        })
        .join(''),
  }
}

function sail() {
  const mast = W * 0.47,
    deck = H * 0.69
  const layout = {
    kind: 'free',
    links: [],
    panels: [{ kind: 'row', x: 20, y: 74, width: 60, height: 11 }],
  }
  const wind = range(-1, 1)
  const panels = phone
    ? [
        [144, 213, 174, 225],
        [350, 263, 179, 202],
        [144, 420, 174, 152],
        [350, 439, 179, 114],
      ]
    : [
        [305, 142, 274, 151],
        [618, 204, 262, 107],
        [305, 310, 274, 143],
        [618, 329, 262, 107],
      ]
  layout.links = [
    ...panels.map(([x, y], i) => ({ pin: percent(x + wind * (i % 2 ? 11 : -10), y) })),
    ...seq(4, () => ({ panel: 1 })),
  ]
  const names = ['Charts', 'Winds', 'Island', 'Shore']
  const html =
    panels
      .map(([x, y, w, h], i) =>
        tile(
          i,
          names[i],
          w,
          h,
          path(
            `M4 5 Q${w / 2} 21 ${w - 4} 2 Q${w - 21} ${h * 0.55} ${w - 5} ${h - 6} Q${w / 2} ${
              h - 24
            } 4 ${h - 6} Q31 ${h * 0.5} 4 5Z`,
            face
          ) +
            glyph(w / 2, h / 2 - 12, ['flag', 'sun', 'sprout', 'tent'][i], 35) +
            word(w / 2, h / 2 + 25, names[i], 22)
        )
      )
      .join('') + repeat(4, (i) => token(i + 4, phone ? 60 : 67, symbols[i + 4], labels[i + 4]))
  const draw = (pts) =>
    path(`M${W * 0.055} ${deck} L${W * 0.946} ${deck}L${W * 0.8} ${H * 0.9}H${W * 0.18}Z`, pale) +
    path(`M${mast} ${deck}V28h${phone ? 156 : 227}l-26 26 26 27H${mast}`, 'white') +
    word(mast + (phone ? 66 : 97), 63, 'Drift', 29, blue) +
    pts
      .slice(0, 4)
      .map(([x, y], i) => {
        let [, , w, h] = panels[i]
        return path(
          `M${x - w / 2 - 6} ${y - h / 2 + 4}h${w + 12}M${x} ${y - h / 2}L${mast} 48M${x} ${
            y - h / 2
          }L${W * (i % 2 ? 0.91 : 0.1)} ${deck}`
        )
      })
      .join('') +
    path(`M0 ${H * 0.89}` + 'q26 31 52 0'.repeat(Math.floor(W / 52)), 'none', blue, 5) +
    cloud(phone ? 85 : 851, phone ? 56 : 133, 0.57) +
    star(W * 0.89, H * 0.42, 18)
  return { layout, html, draw }
}
