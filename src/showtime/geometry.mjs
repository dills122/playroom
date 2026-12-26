// Positions are centers in design pixels. Boxes store half-extents.
const clamp = (v, min, max) => Math.max(min, Math.min(v, max))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
function box(id, x, y, w, h, angle = 0, locked = false) {
  const a = (angle * Math.PI) / 180,
    c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a))
  return { id, x, y, w: (w * c + h * s) / 2, h: (w * s + h * c) / 2, locked }
}
// A single oval can protect the face of a picture. Enlarge the label by the
// gap, then test the point on it nearest the ellipse center in normalized space.
function hit(a, b, gap) {
  if (a.oval || b.oval) {
    const [o, r] = a.oval ? [a, b] : [b, a]
    const dx = Math.max(0, Math.abs(r.x - o.x) - r.w - gap) / o.w
    const dy = Math.max(0, Math.abs(r.y - o.y) - r.h - gap) / o.h
    return dx * dx + dy * dy < 1
  }
  return Math.abs(a.x - b.x) < a.w + b.w + gap && Math.abs(a.y - b.y) < a.h + b.h + gap
}
function outside(b, w, h, gap) {
  return b.x < b.w + gap || b.y < b.h + gap || b.x > w - b.w - gap || b.y > h - b.h - gap
}
function inspect(boxes, w, h, gap = 8) {
  const conflicts = []
  boxes.forEach((a, i) => {
    if (outside(a, w, h, gap)) conflicts.push([a.id, 'edge'])
    for (const b of boxes.slice(0, i))
      if (!(a.zone && b.zone) && hit(a, b, gap)) conflicts.push([a.id, b.id])
  })
  return conflicts
}
// Try the nearest edge or neighbor boundary in a small, deterministic set.
// A pin never moves. Every candidate is measured from the original input.
function settle(boxes, w, h, gap = 8, budget = 32) {
  const fixed = boxes.filter((b) => b.locked),
    result = boxes.slice()
  const invalid = new Set(inspect(boxes, w, h, gap).flat())
  for (const b of boxes) if (!b.locked && !invalid.has(b.id)) fixed.push(b)
  const pending = boxes.filter((b) => !b.locked && invalid.has(b.id))
  for (const b of pending) {
    const left = b.w + gap + 0.25,
      right = w - left,
      top = b.h + gap + 0.25,
      bottom = h - top
    if (left > right || top > bottom) {
      fixed.push(b)
      continue
    }
    const xs = [clamp(b.x, left, right)],
      ys = [clamp(b.y, top, bottom)]
    for (const other of fixed) {
      const dx = b.w + other.w + gap + 0.25,
        dy = b.h + other.h + gap + 0.25
      if (Math.abs(b.x - other.x) > dx + budget || Math.abs(b.y - other.y) > dy + budget) continue
      xs.push(other.x - dx, other.x + dx)
      ys.push(other.y - dy, other.y + dy)
      if (other.oval) {
        const vx = b.x - other.x,
          vy = b.y - other.y
        const hx = b.w + gap + 0.25,
          hy = b.h + gap + 0.25
        const x = Math.max(0, Math.abs(vx) - hx) / other.w,
          y = Math.max(0, Math.abs(vy) - hy) / other.h
        const edge = (delta, pad, r, k) => (Math.sign(delta) || 1) * (pad + r * k)
        xs.push(other.x + edge(vx, hx, other.w, Math.sqrt(Math.max(0, 1 - y * y))))
        ys.push(other.y + edge(vy, hy, other.h, Math.sqrt(Math.max(0, 1 - x * x))))
        const len = Math.hypot(x, y)
        if (len) {
          xs.push(other.x + edge(vx, hx, other.w, x / len))
          ys.push(other.y + edge(vy, hy, other.h, y / len))
        }
      }
    }
    let best = b,
      cost = Infinity
    for (const x of xs)
      for (const y of ys) {
        const candidate = { ...b, x, y }
        const d = distance(candidate, b)
        if (d > budget || d >= cost || outside(candidate, w, h, gap)) continue
        if (fixed.some((o) => hit(candidate, o, gap))) continue
        best = candidate
        cost = d
      }
    result[boxes.indexOf(b)] = best
    fixed.push(best)
  }
  const moves = result.map((b, i) => distance(b, boxes[i]))
  return { boxes: result, moves, conflicts: inspect(result, w, h, gap) }
}
function sample(path, count, closed) {
  const length = path.getTotalLength()
  return Array.from({ length: count }, (_, i) => {
    const p = path.getPointAtLength(length * (count === 1 ? 0.5 : i / (closed ? count : count - 1)))
    return { x: p.x, y: p.y }
  })
}
// Keep the path editable. Offsets follow it and pins ignore subsequent path edits.
function trace(s, w, h, path) {
  const pt = ([x, y]) => ({ x: (x * w) / 100, y: (y * h) / 100 })
  const xy = (p) => p.x + ' ' + p.y
  const n = s.links.length
  const start = (s.start * Math.PI) / 180
  const points = [],
    turn = (s.turn * Math.PI) / 180
  const skew = (x, y) => ({
    x: (w * s.cx) / 100 + x * Math.cos(turn) - y * Math.sin(turn),
    y: (h * s.cy) / 100 + y * Math.cos(turn) + x * Math.sin(turn),
  })
  const rx = (w * s.rx) / 100,
    ry = (h * s.ry) / 100
  let d = '',
    handles = []
  const angles = []
  if (s.kind === 'drawn' && s.nodes?.length >= 2) {
    handles = s.nodes.map(pt)
    d = 'M' + xy(handles[0])
    let i = 1
    for (; i < handles.length; i++) {
      if (s.pen && i + 2 < handles.length) {
        d +=
          ' C' +
          handles
            .slice(i, i + 3)
            .map(xy)
            .join(' ')
        i += 2
      } else d += ' L' + xy(handles[i])
    }
    if (s.closed) d += ' Z'
    path.setAttribute('d', d)
    const length = path.getTotalLength()
    for (let j = 0; j < n; j++) {
      let t = n === 1 ? 0.5 : j / (s.closed ? n : n - 1)
      t = (s.reverse ? 1 - t : t) + (s.offset || 0) / 100
      t = s.closed ? ((t % 1) + 1) % 1 : clamp(t, 0, 1)
      const at = length * t
      points.push(path.getPointAtLength(at))
      if (s.tangent) {
        const a = path.getPointAtLength(Math.max(0, at - 1)),
          b = path.getPointAtLength(Math.min(length, at + 1))
        angles[j] = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + (s.reverse ? 180 : 0)
      }
    }
  } else if (s.kind === 'trail') {
    handles = s.curve.map(pt)
    d = 'M' + xy(handles[0]) + ' C' + handles.slice(1).map(xy).join(' ')
    path.setAttribute('d', d)
    points.push(...sample(path, n, false))
  } else if (s.kind === 'contour') {
    handles = s.curve.map(pt)
    d = 'M' + handles.map(xy).join(' L') + ' Z'
    path.setAttribute('d', d)
    points.push(...sample(path, n, true))
  } else if (
    ['spiral', 'fan', 'constellation', 'scatter', 'clusters', 'perspective', 'ribbon'].includes(
      s.kind
    )
  ) {
    const phase = start,
      spread = (s.span * Math.PI) / 180
    // Seeded per index, so moving a slider never rerolls the scatter.
    const wave = (t) => skew(rx * (2 * t - 1), ry * Math.sin(phase + t * spread) * 0.72)
    const rand = (k) => {
      const a = Math.sin((k + 1) * 47.7) * 8452
      return a - Math.floor(a)
    }
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1),
        a = phase + t * spread,
        side = i % 2 ? 1 : -1
      const row = Math.floor(i / 3),
        depth = row / Math.max(1, Math.ceil(n / 3) - 1)
      const angle = phase + (2 * Math.PI * Math.floor(i / 2)) / Math.ceil(n / 2)
      const p =
        s.kind === 'spiral'
          ? skew(
              rx * (0.28 + 0.72 * t) * Math.cos(2 * a - phase),
              ry * (0.28 + 0.72 * t) * Math.sin(2 * a - phase)
            )
          : s.kind === 'fan'
          ? skew(rx * Math.sin(a), ry * (0.65 - Math.cos(a)))
          : s.kind === 'constellation'
          ? skew(rx * (2 * t - 1), ry * side * (0.4 + 0.52 * rand(i)))
          : s.kind === 'scatter'
          ? skew(rx * (2 * rand(i) - 1), ry * (2 * rand(i + 32) - 1))
          : s.kind === 'clusters'
          ? skew(rx * (side * 0.68 + 0.35 * Math.cos(angle)), ry * 0.68 * Math.sin(angle))
          : s.kind === 'perspective'
          ? skew(rx * ((i % 3) - 1) * (0.62 + depth * 0.38), ry * (2 * depth - 1))
          : wave(t)
      points.push(p)
    }
    if (s.kind !== 'scatter' && points.length) d = 'M' + points.map(xy).join(' L')
  } else if (s.kind === 'wings') {
    for (const side of [-1, 1]) {
      const size = side === -1 ? Math.ceil(n / 2) : Math.floor(n / 2)
      const wing = (t) =>
        skew(side * rx * (1 - (s.bend / 100) * Math.pow(2 * t - 1, 2)), (2 * t - 1) * ry)
      for (let i = 0; i <= 40; i++) d += (i ? 'L' : 'M') + xy(wing(i / 40))
      for (let i = 0; i < size; i++) points.push(wing(size === 1 ? 0.5 : i / (size - 1)))
    }
  } else if (s.kind === 'free') {
    points.push(...s.links.map((b) => pt(b.free)))
  } else {
    const span = (s.span * Math.PI) / 180
    const orbit = (t) => skew(rx * Math.cos(start + t * span), ry * Math.sin(start + t * span))
    for (let i = 0; i <= 160; i++) d += (i ? 'L' : 'M') + xy(orbit(i / 160))
    path.setAttribute('d', d)
    const loop = s.kind === 'orbit'
    if (s.uniform) points.push(...sample(path, n, loop))
    else for (let i = 0; i < n; i++) points.push(orbit(n === 1 ? 0 : i / (loop ? n : n - 1)))
  }
  path.setAttribute('d', d)
  return {
    points,
    angles,
    handles,
    positions: points.map((p, i) => {
      const link = s.links[i]
      return link.pin ? pt(link.pin) : { x: p.x + (link.dx * w) / 100, y: p.y + (link.dy * h) / 100 }
    }),
  }
}
function fitMode(width, threshold, wasSmall) {
  // Only a return from small screens gets a buffer. Never keep unusable content open.
  return width < threshold + (wasSmall ? 24 : 0)
}

// Independent path groups share one menu. Restore indices before collision testing.
export function plot(s, w, h, path) {
  const points = [],
    positions = [],
    angles = [],
    lines = []
  let handles = []
  const groups = s.groups || []
  for (let id = 0; id <= groups.length; id++) {
    const ix = s.links.map((l, i) => i).filter((i) => (s.links[i].group || 0) === id)
    const piece = trace(
      { ...s, ...(id ? groups[id - 1] : {}), links: ix.map((i) => s.links[i]) },
      w,
      h,
      path
    )
    if (!id) handles = piece.handles
    if (ix.length) lines.push(path.getAttribute('d'))
    ix.forEach((i, j) => {
      points[i] = piece.points[j]
      positions[i] = piece.positions[j]
      angles[i] = piece.angles[j] || 0
    })
  }
  path.setAttribute('d', lines.join(' '))
  return { points, positions, handles, angles }
}
export function obstacles(zones = [], w, h) {
  return zones.map(({ x, y, width, height, oval }, i) => ({
    ...box('zone' + i, (w * x) / 100, (h * y) / 100, (w * width) / 100, (h * height) / 100, 0, true),
    oval,
    zone: true,
  }))
}
export { box, inspect, settle, clamp, fitMode }
