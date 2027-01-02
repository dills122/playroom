import { fitScreen } from './screen.mjs'
import { observeViewport } from './resize.mjs'
import {
  box,
  inspect,
  settle,
  plot,
  fitMode,
  obstacles,
  attach,
  clamp,
  artwork,
} from './geometry.mjs'
export { fitScreen }

const mix = (a, b, t) => a + (b - a) * t
// Take the short way around the dial when the tangent crosses north.
const turn = (a, b, t) => a + (((((b - a + 180) % 360) + 360) % 360) - 180) * t

function blend(a, b, t, compact, gap) {
  const s = { ...(compact ? a : b) }
  for (const k of ['ratio', 'ax', 'ay', 'artSize', 'protect']) s[k] = mix(a[k], b[k], t)
  if (a.crop && b.crop) {
    s.crop = { ...s.crop, height: mix(a.crop.height, b.crop.height, t) }
    for (const k of ['safe', 'focus'])
      if (a.crop[k] && b.crop[k]) s.crop[k] = a.crop[k].map((v, i) => mix(v, b.crop[k][i], t))
  }
  // Match protection shapes by layer index. A polygon's outline can change
  // continuously as long as the two drawings have corresponding corners.
  s.zones = s.zones?.map((zone, i) => {
    const left = a.zones?.[i],
      right = b.zones?.[i]
    if (!left || !right) return zone
    if (left.points || right.points) {
      if (!left.points || left.points.length !== right.points?.length) return zone
      return {
        points: left.points.map((p, j) => p.map((n, k) => mix(n, right.points[j][k], t))),
      }
    }
    return {
      ...zone,
      x: mix(left.x, right.x, t),
      y: mix(left.y, right.y, t),
      width: mix(left.width, right.width, t),
      height: mix(left.height, right.height, t),
    }
  })
  s.links = s.links.map((entry, i) => {
    const first = a.links[i],
      last = b.links[i]
    const link = { ...entry, pin: first.pin || last.pin }
    if (first.tilt != null || last.tilt != null)
      link.tilt = turn(first.tilt || 0, last.tilt || 0, t)
    if (first.socket && last.socket)
      link.socket = first.socket.map((v, j) => mix(v, last.socket[j], t))
    const start = first.relative,
      end = last.relative
    link.relative =
      start && end && start.to === end.to && start.side === end.side
        ? { ...start, gap: mix(start.gap ?? gap, end.gap ?? gap, t) }
        : null
    return link
  })
  return s
}

// Blend the plotted centers rather than the shape parameters. A spiral can
// open into a fan and a freehand mobile layout can lead into a desktop orbit.
function interpolate(a, b, t) {
  return {
    positions: a.positions.map((p, i) => ({
      x: mix(p.x, b.positions[i].x, t),
      y: mix(p.y, b.positions[i].y, t),
    })),
    angles: a.angles.map((v, i) => turn(v, b.angles[i], t)),
    diagnostics: [...a.diagnostics, ...b.diagnostics],
  }
}

// Share the viewport and fluid rules between server markup and the live layout.
function selectFrame(options, width, vw, vh, small = false) {
  const { threshold = 520, wide = {}, phone } = options
  let compact = fitMode(width, threshold, small)
  const selected = options.variants?.find(
    (v) =>
      vw >= (v.minWidth ?? 0) &&
      vw <= (v.maxWidth ?? Infinity) &&
      vh >= (v.minHeight ?? 0) &&
      vh <= (v.maxHeight ?? Infinity)
  )
  const diagnostics = []
  let fluid = null
  if (!selected && options.fluid) {
    const { from, to } = options.fluid === true ? { from: 360, to: 840 } : options.fluid
    if (phone && Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to > from) {
      fluid = clamp((width - from) / (to - from), 0, 1)
      if (fluid === 0 || fluid === 1) compact = fluid === 0
    } else diagnostics.push({ code: phone ? 'invalid-range' : 'missing-phone' })
  }
  const blending = fluid > 0 && fluid < 1
  const config = selected
    ? { ...(selected.inherit === 'phone' ? phone : wide), ...selected.layout }
    : compact && phone
      ? phone
      : wide
  const list = config.dock || (compact && !selected && !phone)
  return { compact, selected, diagnostics, fluid, blending, config, list }
}

