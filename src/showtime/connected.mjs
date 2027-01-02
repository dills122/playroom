// Connected illustrations. Everything resolves in drawing units before the viewport fit.
import { visibleSigns } from './visible.mjs'
import { partners } from './partners.mjs'
import { observeViewport } from './resize.mjs'
import { plot } from './geometry.mjs'
const ns = 'http://www.w3.org/2000/svg'
const svgEl = (name) => document.createElementNS(ns, name)
const cap = (v, min, max) => Math.max(min, Math.min(max, v))
const fields =
  'x y width height dx dy angle scaleX scaleY radius padding start span sag turn bend stroke fx fy tx ty'.split(
    ' '
  )
const shapes = ['box', 'circle', 'ellipse', 'polygon', 'path']
const types = ['control', 'art', 'group', 'joint', 'connector', 'track']
const modes = ['straight', 'curve', 'elbow', 'cable', 'stem']
const isTarget = (l) => l.type === 'control' || (l.type === 'art' && l.interactive === true)
const validKey = (k) => typeof k === 'string' && /^[a-z][\w-]{0,63}$/i.test(k)
const number = (v) => Number.isFinite(v) && Math.abs(v) <= 50000
const pair = (a) => Array.isArray(a) && a.length === 2 && a.every(number)
function check(ok, what) {
  if (!ok) throw new TypeError('Invalid connected project: ' + what)
}
export function validateConnected(p) {
  check(p?.format === 'playroom-connected' && p.version === 1 && p.wide, 'format')
  check(
    typeof p.title === 'string' &&
      typeof p.parameter === 'string' &&
      number(p.value) &&
      p.value >= 0 &&
      p.value <= 100,
    'parameter'
  )
  for (const frame of [p.wide, ...(p.tall ? [p.tall] : [])]) {
    check(
      [frame.width, frame.height].every((v) => number(v) && v >= 1 && v <= 8192) &&
        Array.isArray(frame.layers) &&
        frame.layers.length <= 250,
      'frame'
    )
    const by = new Map()
    for (const l of frame.layers) {
      check(
        validKey(l?.key) &&
          !by.has(l.key) &&
          types.includes(l.type) &&
          typeof l.label === 'string' &&
          l.label.trim(),
        'layer ' + l?.key
      )
      by.set(l.key, l)
      for (const k of ['matrix', 'space', 'center', 'bounds', 'hit', 'outline', 'd', 'ends'])
        check(!(k in l), l.key + ' reserved property')
      if (l.track) check(['control', 'art', 'joint'].includes(l.type), l.key + ' track')
      if (l.curve) check(l.type === 'track' && l.kind === 'trail', l.key + ' curve')
      if (l.svg || l.decoration)
        check(!/<!/i.test((l.svg || '') + (l.decoration || '')), l.key + ' drawing')
      for (const k of ['fontSize', 'captionX', 'captionY'])
        if (l[k] != null) check(number(l[k]), l.key + ' caption')
      for (const k of [
        'hidden',
        'interactive',
        'obstacle',
        'locked',
        'mirrorX',
        'mirrorY',
        'bare',
        'readout',
        'upright',
        'accent',
        'branch',
      ])
        if (l[k] != null) check(typeof l[k] === 'boolean', l.key + ' ' + k)
      for (const k of fields) if (l[k] != null) check(number(l[k]), l.key + ' ' + k)
      for (const [k, r] of Object.entries(l.bind || {}))
        check(fields.includes(k) && pair(r), l.key + ' binding')
      for (const k of ['width', 'height', 'scaleX', 'scaleY'])
        check(
          [l[k] ?? 1, ...(l.bind?.[k] || [])].every(
            (v) => v > 0 && v <= (k.startsWith('scale') ? 10 : 16384)
          ),
          l.key + ' size'
        )
      for (const k of ['svg', 'decoration', 'caption', 'path', 'dash'])
        if (l[k] != null) check(typeof l[k] === 'string' && l[k].length <= 500000, l.key + ' ' + k)
      if (l.discovery != null) check(validKey(l.discovery), l.key + ' discovery')
      for (const k of ['badge', 'description', 'destination', 'action'])
        if (l[k] != null) check(typeof l[k] === 'string' && l[k].length <= 2048, l.key + ' ' + k)
      if (l.allowOverlap != null)
        check(
          Array.isArray(l.allowOverlap) && l.allowOverlap.every(validKey),
          l.key + ' overlap keys'
        )
      if (l.image != null)
        check(
          l.type === 'art' &&
            typeof l.image === 'string' &&
            l.image.length <= 2000000 &&
            /^data:image\/(?:png|jpeg|webp);base64,[a-zA-Z0-9+/]+={0,2}$/.test(l.image),
          l.key + ' embedded image'
        )
      if (l.shape) check(shapes.includes(l.shape), l.key + ' shape')
      if (l.shape === 'polygon')
        check(
          Array.isArray(l.points) && l.points.length >= 3 && l.points.every(pair),
          l.key + ' polygon'
        )
      if (l.shape === 'path') check(/^M[\d\s.,a-z+-]+$/i.test(l.path || ''), l.key + ' path')
      if (l.type === 'track') {
        check(['orbit', 'arc', 'trail'].includes(l.kind), l.key + ' track')
        if (l.kind === 'trail')
          check(
            l.curve?.length === 4 && Array.isArray(l.curve) && l.curve.every(pair),
            l.key + ' curve'
          )
      }
      if (l.type === 'connector') {
        check(
          modes.includes(l.kind) && [l.from, l.to].every((k) => k === '$selected' || validKey(k)),
          l.key + ' connector'
        )
        for (const k of ['fromPort', 'toPort']) if (l[k]) check(pair(l[k]), l.key + ' port')
      }
    }
    for (const l of by.values()) {
      let node = l
      for (let i = 0; node.parent; i++) {
        node = by.get(node.parent)
        check(node?.type === 'group' && i < 12, l.key + ' parent or cycle')
      }
      if (l.follow != null) {
        const anchor = by.get(l.follow)
        check(
          l.type === 'art' &&
            !l.track &&
            anchor &&
            ['control', 'art', 'joint'].includes(anchor.type) &&
            anchor !== l &&
            !anchor.follow &&
            anchor.parent === l.parent,
          l.key + ' attachment'
        )
      }
      if (l.track)
        check(
          by.get(l.track)?.type === 'track' && by.get(l.track).parent === l.parent,
          l.key + ' track parent'
        )
    }
  }
  return p
}
function evaluated(l, value) {
  const a = {
    x: 0,
    y: 0,
    width: 80,
    height: 80,
    dx: 0,
    dy: 0,
    angle: 0,
    scaleX: 1,
    scaleY: 1,
    padding: 0,
    ...l,
  }
  for (const [key, [lo, hi]] of Object.entries(l.bind || {}))
    a[key] = lo + ((hi - lo) * value) / 100
  return a
}
function route(a, b, l) {
  const { x, y } = a,
    u = b.x,
    v = b.y,
    m = l.bend ?? 0.5
  let d = 'M' + x + ' ' + y
  switch (l.kind) {
    case 'curve':
      return (
        d +
        'C' +
        x +
        ' ' +
        (y + (v - y) * m) +
        ' ' +
        u +
        ' ' +
        (v + (y - v) * m) +
        ' ' +
        u +
        ' ' +
        v
      )
    case 'elbow':
      return d + 'H' + (x + (u - x) * m) + 'V' + v + 'H' + u
    case 'stem':
      return d + 'Q' + x + ' ' + (y + (v - y) * m) + ' ' + u + ' ' + v
    case 'cable':
      return d + 'Q' + (x + u) / 2 + ' ' + ((y + v) / 2 + (l.sag ?? 80)) + ' ' + u + ' ' + v
    default:
      return d + 'L' + u + ' ' + v
  }
}
function outline(l) {
  const w = l.width,
    h = l.height
  if (l.shape === 'path') return l.path
  if (l.shape === 'polygon')
    return 'M' + l.points.map(([x, y]) => [(x * w) / 100, (y * h) / 100].join(' ')).join('L') + 'Z'
  if (l.shape === 'circle' || l.shape === 'ellipse') {
    const x = l.shape === 'circle' ? Math.min(w, h) / 2 : w / 2,
      y = l.shape === 'circle' ? x : h / 2
    return `M${w / 2 - x} ${h / 2}a${x} ${y} 0 1 0 ${2 * x} 0a${x} ${y} 0 1 0 ${-2 * x} 0`
  }
  const r = cap(l.radius ?? 12, 0, Math.min(w, h) / 2)
  return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${
    h - r
  }V${r}Q0 0 ${r} 0Z`
}
// Keep untransformed samples across animation frames, never live SVG nodes.
const outlines = new Map()
function boundary(l) {
  if (l.shape === 'polygon')
    return l.points.map(([x, y]) =>
      l.hit.transformPoint({ x: (x / 100 - 0.5) * l.width, y: (y / 100 - 0.5) * l.height })
    )
  let points = outlines.get(l.outline)
  if (!points) {
    const path = svgEl('path')
    path.setAttribute('d', l.outline)
    const length = path.getTotalLength()
    points = Array.from({ length: 32 }, (_, i) => path.getPointAtLength((i * length) / 32))
    if (l.outline.length < 4096) {
      if (outlines.size >= 128) outlines.delete(outlines.keys().next().value)
      outlines.set(l.outline, points)
    }
  }
  return points.map((p) => l.hit.transformPoint({ x: p.x - l.width / 2, y: p.y - l.height / 2 }))
}
// Separating axes on sampled outlines. Concave silhouettes report conservative bounds.
function overlaps(a, b) {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i],
        q = poly[(i + 1) % poly.length]
      const length = Math.hypot(q.x - p.x, q.y - p.y)
      if (length < 1e-6) continue
      const project = (t) => ((t.x - p.x) * (q.y - p.y) - (t.y - p.y) * (q.x - p.x)) / length
      const x = a.map(project),
        y = b.map(project)
      if (Math.max(...x) <= Math.min(...y) + 1e-6 || Math.max(...y) <= Math.min(...x) + 1e-6)
        return false
    }
  }
  return true
}
function conflicts(a, b, dx = 0, dy = 0) {
  if (
    a.key === b.key ||
    a.allowOverlap?.includes(b.key) ||
    b.allowOverlap?.includes(a.key) ||
    a.box.left + dx >= b.box.right ||
    a.box.right + dx <= b.box.left ||
    a.box.top + dy >= b.box.bottom ||
    a.box.bottom + dy <= b.box.top
  )
    return false
  return overlaps(
    dx || dy ? a.bounds.map((p) => ({ x: p.x + dx, y: p.y + dy })) : a.bounds,
    b.bounds
  )
}
export function resolveConnected(frame, value, selected, scale = 1, obstacles = []) {
  const { width: w, height: h } = frame,
    layers = frame.layers.map((l) => evaluated(l, cap(value, 0, 100)))
  const extra = typeof obstacles === 'function' ? obstacles(frame, value) : obstacles
  const external = new Set()
  for (const obstacle of extra) {
    check(validKey(obstacle.key) && !layers.some((l) => l.key === obstacle.key), 'obstacle key')
    external.add(obstacle.key)
    layers.push(
      evaluated(
        { label: obstacle.key, ...obstacle, type: 'art', obstacle: true, interactive: false },
        cap(value, 0, 100)
      )
    )
  }
  const by = new Map(layers.map((l) => [l.key, l])),
    issues = []
  const issue = (code, ...keys) => issues.push({ code, keys })
  const identity = new DOMMatrix()
  function parent(l) {
    if (!l.parent) return identity
    const g = by.get(l.parent)
    if (!g.matrix) {
      const m = parent(g)
      g.hidden ||= by.get(g.parent)?.hidden
      g.matrix = m
        .translate(g.x + g.dx, g.y + g.dy)
        .rotate(g.angle)
        .scale(g.scaleX * (g.mirrorX ? -1 : 1), g.scaleY * (g.mirrorY ? -1 : 1))
        .translate(-g.x, -g.y)
    }
    return g.matrix
  }
  for (const l of layers) {
    l.space = parent(l)
    l.hidden ||= by.get(l.parent)?.hidden
  }
  // Attachments share their anchor's local space. Resolve them after tracks
  // so a caption can follow a moving stop without becoming another stop.
  for (const l of layers) if (l.follow) l.hidden ||= by.get(l.follow)?.hidden
  const visible = layers.filter((l) => !l.hidden)
  for (const t of layers.filter((l) => l.type === 'track')) {
    const stops = layers.filter((l) => l.track === t.key)
    const path = svgEl('path')
    const curve = t.curve?.map(([x, y], i) => [
      (100 * x) / w,
      (100 * (y + (i === 1 || i === 2 ? t.sag || 0 : 0))) / h,
    ])
    const { positions } = plot(
      {
        kind: t.kind,
        curve,
        cx: (t.x * 100) / w,
        cy: (t.y * 100) / h,
        rx: (50 * t.width) / w,
        ry: (50 * t.height) / h,
        start: t.start ?? -90,
        span: t.span ?? 360,
        turn: t.turn || 0,
        links: stops.map(() => ({})),
      },
      w,
      h,
      path
    )
    t.d = path.getAttribute('d')
    stops.forEach((s, i) => {
      s.x += positions[i].x + t.dx
      s.y += positions[i].y + t.dy
    })
    t.matrix = t.space.translate(t.dx, t.dy)
  }
  for (const l of visible) {
    if (!l.follow) continue
    const anchor = by.get(l.follow)
    l.x += anchor.x + anchor.dx
    l.y += anchor.y + anchor.dy
  }
  const controls = visible.filter(isTarget)
  const reserved = visible.filter((l) => l.type === 'art' && l.obstacle && !isTarget(l))
  const active = controls.find((l) => l.key === selected)
  for (const l of visible) {
    if (l.type === 'connector') continue
    const center = l.space.transformPoint({ x: l.x + l.dx, y: l.y + l.dy })
    l.center = center
    l.matrix ??= (
      l.upright ? identity.translate(center.x, center.y) : l.space.translate(l.x + l.dx, l.y + l.dy)
    )
      .rotate(l.angle)
      .scale(l.scaleX * (l.mirrorX ? -1 : 1), l.scaleY * (l.mirrorY ? -1 : 1))
    if (isTarget(l) || (l.type === 'art' && l.obstacle)) {
      l.outline = outline(l)
      l.hit = l.matrix.scale(
        1 + (2 * Math.max(0, l.padding)) / l.width,
        1 + (2 * Math.max(0, l.padding)) / l.height
      )
      l.bounds = boundary(l)
      if (
        isTarget(l) &&
        l.bounds.some((p) => p.x < -0.1 || p.y < -0.1 || p.x > w + 0.1 || p.y > h + 0.1)
      )
        issue('outside', l.key)
      const xs = l.bounds.map((p) => p.x),
        ys = l.bounds.map((p) => p.y)
      l.box = {
        left: Math.min(...xs),
        top: Math.min(...ys),
        right: Math.max(...xs),
        bottom: Math.max(...ys),
      }
      l.targetSize = Math.min(
        l.width * Math.hypot(l.hit.a, l.hit.b),
        l.height * Math.hypot(l.hit.c, l.hit.d),
        l.box.right - l.box.left,
        l.box.bottom - l.box.top
      )
      if (isTarget(l) && l.targetSize * scale < 43.99) issue('under-44px', l.key)
    }
  }
  for (const [i, a] of controls.entries()) {
    for (let j = 0; j < i; j++)
      if (conflicts(a, controls[j])) issue('overlap', a.key, controls[j].key)
    for (const b of reserved) if (conflicts(a, b)) issue('obstructed', a.key, b.key)
  }
  const endpoint = (key, port = [50, 50], dx = 0, dy = 0) => {
    const node = key === '$selected' ? active : by.get(key)
    if (!node?.center || node.hidden || node.type === 'connector') return
    if (['group', 'track'].includes(node.type))
      return { x: node.center.x + dx, y: node.center.y + dy }
    return node.matrix.transformPoint({
      x: (port[0] / 100 - 0.5) * node.width + dx,
      y: (port[1] / 100 - 0.5) * node.height + dy,
    })
  }
  for (const l of visible)
    if (l.type === 'connector') {
      const a = endpoint(l.from, l.fromPort, l.fx, l.fy),
        b = endpoint(l.to, l.toPort, l.tx, l.ty)
      if (!a || !b) {
        if (!active && [l.from, l.to].includes('$selected')) continue
        issue('missing-endpoint', l.key, !a ? l.from : l.to)
        continue
      }
      l.ends = [a, b]
      l.d = route(a, b, l)
      if (Math.hypot(a.x - b.x, a.y - b.y) < 0.01) issue('zero-length', l.key)
      if ([a, b].some((p) => p.x < 0 || p.y < 0 || p.x > w || p.y > h))
        issue('connector-outside', l.key)
    }
  const lit = new Set([active?.key])
  for (let i = 0; i < visible.length; i++) {
    const n = lit.size
    for (const l of visible)
      if (l.type === 'connector' && l.d && l.branch && lit.has(l.to)) lit.add(l.from)
    if (n === lit.size) break
  }
  for (const l of visible)
    l.active =
      l.key === active?.key || (l.type === 'connector' && (lit.has(l.to) || l.from === active?.key))
  return {
    width: w,
    height: h,
    value: cap(value, 0, 100),
    layers: external.size ? visible.filter((l) => !external.has(l.key)) : visible,
    controls,
    obstacles: reserved,
    issues,
    selected: active?.key,
  }
}

// Copy only drawing primitives. Never insert imported markup, CSS or references.
const tags = new Set('g path rect line circle ellipse polygon polyline text'.split(' '))
const attrs = new Set(
  'transform d points x y x1 x2 y1 y2 width height cx cy rx ry r stroke-width stroke-dasharray stroke-linecap stroke-linejoin fill-rule font-weight font-size font-family text-anchor opacity'.split(
    ' '
  )
)
function artwork(source) {
  const doc = new DOMParser().parseFromString(
    '<svg xmlns="' + ns + '">' + source + '</svg>',
    'image/svg+xml'
  )
  function copy(node, depth) {
    if (depth > 30 || !tags.has(node.tagName)) return []
    const el = svgEl(node.tagName)
    for (const { name, value } of node.attributes) {
      if (
        attrs.has(name) ||
        (['stroke', 'fill', 'color'].includes(name) &&
          /^(?:[a-z]+|#[a-f0-9]{3,8}|var\(--(?:blue|ink|tint|face)\))$/i.test(value))
      )
        el.setAttribute(name, value)
    }
    if (node.tagName === 'text') el.textContent = node.textContent
    else el.append(...Array.from(node.children).flatMap((c) => copy(c, depth + 1)))
    return [el]
  }
  return Array.from(doc.documentElement.children).flatMap((c) => copy(c, 0))
}
const place = (el, m) => {
  el.style.transform = m.toString()
}
function pathNode(svg, d, cls) {
  const path = svgEl('path')
  path.setAttribute('d', d)
  path.setAttribute('class', cls)
  svg.append(path)
  return path
}
function fitText(text, width) {
  if (text.getComputedTextLength() > width) {
    text.setAttribute('lengthAdjust', 'spacingAndGlyphs')
    text.setAttribute('textLength', Math.max(1, width))
  }
}
function diagnose(report, width, debug, previous) {
  const active = new Set()
  const scale = width / report.width
  for (const { code, keys } of report.issues) {
    const identity = JSON.stringify([report.variant, code, keys])
    active.add(identity)
    if (previous?.has(identity)) continue
    const [key] = keys
    const control = report.controls.find(c => c.key === key)
    const label = control?.label || key
    const advice = {
      'under-44px': 'Enlarge the ' + Math.floor((control?.targetSize || 0) * scale) + 'px target to at least 44px.',
      outside: 'Move the control inside the drawing.',
      overlap: 'Move it away from ' + keys[1] + '.',
      obstructed: 'Move it clear of the obstacle ' + keys[1] + '.',
      'missing-endpoint': 'Restore the missing endpoint ' + keys[1] + '.',
      'connector-outside': 'Move the connector inside the drawing.',
      'zero-length': 'Separate the two connector endpoints.',
    }
    const message = '[Playroom] ' + label + ' (' + report.variant + ', ' + width + 'px) — ' + advice[code]
    if (typeof debug === 'function') debug(message, { code, key, keys: [...keys], width, variant: report.variant })
    else console.warn(message)
  }
  return active
}
export function connected(root, project, options = {}) {
  validateConnected(project)
  const canvas = document.createElement('div')
  canvas.className = 'pr-drawing'
  root.classList.add('pr-connected')
  root.replaceChildren(canvas)
  let value = project.value,
    selected = project.selected,
    report,
    frame,
    dead = false
  const originalRatio = root.style.aspectRatio
  const nodes = new Map()
  function press(key, opener, event) {
    const node = nodes.get(key)
    if (dead || !node?.button || node.button.disabled) return
    const context = {
      opener,
      source: opener === node.button ? 'drawing' : 'directory',
      method: !event.isTrusted ? 'programmatic' : event.pointerType ||
        (event.detail === 0 ? 'keyboard' : 'mouse'),
      variant: report.variant,
    }
    const fresh = key !== report.selected
    select(key)
    // Selection can synchronously replace the layer or destroy the board.
    if (nodes.get(key) !== node || report.selected !== key) return
    options.activate?.(key, report.controls.find((c) => c.key === key), context)
    options[Symbol.for('playroom.pick')]?.(fresh ? 'new' : 'again', report)
  }
  const paired = options.directory || options.hints || options.attachments
    ? partners(root, options, nodes, press) : null
  let measuredWidth, pendingResize, stopResize, diagnostics
  const media = options.tallWhen && root.ownerDocument.defaultView?.matchMedia(options.tallWhen)
  function activeFrame(width) {
    const tall = options.variant ? options.variant === 'tall'
      : media ? media.matches : width < (options.breakpoint ?? 620)
    return project.tall && tall ? project.tall : project.wide
  }
  function resize() {
    if (dead) return
    const width = root.clientWidth
    if (width !== measuredWidth || activeFrame(width) !== frame) refresh()
  }
  function refresh() {
    if (dead) return
    const width = root.clientWidth
    const count = report?.controls.length
    measuredWidth = width
    frame = activeFrame(width)
    const scale = width / frame.width
    report = resolveConnected(frame, value, selected, scale, options.obstacles)
    if (selected && !report.selected && report.controls.length) {
      selected = report.controls[0].key
      report = resolveConnected(frame, value, selected, scale, options.obstacles)
    }
    report.variant = frame === project.tall ? 'tall' : 'wide'
    report.fallbackReasons = report.issues.filter((i) =>
      ['under-44px', 'overlap', 'obstructed', 'outside'].includes(i.code)
    )
    const fallback = options.mode !== 'presentation' && report.fallbackReasons.length > 0
    report.fallback = fallback
    let resized = count !== report.controls.length
    const focus = canvas.contains(document.activeElement) ? document.activeElement.dataset.key : null
    root.toggleAttribute('data-directory', fallback)
    paired?.prepare(report)
    root.setAttribute('data-arranged', '')
    root.style.aspectRatio = fallback ? 'auto' : frame.width + ' / ' + frame.height
    Object.assign(canvas.style, {
      width: frame.width + 'px',
      height: frame.height + 'px',
      transform: 'scale(' + scale + ')',
    })
    const used = new Set()
    let index = 0
    for (const l of report.layers) {
      if (l.type === 'group' || l.type === 'joint' || (l.type === 'connector' && !l.d)) continue
      used.add(l.key)
      let node = nodes.get(l.key)
      const button = isTarget(l)
      const key = l.key
      const command = button && paired?.command(key)
      const link = command?.localName === 'a'
      if (!node || !!node.button !== button || node.kind !== l.type || (button && link !== node.link)) {
        node?.remove()
        node = document.createElement('div')
        node.className = 'pr-drawing-layer'
        node.dataset.layer = l.key
        node.kind = l.type
        const svg = svgEl('svg')
        svg.setAttribute('aria-hidden', 'true')
        // Decorators can place markers on either side of the generated control.
        node.drawing = svg
        node.append(svg)
        if (button) {
          node.link = link
          const b = document.createElement(link ? 'a' : 'button')
          b.dataset.key = key
          b.className = 'pr-hit'
          if (!link) {
            b.type = 'button'
            b.onclick = (event) => {
              if (nodes.get(key) !== node) return
              const item = paired?.command(key)
              if (item) item.click()
              else press(key, b, event)
            }
          }
          node.button = b
          node.append(b)
        }
        nodes.set(l.key, node)
      }
      if (canvas.children[index] !== node) canvas.insertBefore(node, canvas.children[index] || null)
      index++
      const svg = node.drawing
      node.toggleAttribute('data-active', !!l.active)
      if (l.d) {
        place(node, l.matrix || new DOMMatrix())
        const path = svg.firstChild || pathNode(svg, l.d, 'pr-thread')
        path.setAttribute('d', l.d)
        path.setAttribute('stroke-width', l.stroke ?? 3)
        path.setAttribute('stroke-dasharray', l.dash || 'none')
        path.style.stroke = l.accent ? 'var(--blue)' : ''
        if (l.decoration) {
          if (node.art !== l.decoration) {
            node.art = l.decoration
            const g = svgEl('g')
            g.append(...artwork(l.decoration))
            svg.replaceChildren(path, g)
          }
          const p = path.getPointAtLength(path.getTotalLength() * 0.54)
          svg.lastChild.setAttribute('transform', `translate(${p.x} ${p.y})`)
        } else if (svg.lastChild !== path) {
          svg.replaceChildren(path)
          node.art = null
        }
        if (l.stroke === 0) node.style.visibility = 'hidden'
        else node.style.visibility = ''
        continue
      }
      const { width: w, height: h } = l
      Object.assign(node.style, { width: w + 'px', height: h + 'px' })
      place(node, l.matrix.translate(-w / 2, -h / 2))
      const caption = l.readout
        ? report.controls.find((c) => c.key === selected)?.label || l.label
        : l.caption ?? (l.type === 'control' && !l.svg ? l.label : '')
      node.toggleAttribute('data-picture', button && l.type === 'art')
      const badge = button ? l.badge : ''
      const badgeSize = badge ? Math.min(h * 0.55, w * 0.32, 36) : 0
      const signature = [
        l.svg,
        l.image,
        badge,
        l.outline,
        l.bare,
        w,
        h,
        caption,
        l.fontSize,
        l.captionX,
        l.captionY,
        l.readout,
      ]
      if (!node.signature || signature.some((v, i) => v !== node.signature[i])) {
        node.signature = signature
        svg.replaceChildren()
        if (l.type === 'control' && !l.bare) pathNode(svg, l.outline, 'pr-face')
        if (l.image) {
          const img = svgEl('image')
          img.setAttribute('href', l.image)
          img.setAttribute('width', w)
          img.setAttribute('height', h)
          svg.append(img)
        }
        if (l.svg) svg.append(...artwork(l.svg))
        if (caption) {
          const text = svgEl('text')
          const cx = badge
            ? cap(l.captionX ?? (w - badgeSize) / 2, (w - badgeSize) * 0.33, (w - badgeSize) * 0.67)
            : l.captionX ?? w / 2
          text.setAttribute('x', cx)
          text.setAttribute('y', l.captionY ?? h / 2)
          text.setAttribute('text-anchor', 'middle')
          text.setAttribute('dominant-baseline', 'central')
          // Offset captions leave a gutter for a pictogram. Preserve it when
          // an author replaces the short starter label with a longer room name.
          const available = Math.max(1, 2 * Math.min(cx, w - badgeSize - cx))
          text.setAttribute(
            'font-size',
            Math.min(l.fontSize || 24, (available * 1.68) / Math.max(1, caption.length))
          )
          text.setAttribute('class', l.readout ? 'pr-readout' : 'pr-caption')
          text.textContent = caption
          svg.append(text)
          if (badge || l.captionX != null) fitText(text, available - 6)
        }
        if (badge) {
          const x = w - badgeSize * 0.65,
            y = l.type === 'art' ? badgeSize * 0.65 : h / 2
          const disc = svgEl('circle'),
            mark = svgEl('text')
          disc.setAttribute('cx', x)
          disc.setAttribute('cy', y)
          disc.setAttribute('r', badgeSize / 2)
          disc.setAttribute('class', 'pr-badge')
          mark.setAttribute('x', x)
          mark.setAttribute('y', y)
          mark.setAttribute('font-size', badgeSize * 0.68)
          mark.setAttribute('text-anchor', 'middle')
          mark.setAttribute('dominant-baseline', 'central')
          mark.setAttribute('class', 'pr-badge-label')
          mark.textContent = badge
          svg.append(disc, mark)
          fitText(mark, badgeSize * 0.85)
        }
        if (button || l.obstacle) pathNode(svg, l.outline, button ? 'pr-hit-ring' : 'pr-reserve')
      }
      if (button) {
        const b = node.button
        // offsetWidth ignores the drawing's scale, padding and layer transforms.
        // The directory uses ordinary, untransformed button boxes instead.
        const size = fallback ? null : l.targetSize * scale
        const target = Symbol.for('playroom.targetSize')
        if (b[target]?.size !== size) resized = true
        // Fit probes can temporarily narrow a parent. Project widths within
        // this frame only. A different frame has a different aspect ratio.
        b[target] = {
          size,
          measure() {
            const trial = root.clientWidth
            if (trial === width) return size
            return !fallback && activeFrame(trial) === frame ? l.targetSize * trial / frame.width : 0
          },
        }
        b.setAttribute('aria-label', l.label)
        if (command) {
          b.removeAttribute('aria-pressed')
          if (!link) b.disabled = command.matches(':disabled')
          const attrs = link ? ['href', 'target', 'rel', 'download'] : ['aria-haspopup', 'aria-controls']
          for (const attr of attrs) {
            if (command.hasAttribute(attr)) b.setAttribute(attr, command.getAttribute(attr))
            else b.removeAttribute(attr)
          }
        } else {
          if (options.directory?.mode === 'commands') {
            b.removeAttribute('aria-haspopup')
            b.removeAttribute('aria-controls')
            b.disabled = false
          }
          b.setAttribute('aria-pressed', String(!!l.active))
        }
        for (const [name, v] of [
          ['aria-description', l.description],
          ['data-destination', l.destination],
        ]) {
          if (v) b.setAttribute(name, v)
          else b.removeAttribute(name)
        }
        b.textContent = l.label
        b.style.clipPath = 'path("' + l.outline + '")'
        b.style.transform =
          'scale(' +
          (1 + (2 * Math.max(0, l.padding)) / w) +
          ',' +
          (1 + (2 * Math.max(0, l.padding)) / h) +
          ')'
        if (!link) options.decorate?.(b, l)
      }
    }
    for (const [key, node] of nodes)
      if (!used.has(key)) {
        node.remove()
        nodes.delete(key)
      }
    if (focus && !(fallback && paired?.handoff(focus)))
      (
        nodes.get(focus)?.button ||
        nodes.get(selected)?.button ||
        canvas.querySelector('.pr-hit')
      )?.focus({ preventScroll: true })
    paired?.place(report, overlaps)
    if (options.debug && width) diagnostics = diagnose(report, width, options.debug, diagnostics)
    if (resized) root.dispatchEvent(new CustomEvent('pr:layout', { detail: report }))
    options.change?.(report)
  }
  function select(key) {
    selected = key
    refresh()
  }
  // Switching frames or entering the directory changes the observed height.
  // Only width affects layout. Defer writes until after resize delivery.
  const observer = new ResizeObserver(() => {
    if (dead || pendingResize != null || root.clientWidth === measuredWidth) return
    pendingResize = requestAnimationFrame(() => {
      pendingResize = null
      if (root.clientWidth !== measuredWidth) refresh()
    })
  })
  canvas.addEventListener('pr:measure', resize)
  function destroy() {
    if (dead) return
    dead = true
    canvas.removeEventListener('pr:measure', resize)
    observer.disconnect()
    stopResize?.()
    if (media) media.removeEventListener('change', resize)
    if (pendingResize != null) cancelAnimationFrame(pendingResize)
    paired?.destroy()
    canvas.remove()
    nodes.clear()
    root.classList.remove('pr-connected')
    root.removeAttribute('data-arranged')
    root.removeAttribute('data-directory')
    root.style.aspectRatio = originalRatio
  }
  try {
    refresh()
    observer.observe(root)
    stopResize = observeViewport(root, resize)
    if (media) media.addEventListener('change', resize)
  } catch (error) {
    destroy()
    throw error
  }
  return {
    get report() {
      return report
    },
    set(v) {
      if (Number.isFinite(v)) value = cap(v, 0, 100)
      refresh()
    },
    select(key) {
      select(key)
      options[Symbol.for('playroom.pick')]?.('code', report)
    },
    refresh,
    update(next, variant = options.variant) {
      validateConnected(next)
      project = next
      value = next.value
      selected = next.selected
      options = { ...options, variant }
      refresh()
    },
    destroy,
  }
}

// Drawing coordinates are independent of the preview's CSS zoom.
export function screenToScene(root, frame, clientX, clientY) {
  const r = root.getBoundingClientRect()
  check(r.width > 0 && r.height > 0, 'empty drawing')
  return new DOMPoint(
    ((clientX - r.left) * frame.width) / r.width,
    ((clientY - r.top) * frame.height) / r.height
  )
}

// Return a fresh source layer. A drag in scene units must follow the inverse
// parent transform and preserve the full motion of a bound offset.
export function moveLayer(layer, resolved, dx, dy) {
  check(layer.key === resolved.key && Number.isFinite(dx) && Number.isFinite(dy), 'move')
  if (layer.locked) return layer
  const delta = resolved.space.inverse().transformPoint({ x: dx, y: dy, w: 0 })
  const next = { ...layer }
  for (const [k, d] of [
    ['dx', delta.x],
    ['dy', delta.y],
  ]) {
    const shift = Math.round(d * 1e6) / 1e6
    if (layer.bind?.[k]) next.bind = { ...next.bind, [k]: layer.bind[k].map((n) => n + shift) }
    else next[k] = (layer[k] || 0) + shift
  }
  return next
}

export function compareFrames(project) {
  const targets = frame => visibleSigns(frame).map(l => l.key)
  validateConnected(project)
  const wide = targets(project.wide),
    tall = targets(project.tall || project.wide)
  return {
    wideOnly: wide.filter((k) => !tall.includes(k)),
    tallOnly: tall.filter((k) => !wide.includes(k)),
    shared: wide.filter((k) => tall.includes(k)),
  }
}

export function inspectRange(frame, { step = 1, selected, scale = 1, obstacles } = {}) {
  check(Number.isInteger(step) && step >= 1 && step <= 100, 'range step')
  const samples = [],
    issues = new Map()
  for (let value = 0; ; value = Math.min(100, value + step)) {
    const report = resolveConnected(frame, value, selected, scale, obstacles)
    samples.push(report)
    for (const issue of report.issues) {
      const id = JSON.stringify(issue)
      if (!issues.has(id)) issues.set(id, { ...issue, values: [] })
      issues.get(id).values.push(value)
    }
    if (value === 100) break
  }
  return { samples, issues: [...issues.values()] }
}

// Search by distance from the original position. A single local move must work
// even if the parent rotates or changes scale at other parameter values.
export function findFreeSpace(input, key, { step = 4, rings = 32 } = {}) {
  check(
    Number.isFinite(step) && step > 0 && Number.isInteger(rings) && rings >= 0 && rings <= 100,
    'search grid'
  )
  const reports = Array.isArray(input) ? input : [input]
  const frames = reports.map((r) => {
    const all = r.controls.concat(r.obstacles)
    return { r, a: all.find((l) => l.key === key), all }
  })
  if (!frames.length || frames.some((f) => !f.a || f.a.locked)) return null
  const origin = frames[0].a
  const inverse = origin.space.inverse()
  // Try the affected positions first so a late collision rejects a candidate early.
  frames.sort(
    (a, b) =>
      Number(b.r.issues.some((i) => i.keys.includes(key) && i.code !== 'under-44px')) -
      Number(a.r.issues.some((i) => i.keys.includes(key) && i.code !== 'under-44px'))
  )
  function fits(dx, dy) {
    const local = inverse.transformPoint({ x: dx, y: dy, w: 0 })
    return frames.every(({ r, a, all }) => {
      const { x, y } = a.space.transformPoint(local)
      return (
        a.box.left + x >= 0 &&
        a.box.top + y >= 0 &&
        a.box.right + x <= r.width &&
        a.box.bottom + y <= r.height &&
        !all.some((b) => conflicts(a, b, x, y))
      )
    })
  }
  if (fits(0, 0)) return { dx: 0, dy: 0 }
  const grid = []
  for (let i = -rings; i <= rings; i++)
    for (let j = -rings; j <= rings; j++) if (i || j) grid.push([i * step, j * step])
  grid.sort(([a, b], [c, d]) => a * a + b * b - c * c - d * d)
  for (const [dx, dy] of grid) if (fits(dx, dy)) return { dx, dy }
  return null
}

// Keep compareFrames' original shape. Semantic parity is a separate, opt-in
// check because the host may intentionally give each arrangement its own copy.
export function auditFrames(project, { destinations } = {}) {
  const result = compareFrames(project)
  const allowed = destinations == null ? null : new Set(destinations)
  const shared = new Set(result.shared)
  const changes = [],
    missing = [],
    order = {}
  for (const variant of ['wide', 'tall']) {
    const layers = (project[variant] || project.wide).layers
    const visible = layers.filter(
      (l) => shared.has(l.key) || result[variant + 'Only'].includes(l.key)
    )
    order[variant] = visible.filter((l) => shared.has(l.key)).map((l) => l.key)
    for (const l of visible) {
      if (allowed && l.destination && !allowed.has(l.destination) && project[variant])
        missing.push({ variant, key: l.key, destination: l.destination })
      if (variant === 'wide' && shared.has(l.key)) {
        const other = (project.tall || project.wide).layers.find((n) => n.key === l.key)
        const fields = ['label', 'action', 'destination', 'discovery'].filter(
          (k) => (l[k] || '') !== (other[k] || '')
        )
        if (fields.length) changes.push({ key: l.key, fields })
      }
    }
  }
  return {
    ...result,
    changes,
    missing,
    order,
    orderChanged: order.wide.join() !== order.tall.join(),
  }
}

// Copy only explicitly chosen fields. Geometry, bindings and layer order
// belong to the target frame. Incompatible attachments fail atomically.
export function copyLayerFields(project, from, key, fields) {
  validateConnected(project)
  check(project.tall && ['wide', 'tall'].includes(from) && Array.isArray(fields), 'copy')
  const to = from === 'wide' ? 'tall' : 'wide'
  const source = project[from].layers.find((l) => l.key === key)
  const target = project[to].layers.find((l) => l.key === key)
  check(source && target && source.type === target.type, 'matching layers')
  const next = { ...target }
  for (let node = target; node; node = project[to].layers.find((l) => l.key === node.parent))
    check(!node.locked, 'locked ' + node.key)
  for (const field of fields) {
    check(
      [
        'label',
        'action',
        'destination',
        'discovery',
        'description',
        'badge',
        'caption',
        'follow',
        'track',
        'parent',
      ].includes(field),
      'copy field'
    )
    if (field === 'label' && target.caption === target.label) next.caption = source.label
    if (source[field] === undefined) delete next[field]
    else next[field] = source[field]
  }
  return validateConnected({
    ...project,
    [to]: { ...project[to], layers: project[to].layers.map((l) => (l === target ? next : l)) },
  })
}
