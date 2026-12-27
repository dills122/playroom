'use strict'
function butterfly() {
  const cx = W / 2,
    cy = H / 2
  const layout = { kind: 'wings', rx: phone ? 33 : 29, ry: phone ? 24 : 30, bend: range(4, 37) }
  const html = repeat(8, (i) => token(i, phone ? 84 : 98))
  const draw = (pts) => {
    const wings = [-1, 1]
      .map((s, j) => {
        const [[a, b], [c, d], [e, f], [g, h]] = pts.slice(4 * j, 4 * j + 4)
        const wing = `M${cx} ${cy}C${cx} -4 ${a + s * 115} ${b - 147} ${a + s * 80} ${b - 10}Q${
          c + s * 146
        } ${d + 34} ${cx + s * 91} ${cy}Q${e + s * 132} ${f - 33} ${g + s * 82} ${h + 4}C${
          g + s * 60
        } ${h + 114} ${cx + s * 25} ${h + 40} ${cx} ${cy}Z`
        return (
          path(wing, 'white') +
          pts
            .slice(j * 4, j * 4 + 4)
            .map(
              ([x, y], i) =>
                path(`M${cx} ${cy}L${x} ${y}`, 'none', chosen(j * 4 + i)) +
                round(x, y, phone ? 53 : 62, 'none', chosen(j * 4 + i), 1.8)
            )
            .join('')
        )
      })
      .join('')
    return (
      wings +
      place(
        cx,
        cy,
        path('M-10-102Q-36-205-75-203M10-102Q36-205 75-203') +
          ring(-75, -203, 9) +
          ring(75, -203, 9) +
          oval(0, 28, 37, 145, pale) +
          repeat(4, (i) => path(`M-29 ${i * 30 + 12}q29 13 58 0`)) +
          round(0, -102, 47) +
          round(-14, -110, 5, black) +
          round(14, -110, 5, black) +
          path('M-11-90q11 12 22 0') +
          glyph(0, -21, symbols[selected], 34, blue)
      ) +
      heading(cx, phone ? 713 : 534, 'Bug Club', phone ? 53 : 38, 0) +
      star(42, 54) +
      star(W - 44, H - 72, 22)
    )
  }
  return { layout, html, draw }
}

function fish() {
  const length = phone ? 449 : 599
  const layout = {
    kind: 'ribbon',
    cx: phone ? 50 : 49,
    cy: phone ? 49 : 50,
    rx: (length * 50) / W,
    ry: (range(100, phone ? 181 : 222) * 100) / H,
    turn: phone ? 90 : 0,
    start: -90,
    span: 1080,
    links: seq(7, (i) => ({ tilt: (i % 2 ? 1 : -1) * 13 })),
  }
  const html = repeat(7, (i) => token(i, phone ? 87 : 98))
  const draw = (pts) => {
    const l = length / 2,
      pivot = [W * 0.49, H * 0.5]
    if (phone) {
      pivot[0] = W * 0.5
      pivot[1] = H * 0.49
    }
    const spine = place(
      ...pivot,
      path(`M${-l - 73} 0h${length + 146}`, 'none', black, 9) +
        repeat(9, (i) => round(-l + (length * i) / 8, 0, 10, i % 2 ? 'white' : pale)) +
        place(
          -l - 12,
          0,
          path('M-11-110Q-145-98-161-15L-118 0-161 19Q-119 114-11 110Q-85 0-11-110Z', 'white') +
            round(-93, -31, 25) +
            round(-101, -32, 10, blue)
        ) +
        place(
          l + 15,
          0,
          path('M-10 0 169-105 133 0 169 105Z', pale) +
            path('M-10 0 133 0M-10 0 145-63M-10 0 145 63')
        ),
      phone ? 90 : 0
    )
    return (
      pts
        .map(([x, y], i) =>
          path(`M${phone ? pivot[0] : x} ${phone ? y : pivot[1]}L${x} ${y}`, 'none', chosen(i), 6)
        )
        .join('') +
      spine +
      heading(phone ? 407 : 214, phone ? 77 : 57, 'Reef FM', phone ? 33 : 43) +
      repeat(6, (i) => ring((i % 3) * 36 + 27, H - 43 - ((i * 41) % 132), 5 + (i % 3) * 4)) +
      star(W - 55, H - 81, 19)
    )
  }
  return { layout, html, draw }
}