// CSS aspect-ratio, before measuring actual controls and artwork.
export function directionRatio(options, width, viewport = options.viewport || {}) {
  if (!Number.isFinite(width) || width <= 0) return
  const { config, list, blending, fluid } = selectFrame(
    options,
    width,
    viewport.width ?? width,
    viewport.height ?? Infinity
  )
  if (list) return
  const ratio = blending
    ? mix(options.phone.ratio ?? 165, options.wide?.ratio ?? 165, fluid)
    : config.ratio ?? 165
  if (Number.isFinite(ratio) && ratio > 0) return ratio / 100
}

// Report the final unresolved conflict, not the positions before settling or
// docking. A changing width is evidence, not a new warning on every pixel.
function diagnose(debug, previous, report, layouts, width, center, collision) {
  const { keys, reason, variant, diagnostics } = report
  const active = new Set()
  function warn(code, message, extra = {}) {
    const related = extra.keys || [extra.key, extra.to].filter((k) => k != null)
    const id = JSON.stringify([variant, code, related, extra.edge])
    if (active.has(id)) return
    active.add(id)
    if (previous?.has(id)) return
    const text = `Playroom.direction: ${message} (${variant}, ${width}px)`
    if (debug === true) console.warn(text)
    else debug(text, { code, variant, width, keys: related, ...extra })
  }
  const unknown = new Set()
  for (const layout of layouts) {
    if (layout.links && !Array.isArray(layout.links)) {
      for (const key of Object.keys(layout.links)) if (!keys.includes(key)) unknown.add(key)
    }
  }
  if (unknown.size && reason !== 'empty') {
    const missing = [...unknown]
    warn(
      'unknown-key',
      'Unknown layout keys: ' + missing.join(', ') + '. Check data-key on visible anchors.',
      { key: missing[0], keys: missing }
    )
  }
  if (collision) {
    const { boxes, w, h, gap } = collision
    const [id, other] = report.conflicts.find(([, b]) => b === 'edge') || report.conflicts[0]
    const name = (i) => (typeof i === 'number' ? keys[i] : i)
    const key = name(id)
    if (reason === 'edge') {
      const b = boxes.find((box) => box.id === id)
      const excess = [b.w - b.x, b.x + b.w - w, b.h - b.y, b.y + b.h - h]
      const worst = Math.max(...excess)
      const edge = ['left', 'right', 'top', 'bottom'][excess.indexOf(worst)]
      if (2 * (b.w + gap) > w || 2 * (b.h + gap) > h) {
        warn(
          reason,
          `"${key}" cannot fit with a ${gap}px gap. Enlarge the board or allow the label to wrap.`,
          { key, edge }
        )
      } else {
        const inset = Math.ceil(worst + gap)
        warn(
          reason,
          `Move "${key}" at least ${inset}px in from the ${edge} edge to allow a ${gap}px gap.`,
          { key, edge, inset }
        )
      }
    } else {
      const to = name(other)
      warn(reason, `Separate "${key}" and "${to}" to leave a ${gap}px gap.`, { key, to })
    }
  } else if (reason === 'image') {
    const images = center ? [...center.querySelectorAll('img')] : []
    if (images.every((img) => img.complete))
      warn(
        reason,
        images.some((img) => !img.naturalWidth)
          ? 'The center image failed to load. Check its source.'
          : 'Check the center artwork, crop and socket coordinates.'
      )
  } else if (reason === 'duplicate') {
    const key = keys.find((key, i) => keys.indexOf(key) !== i)
    warn(reason, `Each .pr-anchor needs a unique data-key. Repeated "${key}".`, { key })
  } else if (reason === 'relative' && diagnostics.some((d) => d.code === 'missing-target')) {
    for (const { code, key, to } of diagnostics)
      if (code === 'missing-target')
        warn(
          code,
          `Unknown target ${to} for ${key}. Check relative.to against data-key.`,
          { key, to }
        )
  } else {
    const advice = {
      empty: 'No visible .pr-anchor children found. Add one directly inside the board.',
      group: 'Choose an existing group number, or 0 for the main path.',
      panel: 'Check panel bounds and one-based panel numbers.',
      path: 'Check the reserved section and leave enough path for the labels.',
      relative: 'Check attachment sides and remove circular references.',
      zone: 'Define each protected polygon with at least three points between 0 and 100.',
    }
    if (advice[reason]) warn(reason, advice[reason])
  }
  return active
}

