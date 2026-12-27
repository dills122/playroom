'use strict'
// The chairlift hangs below a sagging cubic cable.
function lift() {
  const sag = range(phone ? 19 : 3, phone ? 37 : 41)
  const curve = phone
    ? [
        [14, 63],
        [28, 54 + sag],
        [66, 19 + sag],
        [86, 15],
      ]
    : [
        [10, 37],
        [33, 32 + sag],
        [67, 22 + sag],
        [90, 19],
      ]
  const layout = { kind: 'trail', curve }
  const html = repeat(5, (i) =>
    tile(
      i,
      ['Village', 'Ridge', 'Glacier', 'Lookout', 'Summit'][i],
      phone ? 93 : 112,
      phone ? 86 : 100,
      place(
        0,
        0,
        rect(3, 5, 106, 90, 27, face) +
          rect(13, 16, 86, 42, 13, 'white') +
          glyph(56, 37, ['tent', 'sprout', 'mountain', 'sun', 'flag'][i], 34) +
          word(56, 84, n2(i + 1), 24),
        0,
        phone ? 0.83 : 1
      )
    )
  )
  const draw = (pts) => {
    const cable =
      'M' +
      curve
        .map(([x, y], i) => (i === 1 ? 'C' : ' ') + (x * W) / 100 + ' ' + ((y * H) / 100 - 79))
        .join(' ')
    return (
      heading(phone ? 155 : 195, phone ? 116 : 85, 'Sky Lift', phone ? 53 : 65) +
      path(
        `M6 ${H - 34}L${W * 0.23} ${H - 173}l58 50L${W * 0.58} ${H - 203}l70 72L${W * 0.86} ${
          H - 175
        }L${W - 5} ${H - 34}Z`,
        'white'
      ) +
      path(`M${W * 0.58 - 42} ${H - 177}l17 6 21-11 15 13 9-8`) +
      repeat(9, (i) =>
        place(
          40 + ((W - 80) * i) / 8,
          H - 42,
          path('M0 0v-24m-16 9 16-39 16 39Z', 'white'),
          0,
          0.6 + ((i * 7) % 5) * 0.2
        )
      ) +
      cloud(W * 0.7, H * 0.77, 0.61) +
      cloud(W * 0.51, H * 0.29, 0.43) +
      star(W * 0.34, H * 0.76) +
      [pts[0], pts[4]]
        .map(
          ([x, y]) =>
            path(`M${x - 21} ${H - 37} L${x - 7} ${y - 77} h14 L${x + 21} ${H - 37}Z`, 'white') +
            rect(x - 40, y - 90, 80, 14, 4, pale)
        )
        .join('') +
      path(cable, 'none', black, 5) +
      pts
        .map(
          ([x, y], i) =>
            path(`M${x} ${y - 78}v39`, 'none', chosen(i), 5) + round(x, y - 79, 8, wash(i))
        )
        .join('')
    )
  }
  return { layout, html, draw }
}

// A spiral, drawn behind the stamps using the same polar scale as the layout.
function snail() {
  const x = phone ? 249 : 384,
    y = phone ? 266 : 277,
    rx = phone ? 209 : 282,
    ry = phone ? 224 : 216
  const start = range(-125, -50)
  const layout = {
    kind: 'spiral',
    cx: (x * 100) / W,
    cy: (y * 100) / H,
    rx: (rx * 100) / W,
    ry: (ry * 100) / H,
    start,
    span: 279,
  }
  const names = ['Letters', 'Cards', 'Parcels', 'Stickers', 'Stamps', 'Posters', 'Inbox', 'Outbox']
  const html = repeat(8, (i) =>
    tile(
      i,
      names[i],
      68,
      64,
      rect(1, 1, 66, 62, 5, face) +
        rect(7, 7, 54, 50, 2, 'none') +
        glyph(
          34,
          32,
          ['Mail', 'heart', 'Games', 'star', 'sprout', 'Photos', 'Comics', 'Draw', 'flag'][i],
          34
        )
    )
  )
  const draw = () => {
    const sx = phone ? 383 : 805,
      sy = phone ? 650 : 277
    const curve = seq(230, (i) => {
      const t = i / 229,
        theta = ((start + 494 * t) * Math.PI) / 180
      return [
        x + rx * (0.28 + 0.72 * t) * Math.cos(theta),
        y + ry * (0.28 + 0.72 * t) * Math.sin(theta),
      ]
    })
    const tail = H - 49
    return (
      path(
        `M29 ${tail}Q50 ${tail - 47} ${sx - 124} ${tail - 115} L${sx - 84} ${sy}h168Q${W - 21} ${
          tail + 15
        } ${sx - 100} ${tail}Z`,
        pale
      ) +
      place(
        sx,
        sy,
        path('M-48-28l-23-77M38-12l27-93', 'none', black, 6) +
          round(-71, -105, 21) +
          round(65, -105, 21) +
          round(-69, -101, 7, blue) +
          round(67, -101, 7, blue) +
          oval(0, 0, 88, 74) +
          path('M-29 9q24 39 58 0') +
          glyph(0, -23, 'Mail', 39, blue)
      ) +
      oval(x, y, rx + 36, ry + 35) +
      line(
        'M' + curve.map((a) => a.join(' ')).join(' L'),
        'stroke-width="26" stroke="var(--tint)"'
      ) +
      path('M' + curve.map((a) => a.join(' ')).join(' L')) +
      star(W * 0.86, phone ? 120 : 437) +
      star(W * 0.06, phone ? 499 : 136) +
      heading(phone ? 128 : 732, phone ? 635 : 486, 'Snail Mail', phone ? 43 : 47) +
      word(x, y + 7, n2(selected + 1), 23, blue)
    )
  }
  return { layout, html, draw }
}

