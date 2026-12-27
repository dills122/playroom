'use strict'
// Two circular groups share one transport strip. The idler routes follow
// the centers returned by Playroom, so the tape stays threaded on resize.
function tape() {
  const w = phone ? 205 : 274,
    cy = phone ? 312 : 280,
    rad = phone ? 70 : 105
  const reel = (n) => ({
    kind: 'orbit',
    cx: 50 + (n * (w + 15) * 50) / W,
    cy: (cy / H) * 100,
    rx: (rad / W) * 100,
    ry: (rad / H) * 100,
    start: n * range(-90, 180),
  })
  const layout = {
    ...reel(-1),
    groups: [reel(1)],
    panels: [{ kind: 'row', x: 15, y: phone ? 73 : 77, width: 70, height: 13 }],
    links: seq(14, (i) => (i < 10 ? { group: i < 5 ? 0 : 1 } : { panel: 1 })),
  }
  const html =
    repeat(10, (i) => token(i, phone ? 58 : 66, symbols[i], 'Track ' + (i + 1))) +
    repeat(4, (j) =>
      tile(
        10 + j,
        ['Back', 'Play', 'Next', 'Loop'][j],
        phone ? 69 : 117,
        52,
        rect(1, 1, phone ? 67 : 115, 50, 7, face) +
          glyph(phone ? 34 : 58, 26, ['prev', 'play', 'next', 'reset'][j], 31)
      )
    )
  const draw = () =>
    place(
      W / 2,
      cy,
      rect(-W * 0.47, -217, W * 0.94, phone ? 596 : 478, 37, black) +
        rect(-W * 0.47, -223, W * 0.94, phone ? 593 : 475, 36) +
        rect(-W * 0.44, -192, W * 0.88, phone ? 431 : 350, 21, pale) +
        word(0, -147, 'Mixtape', 41) +
        [-1, 1]
          .map((d) =>
            place(
              (d * (w + 15)) / 2,
              0,
              round(0, 0, w * 0.5) +
                round(0, 0, phone ? 29 : 48, pale) +
                poly(drawKit.burst(0, 0, phone ? 22 : 36, 0.7, 10), 'white') +
                round(0, 0, 11, blue),
              d * range(-90, 180)
            )
          )
          .join('') +
        (phone
          ? repeat(17, (j) =>
              rect(
                -157 + 19 * j,
                209,
                10,
                6 + Math.abs(Math.sin(j * 0.9 + value / 10)) * 16,
                2,
                j % 3 ? blue : black,
                'none'
              )
            )
          : '') +
        rect(-83, phone ? 137 : 100, 166, 44, 8) +
        word(
          0,
          phone ? 167 : 130,
          selected < 10
            ? 'SIDE A  /  ' + n2(selected + 1)
            : ['Back', 'Play', 'Next', 'Loop'][selected - 10],
          22,
          blue
        ) +
        [-1, 1]
          .map((d) =>
            [-1, 1]
              .map((t) =>
                place(
                  d * (W * 0.47 - 24),
                  t < 0 ? -199 : phone ? 344 : 230,
                  round(0, 0, 8) + path('M-4-4l8 8')
                )
              )
              .join('')
          )
          .join('')
    )
  return { layout, html, draw }
}

function gears() {
  const hubs = phone
    ? [
        [178, 201, 156, 5],
        [369, 406, 126, 4],
        [160, 595, 148, 5],
      ]
    : [
        [209, 238, 184, 6],
        [514, 362, 144, 4],
        [794, 204, 171, 5],
      ]
  const rot = (i) => (range(-30, 150) * (i === 1 ? -1 : 1) * hubs[0][2]) / hubs[i][2]
  const orbits = hubs.map(([x, y, r], i) => ({
    kind: 'orbit',
    cx: (x / W) * 100,
    cy: (y / H) * 100,
    rx: ((r * 0.63) / W) * 100,
    ry: ((r * 0.63) / H) * 100,
    start: rot(i),
  }))
  const layout = {
    ...orbits[0],
    groups: orbits.slice(1),
    links: hubs.flatMap((h, i) => seq(h[3], () => ({ group: i }))),
  }
  const html = repeat(layout.links.length, (i) =>
    token(i, phone ? 58 : 65, symbols[i % 12], 'Gear ' + n2(i + 1))
  )
  const draw = () =>
    hubs
      .map(([x, y, r], i) => {
        const teeth = Math.round(r / 11) * 4
        return place(
          x,
          y,
          poly(
            seq(teeth, (j) => polar(0, 0, j % 4 < 2 ? r : r * 0.84, (2 * Math.PI * j) / teeth)),
            i === 1 ? pale : 'white'
          ) +
            round(0, 0, r * 0.81, 'none') +
            round(0, 0, r * 0.28, pale) +
            poly(drawKit.hex(0, 0, r * 0.175), 'white'),
          rot(i) + i * 6
        )
      })
      .join('') +
    heading(phone ? 381 : 795, phone ? 699 : 515, 'Clockwork', phone ? 37 : 48) +
    star(56, H - 114) +
    star(W - 65, 68) +
    star(W - 92, 90, 9)
  return { layout, html, draw }
}

