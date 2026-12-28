// The whole range is one height function, so hut altitudes, climbs, walking times and contours agree.
export const W = 1000, H = 640, METRES = 21 // metres per map unit
export const peaks = [
  { name: 'Varnspitz', x: 520, y: 235, amp: 2040, s: 118 },
  { name: 'Tornfluh', x: 300, y: 165, amp: 1650, s: 96 },
  { name: 'Weissrand', x: 765, y: 175, amp: 1880, s: 104 },
  { name: 'Kesselhorn', x: 665, y: 455, amp: 1560, s: 92 },
  { name: 'Murgelstock', x: 275, y: 455, amp: 1370, s: 98 },
]
// Basins and shoulders the ice left behind.
const shelves = [[402, 312, -760, 62], [408, 70, -480, 62], [905, 285, 420, 74], [893, 108, 560, 60], [548, 448, -240, 50], [410, 190, -300, 40], [175, 420, 190, 50]]
export function height(x, y) {
  let h = 1010 + 60 * Math.sin(x / 210) - y * 0.12
  for (const p of peaks) h += p.amp * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * p.s ** 2)) * 0.98
  for (const [x0, y0, amp, r] of shelves) h += amp * Math.exp(-((x - x0) ** 2 + (y - y0) ** 2) / (2 * r * r))
  h += 42 * Math.sin(x / 31 + y / 47) + 34 * Math.sin(x / 58 - y / 26) + 20 * Math.sin((x + y) / 17)
  // Ridges fan out from each summit.
  for (const p of peaks) {
    const d = Math.hypot(x - p.x, y - p.y), a = Math.atan2(y - p.y, x - p.x)
    h += p.amp * 0.13 * Math.cos(5 * a + p.x) * Math.exp(-(((d - p.s) / (p.s * 0.6)) ** 2))
  }
  return h
}
/** Sample a quadratic trail with a little wander. */
export function trace(a, b, bend = 0, n = 28) {
  const mx = (a.x + b.x) / 2 - (b.y - a.y) * bend, my = (a.y + b.y) / 2 + (b.x - a.x) * bend
  const pts = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, w = Math.sin(t * Math.PI) * 5
    pts.push({
      x: u * u * a.x + 2 * u * t * mx + t * t * b.x + w * Math.sin(t * 19 + a.x),
      y: u * u * a.y + 2 * u * t * my + t * t * b.y + w * Math.cos(t * 16 + b.y),
    })
  }
  return pts
}
export function measure(points) {
  let km = 0, up = 0, down = 0
  const profile = points.map((p) => Math.round(height(p.x, p.y)))
  for (let i = 1; i < points.length; i++) {
    km += (Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y) * METRES * 1.12) / 1000
    const d = profile[i] - profile[i - 1]
    if (d > 0) up += d; else down -= d
  }
  return { km: Math.round(km * 10) / 10, up: Math.round(up / 10) * 10, down: Math.round(down / 10) * 10, profile }
}
/** Marching squares over any field. `pad` closes shapes at the sheet edge so they can be filled. */
export function contour(field, level, step = 8, pad = false) {
  const o = pad ? 1 : 0
  const cols = Math.ceil(W / step) + 2 * o, rows = Math.ceil(H / step) + 2 * o
  const grid = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) =>
    pad && (!i || !j || i === cols || j === rows) ? level - 1e-3 : field((i - o) * step, (j - o) * step)))
  const mix = (a, b) => (level - a) / (b - a)
  const segs = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const [a, b, c, d] = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]]
    const e = []
    if (a < level !== b < level) e.push([i + mix(a, b), j])
    if (b < level !== c < level) e.push([i + 1, j + mix(b, c)])
    if (d < level !== c < level) e.push([i + mix(d, c), j + 1])
    if (a < level !== d < level) e.push([i, j + mix(a, d)])
    for (let k = 0; k + 1 < e.length; k += 2) segs.push([e[k], e[k + 1]])
  }
  const key = (p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)
  const ends = new Map()
  segs.forEach((s, i) => s.forEach((p) => ends.set(key(p), [...(ends.get(key(p)) || []), i])))
  const used = new Set(), lines = []
  const walk = (line, p) => {
    for (;;) {
      const next = (ends.get(key(p)) || []).find((i) => !used.has(i))
      if (next === undefined) return line
      used.add(next)
      const [q, r] = segs[next]
      p = key(q) === key(p) ? r : q
      line.push(p)
    }
  }
  segs.forEach((s, i) => {
    if (used.has(i)) return
    used.add(i)
    const back = walk([s[0]], s[0]).slice(1).reverse()
    lines.push([...back, ...walk([s[0], s[1]], s[1])])
  })
  return lines.filter((l) => l.length > 5).map((l) => l.map(([x, y]) => [(x - o) * step, (y - o) * step]))
}
export const toPath = (lines) => lines.map((l) => 'M' + l.map(([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)).join('L')).join('')
