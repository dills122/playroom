// Positions are centers in design pixels. Boxes store half-extents.
const clamp = (v, min, max) => Math.max(min, Math.min(v, max))
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
function box(id, x, y, w, h, angle = 0, locked = false) {
  const a = (angle * Math.PI) / 180,
    c = Math.abs(Math.cos(a)),
    s = Math.abs(Math.sin(a))
  return { id, x, y, w: (w * c + h * s) / 2, h: (w * s + h * c) / 2, locked }
}
// The label is axis-aligned after measuring its rotation. Clip each polygon
// edge to its open interior; this also catches a thin spur with no corner inside.
// If no edge crosses, the center's even/odd parity handles full containment.
function polygonHit(zone, b, gap) {
  const w = b.w + gap,
    h = b.h + gap
  if (Math.abs(zone.x - b.x) >= zone.w + w || Math.abs(zone.y - b.y) >= zone.h + h) return false
  let inside = false,
    a = zone.points[zone.points.length - 1]
  for (const p of zone.points) {
    const dx = p.x - a.x,
      dy = p.y - a.y
    if (a.y > b.y !== p.y > b.y && b.x < a.x + ((b.y - a.y) * dx) / dy) inside = !inside
    // Separating axes for a segment and a rectangle: x, y and the edge normal.
    if (
      Math.max(a.x, p.x) > b.x - w &&
      Math.min(a.x, p.x) < b.x + w &&
      Math.max(a.y, p.y) > b.y - h &&
      Math.min(a.y, p.y) < b.y + h &&
      Math.abs((b.x - a.x) * dy - (b.y - a.y) * dx) < w * Math.abs(dy) + h * Math.abs(dx)
    )
      return true
    a = p
  }
  return inside
}
function hit(a, b, gap) {
  if ((a.socket && b.id === 'art') || (b.socket && a.id === 'art')) return false
  if (a.points || b.points) return a.points ? polygonHit(a, b, gap) : polygonHit(b, a, gap)
  // Enlarge the label by the gap and check the point nearest the ellipse center.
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
    if (!a.points && outside(a, w, h, gap)) conflicts.push([a.id, 'edge'])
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
      ys = [clamp(b.y, top, bottom)],
      candidates = []
    for (const other of fixed) {
      const dx = b.w + other.w + gap + 0.25,
        dy = b.h + other.h + gap + 0.25
      if (Math.abs(b.x - other.x) > dx + budget || Math.abs(b.y - other.y) > dy + budget) continue
      xs.push(other.x - dx, other.x + dx)
      ys.push(other.y - dy, other.y + dy)
      // Try translating along each edge normal in either direction. These are
      // pairs, so a highly detailed outline doesn't create a quadratic x/y grid.
      if (other.points && polygonHit(other, b, gap)) {
        let a = other.points[other.points.length - 1]
        for (const p of other.points) {
          const nx = a.y - p.y,
            ny = p.x - a.x,
            norm = nx * nx + ny * ny
          if (norm) {
            const projection = (b.x - a.x) * nx + (b.y - a.y) * ny
            const radius = (b.w + gap + 0.25) * Math.abs(nx) + (b.h + gap + 0.25) * Math.abs(ny)
            for (const sign of [-1, 1]) {
              const t = (sign * radius - projection) / norm
              candidates.push([b.x + t * nx, b.y + t * ny])
            }
          }
          a = p
        }
      }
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
    function consider(x, y) {
      const candidate = { ...b, x, y }
      const d = distance(candidate, b)
      if (d > budget || d >= cost || outside(candidate, w, h, gap)) return
      if (fixed.some((o) => hit(candidate, o, gap))) return
      best = candidate
      cost = d
    }
    for (const x of xs) for (const y of ys) consider(x, y)
    for (const [x, y] of candidates) consider(x, y)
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

// Project the measured boxes onto the local tangent. Share the remaining
// path length equally between neighbours, including the seam of a closed loop.
// A fixed iteration count keeps layout independent of resize history.
function spaceLabels(path, sizes, closed, reverse, offset) {
  const length = path.getTotalLength()
  if (!length || sizes.length < 2) return
  const gaps = closed ? sizes.length : sizes.length - 1
  const direction = reverse ? -1 : 1
  const at = (s) => {
    const t = (reverse ? length : 0) + direction * s + (length * offset) / 100
    return path.getPointAtLength(closed ? ((t % length) + length) % length : clamp(t, 0, length))
  }
  let centers = sizes.map((_, i) => (i * length) / gaps)
  const tangent = (s) => {
    const a = at(s - 1),
      b = at(s + 1)
    return Math.atan2(b.y - a.y, b.x - a.x)
  }
  for (let pass = 0; pass < 3; pass++) {
    const radii = centers.map((c, i) => {
      const a = tangent(c)
      return (Math.abs(Math.cos(a)) * sizes[i].width + Math.abs(Math.sin(a)) * sizes[i].height) / 2
    })
    const widths = radii.slice(0, gaps).map((r, i) => r + radii[(i + 1) % sizes.length])
    const total = widths.reduce((a, b) => a + b, 0)
    const extra = Math.max(0, length - total) / gaps
    const scale = total > length ? length / total : 1
    for (let i = 1; i < centers.length; i++)
      centers[i] = centers[i - 1] + widths[i - 1] * scale + extra
  }
  return { points: centers.map(at), angles: centers.map((c) => (tangent(c) * 180) / Math.PI) }
}

// Keep artwork, crop and socket transforms in design pixels until the final paint.
// The safe rectangle and sockets are in the uncut illustration's coordinate space.
export function artwork(s, w, h, ratio, sizes, gap = 0) {
  const { ax = 50, ay = 50, artSize = 42, crop } = s
  const x = (w * ax) / 100,
    y = (h * ay) / 100,
    fw = (w * artSize) / 100
  const fh = crop ? (h * crop.height) / 100 : fw / ratio
  const [fx, fy] = crop?.focus || [50, 50]
  let [l, t, r, b] = crop?.safe || [fx, fy, fx, fy]
  // A cropped axis is at least as large as its frame, so converting label
  // extents at frame size is conservative at every allowed zoom level.
  if (crop)
    s.links?.forEach(({ socket }, i) => {
      if (!socket) return
      const pad = (k, n) => (sizes ? ((sizes[i][k] / 2 + gap) * 100) / n : 0)
      const u = pad('width', fw),
        v = pad('height', fh)
      l = Math.max(0, Math.min(l, socket[0] - u))
      t = Math.max(0, Math.min(t, socket[1] - v))
      r = Math.min(100, Math.max(r, socket[0] + u))
      b = Math.min(100, Math.max(b, socket[1] + v))
    })
  const target = (crop?.fit === 'contain' ? Math.min : Math.max)(fw, fh * ratio)
  const width = Math.min(target, (fw * 100) / (r - l), (fh * ratio * 100) / (b - t)),
    height = width / ratio
  // Constrain the pan to show the full safe area and avoid exposing empty edges.
  const axis = (frame, size, focus, a, z) => {
    const margin = (size - frame) / 2
    if (margin <= 0) return 0
    return clamp(
      size * (0.5 - focus / 100),
      Math.max(-margin, margin - (size * a) / 100),
      Math.min(margin, size * (1 - z / 100) - margin)
    )
  }
  const dx = axis(fw, width, fx, l, r),
    dy = axis(fh, height, fy, t, b)
  const mx = Math.max(0, (width - fw) / 2),
    my = Math.max(0, (height - fh) / 2)
  return {
    x: x + dx,
    y: y + dy,
    width,
    height,
    limited: width < target - 0.01,
    visible: { x, y, width: Math.min(fw, width), height: Math.min(fh, height) },
    clip:
      'inset(' +
      [my - dy, mx + dx, my + dy, mx - dx].map((n) => Math.max(0, n) + 'px').join(' ') +
      ')',
  }
}

// Cut a measured length out of a route, including across the seam of a ring.
// The outermost label corners need breathing space on either side of the cut.
function opening(path, range, loop, sizes, gap, reverse) {
  const length = path.getTotalLength()
  const [a, b] = range.map((n) => (length * n) / 100)
  if (!length || a === b || (!loop && a > b)) return
  const end = b < a ? b + length : b
  const at = (d) => path.getPointAtLength(loop ? (d + length) % length : clamp(d, 0, length))
  const pad = gap + Math.max(0, ...sizes.map((s) => Math.hypot(s.width, s.height) / 2))
  const start = loop ? b + pad : 0
  const left = loop ? 0 : Math.max(0, a - pad)
  const available = loop ? length - (end - a) - 2 * pad : left + Math.max(0, length - b - pad)
  const line = Array.from({ length: 49 }, (_, i) => {
    const p = at(a + ((end - a) * i) / 48)
    return (i ? 'L' : 'M') + p.x + ' ' + p.y
  }).join('')
  return {
    line,
    getTotalLength: () => Math.max(0, available),
    getPointAtLength(d) {
      if (available <= 0) return at((end + a + length) / 2)
      const u = reverse ? available - d : d
      return at(loop ? start + u : left && u <= left ? u : b + pad + u - left)
    },
  }
}

function panelPoints(panel, ix, w, h, sizes, path) {
  const width = (w * panel.width) / 100,
    height = (h * panel.height) / 100
  const linear = ['row', 'column'].includes(panel.kind)
  const points = linear
    ? ix.map((_, i) => {
        const t = (i + 0.5) / ix.length
        return panel.kind === 'row'
          ? { x: width * t, y: height / 2 }
          : { x: width / 2, y: height * t }
      })
    : trace(
        {
          cx: 50,
          cy: 50,
          rx: 35,
          ry: 35,
          turn: 0,
          start: panel.kind === 'arc' ? 180 : 0,
          span: panel.kind === 'arc' ? 180 : 360,
          uniform: true,
          ...panel,
          links: ix.map(() => ({})),
        },
        width,
        height,
        path,
        sizes && ix.map((i) => sizes[i])
      ).points
  return points.map((p) => ({ x: p.x + (w * panel.x) / 100, y: p.y + (h * panel.y) / 100 }))
}

// Keep the path editable. Offsets follow it and pins ignore subsequent path edits.
function trace(s, w, h, path, sizes, gap = 8) {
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
    points.push(...s.links.map((b) => pt(b.free || [50, 50])))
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
  let reserved = '',
    exhausted = false
  if (
    (s.reserve || (sizes && s.spacing === 'labels')) &&
    ['drawn', 'trail', 'contour', 'arc', 'orbit', 'spiral', 'ribbon', 'fan'].includes(s.kind)
  ) {
    const drawn = s.kind === 'drawn'
    const loop = s.kind === 'orbit' || s.kind === 'contour' || (drawn && s.closed)
    const cut = s.reserve && opening(path, s.reserve, loop, sizes || [], gap, drawn && s.reverse)
    if (cut) {
      reserved = cut.line
      exhausted = !cut.getTotalLength()
    }
    const spaced =
      cut && (n < 2 || !sizes || s.spacing !== 'labels' || !cut.getTotalLength())
        ? { points: sample(cut, n, false), angles: [] }
        : spaceLabels(
            cut || path,
            sizes,
            !cut && loop,
            !cut && drawn && s.reverse,
            !cut && drawn ? s.offset || 0 : 0
          )
    if (spaced) {
      points.splice(0, points.length, ...spaced.points)
      if (drawn && s.tangent) angles.splice(0, angles.length, ...spaced.angles)
    }
  }
  return {
    points,
    reserved,
    exhausted,
    angles,
    handles,
    positions: points.map((p, i) => {
      const link = s.links[i]
      return link.pin
        ? pt(link.pin)
        : { x: p.x + ((link.dx || 0) * w) / 100, y: p.y + ((link.dy || 0) * h) / 100 }
    }),
  }
}
function fitMode(width, threshold, wasSmall) {
  // Only a return from small screens gets a buffer. Never keep unusable content open.
  return width < threshold + (wasSmall ? 24 : 0)
}

// Resolve dependencies in key order, independent of the order of keyboard focus.
// Pinned links act as roots, so a pin can explicitly break an otherwise cyclic chain.
export function attach(positions, links, sizes, gap = 8, keys = links.map((_, i) => String(i))) {
  const diagnostics = [],
    attached = new Set(),
    visiting = new Set(),
    seen = new Set(),
    ids = new Map(keys.map((key, i) => [key, i]))
  const visit = (i) => {
    const { pin, relative } = links[i]
    if (pin || links[i].socket || links[i].panel || !relative || seen.has(i)) return true
    const { to, side, gap: space = gap } = relative
    const fail = (code) => {
      diagnostics.push({ code, key: keys[i], to: String(to) })
      return false
    }
    if (visiting.has(i)) return fail('cycle')
    const j = Number.isInteger(to) ? to : ids.get(to)
    if (j == null || j < 0 || j >= links.length) return fail('missing-target')
    if (!['left', 'right', 'above', 'below'].includes(side) || !Number.isFinite(space) || space < 0)
      return fail('invalid-relative')
    visiting.add(i)
    if (!visit(j)) return false
    visiting.delete(i)
    seen.add(i)
    const horizontal = side === 'left' || side === 'right'
    const dimension = horizontal ? 'width' : 'height'
    const dir = side === 'left' || side === 'above' ? -1 : 1
    const extent = (sizes[i][dimension] + sizes[j][dimension]) / 2
    positions[i] = { x: positions[j].x, y: positions[j].y }
    positions[i][horizontal ? 'x' : 'y'] += dir * (extent + Math.max(gap, space))
    attached.add(j)
    attached.add(i)
    return true
  }
  for (let i = 0; i < links.length; i++) if (!visit(i)) break
  return { attached, diagnostics }
}

// Independent path groups share one menu. Restore indices before collision testing.
export function plot(s, w, h, path, sizes, gap, keys, art) {
  const points = [],
    positions = [],
    angles = [],
    lines = []
  let handles = [],
    reserved = ''
  const diagnostics = []
  const groups = s.groups || []
  for (let id = 0; id <= groups.length; id++) {
    const ix = s.links
      .map((l, i) => i)
      .filter((i) => !s.links[i].socket && !s.links[i].panel && (s.links[i].group || 0) === id)
    const piece = trace(
      {
        ...s,
        ...(id ? { reserve: undefined, ...groups[id - 1] } : {}),
        links: ix.map((i) => s.links[i]),
      },
      w,
      h,
      path,
      sizes && ix.map((i) => sizes[i]),
      gap
    )
    if (ix.length) reserved += piece.reserved
    if (ix.length && piece.exhausted) diagnostics.push({ code: 'no-path-space' })
    if (!id) handles = piece.handles
    if (ix.length) lines.push(path.getAttribute('d'))
    ix.forEach((i, j) => {
      points[i] = piece.points[j]
      positions[i] = piece.positions[j]
      angles[i] = piece.angles[j] || 0
    })
  }
  const panels = new Map()
  s.links.forEach(({ socket, panel }, i) => {
    if (!socket && !panel) return
    angles[i] = 0
    if (socket && art) {
      points[i] = positions[i] = {
        x: art.x + art.width * (socket[0] / 100 - 0.5),
        y: art.y + art.height * (socket[1] / 100 - 0.5),
      }
    } else if (panel && s.panels?.[panel - 1]) {
      if (!panels.has(panel)) panels.set(panel, [])
      panels.get(panel).push(i)
    } else {
      points[i] = positions[i] = { x: w / 2, y: h / 2 }
      diagnostics.push({
        code: socket ? 'missing-art' : 'missing-panel',
        key: keys?.[i] ?? String(i),
      })
    }
  })
  for (const [id, ix] of panels) {
    const p = s.panels[id - 1],
      local = panelPoints(p, ix, w, h, sizes, path)
    ix.forEach((i, j) => {
      points[i] = local[j]
      positions[i] = {
        x: local[j].x + ((s.links[i].dx || 0) * w * p.width) / 10000,
        y: local[j].y + ((s.links[i].dy || 0) * h * p.height) / 10000,
      }
    })
  }
  path.setAttribute('d', lines.join(' '))
  const relations = sizes
    ? attach(positions, s.links, sizes, gap, keys)
    : { attached: new Set(), diagnostics: [] }
  relations.diagnostics.push(...diagnostics)
  s.links.forEach((l, i) => {
    if (l.panel || l.socket) relations.attached.add(i)
  })
  return { points, positions, handles, angles, reserved, ...relations }
}
export function obstacles(zones = [], w, h) {
  return zones.map(({ x, y, width, height, oval, points }, i) => {
    const id = 'zone' + i
    if (points != null) {
      if (
        !Array.isArray(points) ||
        points.length < 3 ||
        points.length > 256 ||
        !points.every(
          (p) =>
            Array.isArray(p) &&
            p.length === 2 &&
            p.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)
        )
      )
        return { ...box(id, w / 2, h / 2, w, h, 0, true), zone: true, invalid: true }
      const corners = points.map(([u, v]) => ({ x: (u * w) / 100, y: (v * h) / 100 }))
      const xs = corners.map((p) => p.x),
        ys = corners.map((p) => p.y)
      const l = Math.min(...xs),
        r = Math.max(...xs),
        t = Math.min(...ys),
        b = Math.max(...ys)
      return {
        ...box(id, (l + r) / 2, (t + b) / 2, r - l, b - t, 0, true),
        zone: true,
        points: corners,
      }
    }
    return {
      ...box(id, (w * x) / 100, (h * y) / 100, (w * width) / 100, (h * height) / 100, 0, true),
      oval,
      zone: true,
    }
  })
}
export { box, inspect, settle, clamp, fitMode }