function sweets() {
  const cx = phone ? 260 : 389,
    cy = phone ? 260 : 215,
    r = phone ? 230 : 198
  const groups = [0, 1, 2].map((i) => ({
    kind: 'row',
    x: (100 * (cx - [140, 174, 140][i])) / W,
    y: (100 * (cy + (i - 1) * 84 - 8)) / H,
    width: (100 * [280, 348, 280][i]) / W,
    height: (16 / H) * 100,
  }))
  const layout = {
    kind: 'orbit',
    panels: groups,
    links: seq(10, (i) => ({
      panel: i < 3 ? 1 : i < 7 ? 2 : 3,
      dx: ((i % 2 ? 0.045 : -0.045) * range(-0.5, 1) * 100) / 3,
      dy: range(-1, 1) * Math.sin(i) * 31,
    })),
  }
  const html = repeat(10, (i) =>
    tile(
      i,
      labels[i],
      68,
      68,
      round(34, 34, 32, face) +
        place(34, 34, glyph(0, 0, symbols[i], 39), range(-70, 70) * (i % 2 ? 1 : -1))
    )
  )
  const draw = () => {
    const s = phone ? 1 : 0.94
    return (
      place(
        cx,
        cy,
        round(0, 0, r, pale) +
          path(`M-136 ${r - 37}H136L175 ${r + 148}H-175Z`, 'white') +
          rect(-157, r - 45, 314, 42, 12, 'white') +
          rect(-185, r + 132, 370, 26, 8) +
          rect(-82, r + 20, 164, 95, 35, black) +
          round(0, r + 68, 39, 'white') +
          glyph(0, r + 67, symbols[selected], 43, blue) +
          place(113, r + 62, round(0, 0, 24) + rect(-33, -8, 66, 16, 8, pale), range(0, 170)) +
          rect(-111, -r - 7, 222, 29, 13) +
          word(0, r - 15, 'Drop Shop', 29),
        0,
        s
      ) +
      heading(phone ? 260 : 785, phone ? 722 : 253, labels[selected], phone ? 52 : 59) +
      star(W - 63, H - 190) +
      star(phone ? 59 : 121, H - 232, 22) +
      star(W - 115, 77)
    )
  }
  return { layout, html, draw }
}