// Opt in per frame. No editor, timers or graphics are needed in the page.
export function direction(root, options = {}) {
  const { gap = 8, budget = 0, wide = {}, phone, change, debug } = options
  const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  let small = false,
    task = 0,
    closed = false,
    signature = '',
    warnings,
    report
  const owned = new Set()
  const children = () =>
    Array.from(root.children).filter((el) => el.matches('.pr-center,.pr-anchor'))
  function prop(el, key, value) {
    owned.add(el)
    const name = '--pr-place-' + key
    if (value == null) el.style.removeProperty(name)
    else el.style.setProperty(name, value)
  }
  function clear(el) {
    el.removeAttribute('data-cropped')
    for (const k of ['x', 'y', 'tilt', 'width', 'ratio', 'height', 'image-width', 'left', 'top'])
      el.style.removeProperty('--pr-place-' + k)
  }
  function queue() {
    if (!closed && !task) task = requestAnimationFrame(refresh)
  }
  const sizes = new WeakMap()
  const observer = new ResizeObserver((entries) => {
    for (const e of entries) {
      const value = e.contentRect.width + ':' + (e.target === root ? '' : e.contentRect.height)
      if (sizes.get(e.target) !== value) {
        sizes.set(e.target, value)
        queue()
      }
    }
  })
  observer.observe(root)
  const stopResize = observeViewport(root, refresh)
  const resetDock = () => {
    root.style.removeProperty('--pr-dock-height')
    root.style.removeProperty('--pr-dock-base')
    root.removeAttribute('data-partial')
    for (const el of owned) el.removeAttribute('data-docked')
  }
  const mutations = new MutationObserver(queue)
  mutations.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['src', 'hidden', 'data-key'],
  })
  root.addEventListener('load', queue, true)
  root.addEventListener('error', queue, true)
  // fitScreen probes several candidate sizes in one frame.
  root.addEventListener('pr:measure', refresh)
  document.fonts?.addEventListener('loadingdone', queue)
  function refresh(event) {
    if (closed) return
    const probe = event?.type === 'pr:measure' && event.detail?.probe
    cancelAnimationFrame(task)
    task = 0
    const nodes = children()
    for (const el of owned)
      if (el !== root && !nodes.includes(el)) {
        observer.unobserve(el)
        clear(el)
        owned.delete(el)
      }
    for (const el of nodes)
      if (!owned.has(el)) {
        owned.add(el)
        observer.observe(el)
      }
    const anchors = nodes.filter((el) => el.matches('.pr-anchor') && !el.hidden)
    const center = nodes.find((el) => el.matches('.pr-center') && !el.hidden)
    const keys = anchors.map((el, i) => el.dataset.key || String(i))
    const width = root.clientWidth
    const { width: vw = innerWidth, height: vh = innerHeight } = options.viewport || {}
    const { compact, selected, diagnostics, fluid, blending, config, list } = selectFrame(
      options,
      width,
      vw,
      vh,
      small
    )
    if (!probe) small = compact
    resetDock()
    root.toggleAttribute('data-loop', !!config.closed)
    let docked = [],
      locations = [],
      art = null
    root.toggleAttribute('data-compact', selected ? selected.inherit === 'phone' : compact)
    if (selected) root.dataset.variant = String(options.variants.indexOf(selected))
    else delete root.dataset.variant
    root.toggleAttribute('data-wrap-early', !!config.wrapEarly)
    const finish = (reason, conflicts = [], moves = [], collision) => {
      root.toggleAttribute('data-arranged', !reason)
      if (reason) root.dataset.fallback = reason
      else delete root.dataset.fallback
      report = {
        reason,
        compact: root.hasAttribute('data-compact'),
        closed: !!config.closed,
        keys,
        conflicts,
        moves,
        docked,
        locations,
        art,
        fluid,
        diagnostics,
        variant: selected?.name || (blending ? 'fluid' : compact ? 'phone' : 'wide'),
      }
      if (probe) return report
      if (debug)
        warnings = diagnose(
          debug,
          warnings,
          report,
          blending ? [phone, wide] : [config],
          width,
          center,
          collision
        )
      const next = JSON.stringify(report)
      if (next !== signature) {
        signature = next
        change?.(report)
        root.dispatchEvent(new CustomEvent('pr:layout', { detail: report }))
      }
      return report
    }
    if (!anchors.length) return finish('empty')
    if (new Set(keys).size !== keys.length) return finish('duplicate')
    if (list) return finish('width')
    if (
      center &&
      [...center.querySelectorAll('img')].some((img) => !img.complete || !img.naturalWidth)
    )
      return finish('image')
    const cs = getComputedStyle(root)
    const token = (name, def) => parseFloat(cs.getPropertyValue('--pr-' + name)) || def
    const defaults = {
      kind: root.dataset.layout || 'orbit',
      ratio: token('ratio', 1.65) * 100,
      ax: 50,
      ay: 50,
      artSize: token('hub-size', 42),
      cx: 50,
      cy: 50,
      rx: 38,
      ry: 43,
      start: 0,
      span: 360,
      turn: 0,
      bend: 8,
      protect: 100,
      curve: [
        [10, 65],
        [28, 12],
        [71, 90],
        [90, 40],
      ],
    }
    function prepare(layout) {
      const positions = layout.links || {}
      const links = keys.map((key, i) => {
        const link = Array.isArray(positions)
          ? positions[i]
          : Object.hasOwn(positions, key)
            ? positions[key]
            : null
        if (Array.isArray(link)) return { dx: 0, dy: 0, free: [link[0], link[1]], tilt: link[2] }
        return { dx: 0, dy: 0, free: [50, 50], ...link }
      })
      return { ...defaults, ...layout, links }
    }
    const frames = blending ? [prepare(phone), prepare(wide)] : [prepare(config)]
    const tuple = (p, n = 2) =>
      Array.isArray(p) && p.length === n && p.every((v) => Number.isFinite(v) && v >= 0 && v <= 100)
    for (const frame of frames) {
      const { crop, reserve, panels } = frame
      if (
        frame.links.some((l) => l.socket && !tuple(l.socket)) ||
        (crop &&
          (!Number.isFinite(crop.height) ||
            crop.height <= 0 ||
            crop.height > 100 ||
            (crop.focus && !tuple(crop.focus)) ||
            (crop.safe &&
              (!tuple(crop.safe, 4) ||
                crop.safe[0] >= crop.safe[2] ||
                crop.safe[1] >= crop.safe[3]))))
      )
        return finish('image')
      if (
        reserve &&
        (!tuple(reserve) ||
          reserve[0] === reserve[1] ||
          Math.abs(reserve[1] - reserve[0]) === 100 ||
          (reserve[0] > reserve[1] &&
            !['orbit', 'contour'].includes(frame.kind) &&
            !(frame.kind === 'drawn' && frame.closed)))
      )
        return finish('path')
      if (
        panels &&
        (!Array.isArray(panels) ||
          panels.some(
            (p) =>
              !p ||
              !tuple([p.x, p.y, p.width, p.height], 4) ||
              !p.width ||
              !p.height ||
              !['column', 'row', 'arc', 'orbit'].includes(p.kind)
          ))
      )
        return finish('panel')
      if (
        frame.links.some(
          ({ group = 0 }) =>
            !Number.isInteger(group) || group < 0 || group > (frame.groups?.length || 0)
        )
      )
        return finish('group')
      const invalid = frame.zones && obstacles(frame.zones, 1, 1).find((z) => z.invalid)
      if (invalid) {
        diagnostics.push({ code: 'invalid-polygon', key: invalid.id })
        return finish('zone')
      }
    }
    const s = blending ? blend(frames[0], frames[1], fluid, compact, gap) : frames[0]
    root.setAttribute('data-directed', '')
    root.setAttribute('data-arranged', '')
    prop(root, 'ratio', s.ratio / 100)
    if (center) {
      center.removeAttribute('data-cropped')
      prop(center, 'width', s.artSize + '%')
      prop(center, 'x', s.ax + '%')
      prop(center, 'y', s.ay + '%')
    }
    anchors.forEach((el, i) =>
      prop(el, 'tilt', s.links[i].tilt == null ? null : s.links[i].tilt + 'deg')
    )
    const rect = root.getBoundingClientRect(),
      w = parseFloat(cs.width) || rect.width,
      scale = rect.width / w || 1,
      h = rect.height / scale
    if (!w || !h) return finish('width')
    const measure = () =>
      anchors.map((el) => {
        const bounds = el.getBoundingClientRect()
        return { width: bounds.width / scale, height: bounds.height / scale }
      })
    const sizes = measure()
    const bounds = center?.getBoundingClientRect()
    const img = center?.firstElementChild
    const ratio =
      s.crop && img?.naturalWidth
        ? img.naturalWidth / img.naturalHeight
        : bounds?.height
          ? bounds.width / bounds.height
          : 0
    const picture = (f) => (ratio ? artwork(f, w, h, ratio, sizes, gap) : null)
    art = picture(s)
    if (art && s.crop) {
      // Clip inside the picture rather than expanding the page's scrollable bounds.
      const v = art.visible
      center.setAttribute('data-cropped', '')
      prop(center, 'width', v.width + 'px')
      prop(center, 'height', v.height + 'px')
      prop(center, 'image-width', art.width + 'px')
      prop(center, 'left', art.x - v.x + (v.width - art.width) / 2 + 'px')
      prop(center, 'top', art.y - v.y + (v.height - art.height) / 2 + 'px')
      if (art.limited) diagnostics.push({ code: 'crop-limited' })
    }
    const layouts = frames.map((f) =>
      plot(f, w, h, ruler, sizes, gap, keys, blending ? picture(f) : art)
    )
    const plotted = blending ? interpolate(layouts[0], layouts[1], fluid) : layouts[0]
    if (plotted.diagnostics.length) {
      diagnostics.push(...plotted.diagnostics)
      if (plotted.diagnostics.some((d) => d.code === 'no-path-space')) return finish('path')
      return finish(
        plotted.diagnostics.some((d) => d.code === 'missing-art')
          ? 'image'
          : plotted.diagnostics.some((d) => d.code === 'missing-panel')
            ? 'panel'
            : 'relative'
      )
    }
    // Reproject shared sockets after blending crops, whose scale may be constrained.
    if (blending && art)
      s.links.forEach(({ socket }, i) => {
        if (socket && frames.every((f) => f.links[i].socket)) {
          plotted.positions[i] = {
            x: art.x + art.width * (socket[0] / 100 - 0.5),
            y: art.y + art.height * (socket[1] / 100 - 0.5),
          }
        }
      })
    const fixed = obstacles(s.zones, w, h)
    if (center && s.protect) {
      const r = art?.visible || { width: bounds.width / scale, height: bounds.height / scale }
      fixed.unshift({
        ...box(
          'art',
          (w * s.ax) / 100,
          (h * s.ay) / 100,
          (r.width * s.protect) / 100,
          (r.height * s.protect) / 100,
          0,
          true
        ),
        oval: s.boundary === 'oval',
        zone: true,
      })
    }
    const rotated = plotted.angles.some(Boolean)
    if (rotated)
      anchors.forEach((el, i) => {
        if (plotted.angles[i]) prop(el, 'tilt', plotted.angles[i] + (s.links[i].tilt || 0) + 'deg')
      })
    const measured = rotated ? measure() : sizes
    const constraints =
      blending || rotated ? attach(plotted.positions, s.links, measured, gap, keys) : plotted
    const boxes = measured.map((size, i) => {
      const p = plotted.positions[i]
      return {
        ...box(
          i,
          p.x,
          p.y,
          size.width,
          size.height,
          0,
          !!s.links[i].pin ||
            constraints.attached.has(i) ||
            frames.some((f) => f.links[i].socket || f.links[i].panel)
        ),
        socket: !!s.links[i].socket,
      }
    })
    const excluded = new Set(boxes.filter((b, i) => s.links[i].dock).map((b) => b.id))
    const input = () => [...fixed, ...boxes.filter((b) => !excluded.has(b.id))]
    const raw = inspect(input(), w, h, gap)
    for (const [id, other] of raw) {
      const name = (k) => (typeof k === 'number' ? keys[k] : k)
      diagnostics.push({
        code: other === 'edge' ? 'edge' : 'overlap',
        key: name(id),
        to: name(other),
      })
    }
    let fit = settle(input(), w, h, gap, budget)
    // Move only a conflicting, unpinned control. Never move DOM nodes or change focus order.
    while (
      (s.partial ?? options.partial) &&
      fit.conflicts.length &&
      excluded.size < boxes.length - 1
    ) {
      const movable = fit.conflicts.flat().filter((i) => typeof i === 'number' && !boxes[i].locked)
      if (!movable.length) break
      excluded.add(
        movable.sort((a, b) => (s.links[a].priority || 0) - (s.links[b].priority || 0) || b - a)[0]
      )
      fit = settle(input(), w, h, gap, budget)
    }
    if (excluded.size === boxes.length) return finish('width')
    if (fit.conflicts.length)
      return finish(
        fit.conflicts.some((pair) => pair.includes('edge')) ? 'edge' : 'overlap',
        fit.conflicts,
        [],
        debug && { boxes: fit.boxes, w, h, gap }
      )
    const positionsById = new Map(fit.boxes.map((b, i) => [b.id, { ...b, move: fit.moves[i] }]))
    if (excluded.size) {
      const ordered = boxes.filter((b) => excluded.has(b.id))
      docked = ordered.map((b) => keys[b.id])
      for (const key of docked) diagnostics.push({ code: 'docked', key })
      const cols = Math.max(
        1,
        Math.min(ordered.length, Math.floor(w / (Math.max(...ordered.map((b) => b.w)) * 2 + gap)))
      )
      const cell = w / cols
      for (const b of ordered) {
        anchors[b.id].setAttribute('data-docked', '')
        prop(anchors[b.id], 'width', Math.max(1, cell - gap) + 'px')
      }
      const row = Math.max(...ordered.map((b) => anchors[b.id].offsetHeight)) + gap * 2
      ordered.forEach((b, j) =>
        positionsById.set(b.id, {
          x: ((j % cols) + 0.5) * cell,
          y: h + (Math.floor(j / cols) + 0.5) * row,
          move: 0,
        })
      )
      root.dataset.partial = ''
      root.style.setProperty('--pr-dock-base', h + 'px')
      root.style.setProperty('--pr-dock-height', Math.ceil(ordered.length / cols) * row + 'px')
      if (center) prop(center, 'y', (h * s.ay) / 100 + 'px')
    }
    locations = anchors.map((el, i) => {
      const { x, y } = positionsById.get(i)
      if (positionsById.get(i).move) diagnostics.push({ code: 'moved', key: keys[i] })
      prop(el, 'x', x + 'px')
      prop(el, 'y', y + 'px')
      return { key: keys[i], x, y }
    })
    return finish(
      '',
      raw,
      anchors.map((_, i) => positionsById.get(i).move)
    )
  }
  const controller = {
    screen: null,
    refresh,
    get report() {
      return report
    },
    destroy() {
      if (closed) return
      closed = true
      controller.screen?.destroy()
      resetDock()
      stopResize()
      cancelAnimationFrame(task)
      observer.disconnect()
      mutations.disconnect()
      root.removeEventListener('load', queue, true)
      root.removeEventListener('error', queue, true)
      root.removeEventListener('pr:measure', refresh)
      document.fonts?.removeEventListener('loadingdone', queue)
      for (const el of owned) clear(el)
      for (const k of [
        'arranged',
        'compact',
        'loop',
        'variant',
        'directed',
        'wrap-early',
        'fallback',
      ])
        root.removeAttribute('data-' + k)
    },
  }
  try {
    refresh()
    // A framework may have mounted the inner boards first. Their centers just
    // changed size. Use the fit probe's outer-first order before the first paint.
    for (const board of root.querySelectorAll('.pr-composition,.pr-drawing'))
      board.dispatchEvent(new CustomEvent('pr:measure'))
    if (options.fit) {
      const { host = document.body, ...settings } = options.fit
      controller.screen = fitScreen(host, { mode: 'adaptive', smart: true, ...settings })
    }
    return controller
  } catch (error) {
    controller.destroy()
    throw error
  }
}