function monster() {
  const cy = H * 0.55,
    r = phone ? 179 : 308,
    gap = range(66, phone ? 145 : 110)
  const jaw = (d) => ({
    kind: 'trail',
    curve: [
      [-r, 0],
      [-r * 0.56, 58],
      [r * 0.56, 58],
      [r, 0],
    ].map(([x, h]) => percent(W / 2 + x, cy + d * (gap + h))),
  })
  const count = phone ? 4 : 5
  const layout = {
    ...jaw(-1),
    groups: [jaw(1)],
    links: seq(2 * count, (i) => ({
      group: i < count ? 0 : 1,
      tilt: ((i % count) - (count - 1) / 2) * (i < count ? -9 : 9),
    })),
  }
  const html = repeat(count * 2, (i) =>
    tile(
      i,
      labels[i],
      90,
      88,
      place(
        45,
        44,
        path('M-41-27Q-41-42-26-42H26Q41-42 41-27L36 7Q31 40 0 40T-36 7Z', face),
        i >= count ? 180 : 0
      ) + glyph(45, 44, symbols[i], 46)
    )
  )
  const draw = () =>
    place(
      W / 2,
      cy,
      oval(0, 0, r + 77, gap + 125, 'white') +
        oval(0, 0, r + 52, gap + 72, pale) +
        oval(0, gap * 0.55, phone ? 94 : 147, 45, 'white', blue) +
        path(`M0 ${gap * 0.55 - 40}v25`, 'none', blue) +
        [-1, 1]
          .map((s) =>
            place(
              s * 58,
              -gap - 136,
              round(0, 0, 51) +
                round(
                  ((selected % count) - count / 2) * 8,
                  selected >= count ? 15 : -2,
                  17,
                  black
                ) +
                round(-4, -7, 5, 'white', 'none')
            )
          )
          .join('') +
        word(0, 7, 'CHOMP!', phone ? 31 : 41, blue)
    ) +
    star(46, 71, 21) +
    star(W - 52, H - 111) +
    shine(W / 2 + 121, cy - gap - 143)
  return { layout, html, draw }
}

function sandwich() {
  const parts = ['Sesame', 'Lettuce', 'Pickles', 'Cheese', 'Patty', 'Bun']
  const dy = range(phone ? 94 : 74, phone ? 123 : 87)
  const cx = phone ? 248 : 486,
    w = phone ? 291 : 462
  const links = parts.map((_, i) => [
    cx + Math.sin(i * 2) * range(0, phone ? 26 : 52),
    H / 2 + (i - 2.5) * dy + (i === 0 ? -19 : 0),
  ])
  const layout = free(links)
  const html = parts
    .map((label, i) => {
      const h = i === 0 ? 90 : 60
      const contents = [
        path(`M2 84Q4 2 ${w / 2} 2T${w - 2} 84Z`, face) +
          repeat(9, (j) => oval((w * (j + 2)) / 12, 29 + (j % 3) * 13, 6, 3, black)),
        path(`M2 12H${w - 2}V40` + `q-${w / 18} 30 -${(w - 4) / 9} 0`.repeat(9) + 'Z', face) +
          path(`M26 30H${w - 26}`, 'none', blue),
        repeat(
          4,
          (j) =>
            rect((j * w) / 4 + 2, 9, w / 4 - 4, 44, 18, face) +
            path(`M${(j * w) / 4 + 18} 39l14-16m1 16 14-16`)
        ),
        path(
          `M0 5H${w}V26H${w * 0.77}L${w * 0.65} 59 ${w * 0.54} 26H${w * 0.4}l-31 22-28-22H0Z`,
          face
        ),
        rect(0, 2, w, 56, 26, face) +
          repeat(15, (j) => round((w * (j + 2)) / 18, j % 2 ? 20 : 38, 2, black)),
        path(`M1 2H${w - 1}Q${w} 57 ${w - 52} 57H52Q1 57 1 2Z`, face),
      ][i]
      return tile(i, label, w, h, contents)
    })
    .join('')
  const draw = (pts) =>
    pts
      .map(([x, y], i) => {
        const d = i % 2 ? 1 : -1,
          tx = d > 0 ? W - (phone ? 55 : 116) : phone ? 55 : 116
        return (
          line(`M${x} ${y}H${tx}`, 'stroke-dasharray="6 6"') +
          place(
            tx,
            y,
            rect(phone ? -42 : -87, -24, phone ? 84 : 174, 48, 23, wash(i), chosen(i)) +
              word(0, 8, phone ? n2(i + 1) : parts[i], 23, chosen(i))
          )
        )
      })
      .join('') +
    star(52, H - 67) +
    star(W - 55, 52)
  return { layout, html, draw }
}