function robot() {
  const y = phone ? 256 : 186
  const side = phone ? 193 : 346
  const t = range(-1, 1)
  const controls = [
    [-side, y + 121 + t * 104],
    [side, y + 121 - t * 104],
    [-93, y + 224],
    [0, y + 224],
    [93, y + 224],
    [-57, y + 327 + t * 19],
    [57, y + 327 - t * 19],
  ]
  const layout = free(
    controls.map(([x, y], i) => [W / 2 + x, y, i < 2 ? (i ? 1 : -1) * (phone ? 6 : 20) * t : 0])
  )
  const html = repeat(7, (i) =>
    i < 2
      ? tile(
          i,
          ['Receive', 'Transmit'][i],
          phone ? 79 : 108,
          phone ? 88 : 118,
          place(
            0,
            0,
            path('M6 77 14 9 38 5 42 57H66L70 5 94 9 102 77 79 111H29Z', face) +
              glyph(54, 84, i ? 'bolt' : 'Mail', 33),
            0,
            phone ? 0.729 : 1
          )
        )
      : token(i, 70)
  )
  const draw = (pts) => {
    const cx = W / 2
    return (
      heading(cx, phone ? 75 : 53, 'Robo Remote', phone ? 41 : 39, 0) +
      pts
        .slice(0, 2)
        .map(([x, v], i) => {
          const j = i ? 1 : -1,
            a = cx + j * (phone ? 211 : 235),
            b = y + 239,
            c = cx + 88 * j,
            d = y + 193
          const curve = `M${c} ${d} L${a} ${b} L${x} ${v}`
          return (
            path(curve, 'none', black, 34) +
            path(curve, 'none', pale, 28) +
            round(a, b, 25) +
            round(a, b, 8, blue)
          )
        })
        .join('') +
      place(
        cx,
        y,
        rect(-60, 43, 120, 117, 12, pale) +
          rect(-137, 114, 274, 173, 28) +
          rect(-166, phone ? -17 : -31, 332, 87, 23, black) +
          rect(-146, -77, 292, 170, 40) +
          rect(-130, -53, 260, 98, 36, pale) +
          [-1, 1]
            .map((s) => round(61 * s, -6, 33) + round(61 * s + 11 * t, -6, 11, black))
            .join('') +
          path('M-34 64q34 14 68 0M0-77v-21') +
          round(0, -100, 10, blue) +
          glyph(
            0,
            151,
            selected === 0 ? 'Mail' : selected === 1 ? 'bolt' : symbols[selected],
            39,
            blue
          ) +
          path('M-57 279v40m114-40v40', 'none', black, 19)
      ) +
      star(54, 89) +
      star(W - 56, H - 88)
    )
  }
  return { layout, html, draw }
}

function pinball() {
  const n = phone ? 7 : 9
  const pins = phone
    ? [
        [140, 183],
        [346, 145],
        [248, 335],
        [391, 366],
        [115, 417],
        [249, 496],
        [380, 544],
      ]
    : [
        [177, 143],
        [374, 182],
        [577, 98],
        [797, 151],
        [278, 288],
        [501, 258],
        [701, 301],
        [416, 401],
        [602, 411],
      ]
  const v = range(-1, 1)
  const layout = free(
    pins.map(([x, y], i) => [x + Math.sin(i * 3 + 1) * v * 28, y + Math.cos(i * 1.3) * v * 23])
  )
  const html = repeat(n, (i) =>
    tile(
      i,
      labels[i],
      96,
      96,
      round(48, 48, 45, face) +
        round(48, 48, 36, 'none', black, 1.8) +
        glyph(48, 48, symbols[i], 42)
    )
  )
  const draw = (pts) => {
    const hx = W / 2,
      hy = H - 58
    const route = [[hx, hy], ...pts.slice(0, selected + 1).reverse()]
    return (
      rect(25, 20, W - 50, H - 35, phone ? 68 : 144, 'none') +
      [-1, 1]
        .map((d) =>
          place(
            hx,
            hy,
            path(
              `M${d * (hx - 45)} ${-H * 0.33}Q${d * (hx - 43)} -98 ${d * (phone ? 122 : 220)} -48`,
              'none',
              black,
              7
            ) +
              place(
                d * (phone ? 145 : 225),
                -12,
                rect(d < 0 ? -8 : phone ? -109 : -166, -16, phone ? 117 : 174, 32, 16, pale) +
                  round(0, 0, 8, blue),
                d * range(-12, 33)
              )
          )
        )
        .join('') +
      line(
        'M' + route.map((p) => p.join(' ')).join(' L'),
        'stroke="var(--blue)" stroke-width="3.2" stroke-dasharray="6 8"'
      ) +
      round(hx, hy, 18, pale) +
      round(hx - 4, hy - 6, 5, 'white', 'none') +
      place(
        phone ? 238 : 280,
        phone ? 55 : 53,
        rect(-92, -20, 184, 41, 5, black) +
          word(0, 9, 'SCORE   ' + n2(selected + 1) + '00', 23, 'white')
      ) +
      star(W * 0.18, H * 0.74) +
      star(W * 0.85, H * 0.71, 11)
    )
  }
  return { layout, html, draw }
}