function rainbow() {
  const cx = W / 2,
    cy = phone ? 490 : 417,
    rx = phone ? 210 : 403,
    ry = range(phone ? 204 : 221, phone ? 337 : 314)
  const keys = 7
  const layout = {
    kind: 'arc',
    cx: 50,
    cy: (cy / H) * 100,
    rx: (rx / W) * 100,
    ry: (ry / H) * 100,
    start: 180,
    span: 180,
    uniform: true,
    links: seq(keys, (i) => ({ tilt: (i / (keys - 1) - 0.5) * (phone ? 46 : 53) })),
  }
  const html = repeat(keys, (i) =>
    tile(
      i,
      'Track ' + (i + 1),
      phone ? 52 : 72,
      phone ? 74 : 108,
      place(
        phone ? 27 : 37.5,
        phone ? 38 : 59,
        rect(-34, -57, 68, 114, 12, face) +
          rect(-13, -57, 26, 47, 5, black) +
          word(0, 32, String.fromCharCode(65 + i), 26),
        0,
        phone ? 0.64 : 0.9
      )
    )
  )
  const draw = (pts) =>
    repeat(5, (i) => {
      const r = rx + 22 - i * 24,
        h = ry + 22 - i * 24
      return path(
        `M${cx - r} ${cy}A${r} ${h} 0 0 1 ${cx + r} ${cy}`,
        'none',
        i === 2 ? blue : black,
        i === 2 ? 6 : 2.5
      )
    }) +
    cloud(cx - rx + 60, cy + 59, 1.33) +
    cloud(cx + rx - 60, cy + 59, 1.33) +
    heading(cx, phone ? 649 : 455, 'Sky Keys', phone ? 54 : 48) +
    glyph(cx, phone ? 542 : 381, 'Music', 38, blue) +
    star(73, 113) +
    star(W - 108, 86, 21) +
    star(W - 76, 107, 11) +
    pts.map(([x, y], i) => (i === selected ? shine(x, y - (phone ? 54 : 71)) : '')).join('')
  return { layout, html, draw }
}

// Two separate constellations with a tilting horizon.
function stars() {
  const shift = range(-1, 1)
  const layout = free(
    (phone
      ? [
          [77, 121],
          [221, 170],
          [113, 288],
          [242, 374],
          [407, 255],
          [423, 422],
          [267, 526],
          [104, 486],
          [81, 634],
          [400, 662],
        ]
      : [
          [88, 204],
          [197, 80],
          [338, 126],
          [428, 262],
          [661, 108],
          [819, 221],
          [623, 375],
          [417, 480],
          [250, 352],
          [910, 459],
        ]
    ).map(([x, y], i) => [
      x + shift * Math.sin(i * 1.4) * (phone ? 12 : 45),
      y + shift * Math.cos(i * 1.3) * (phone ? 23 : 20),
      shift * 16,
    ])
  )
  const html = repeat(10, (i) =>
    tile(
      i,
      'Star ' + n2(i + 1),
      82,
      82,
      poly(drawKit.burst(41, 41, 40, 0.58, i % 2 ? 5 : 6), face) + word(41, 49, n2(i + 1), 21)
    )
  )
  const draw = (pts) => {
    const link = (ids) =>
      line('M' + ids.map((i) => pts[i].join(' ')).join(' L'), 'stroke-width="3"')
    return (
      repeat(4, (i) =>
        oval(W * 0.5, H * 0.5, W * (0.11 + i * 0.107), H * (0.11 + i * 0.107), 'none', '#ced8e9')
      ) +
      repeat(32, (i) =>
        round(
          15 + ((i * 179) % (W - 30)),
          20 + ((i * 103) % (H - 45)),
          (i % 3) + 1,
          i % 2 ? blue : black,
          'none'
        )
      ) +
      link(
        phone
          ? [0, 1, 2, 0, 3, 4, 5, 6, 7, 3, 6, 8, 9, 6]
          : [0, 1, 2, 3, 0, 8, 3, 4, 5, 6, 3, 7, 6, 9, 5]
      ) +
      heading(phone ? 360 : 184, phone ? 87 : 493, 'Night Map', phone ? 38 : 46) +
      place(
        ...pts[selected],
        round(0, 0, 54, 'none', blue, 2) + path('M-63 0h19M63 0H44M0 63V44M0-63v19', 'none', blue)
      )
    )
  }
  return { layout, html, draw }
}