// Shared, native dialog behavior. The caller owns the contents.
export function drawer(dialog) {
  const title = dialog.querySelector('h2'),
    body = dialog.querySelector('[data-body]')
  return (heading, ...nodes) => {
    title.textContent = heading
    body.replaceChildren(...nodes)
    if (!dialog.open) dialog.showModal()
  }
}

// A movable panel with keyboard and pointer control. Preserve the authored
// position until the user moves it. Never trap the title outside its parent.
export function movable(panel, handle = panel) {
  const events = new AbortController(),
    options = { signal: events.signal }
  let parent,
    drag,
    moved = false
  // Read each time. A framework can move the panel to another board.
  function board() {
    if (parent !== panel.parentElement) {
      if (parent) watch.unobserve(parent)
      watch.observe((parent = panel.parentElement))
    }
    return parent
  }
  function place(x, y) {
    if (getComputedStyle(panel).position !== 'absolute') return
    moved = true
    board()
    panel.style.left = Math.max(0, Math.min(x, parent.clientWidth - panel.offsetWidth)) + 'px'
    panel.style.top = Math.max(0, Math.min(y, parent.clientHeight - panel.offsetHeight)) + 'px'
  }
  function reset() {
    moved = false
    panel.style.removeProperty('top')
    panel.style.removeProperty('left')
  }
  const watch = new ResizeObserver(() => {
    if (moved) place(panel.offsetLeft, panel.offsetTop)
  })
  board()
  watch.observe(panel)
  handle.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return
      handle.setPointerCapture(e.pointerId)
      const scale = board().getBoundingClientRect().width / parent.offsetWidth || 1
      drag = [panel.offsetLeft - e.clientX / scale, panel.offsetTop - e.clientY / scale, scale]
    },
    options
  )
  handle.addEventListener(
    'pointermove',
    (e) => {
      if (drag && handle.hasPointerCapture(e.pointerId))
        place(e.clientX / drag[2] + drag[0], e.clientY / drag[2] + drag[1])
    },
    options
  )
  handle.addEventListener('lostpointercapture', () => (drag = null), options)
  handle.addEventListener(
    'keydown',
    (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[
        e.key
      ]
      if (d) {
        e.preventDefault()
        place(
          panel.offsetLeft + d[0] * (e.shiftKey ? 32 : 8),
          panel.offsetTop + d[1] * (e.shiftKey ? 32 : 8)
        )
      }
      if (e.key === 'Home') reset()
    },
    options
  )
  return {
    place,
    reset,
    destroy() {
      watch.disconnect()
      events.abort()
    },
  }
}
