export { fitScreen } from './screen.mjs'
import { box, inspect, settle, plot, fitMode, obstacles } from './geometry.mjs'

// Opt in per frame. No editor, timers or graphics are needed in the page.
export function direction(root, options = {}) {
  const { threshold = 520, gap = 8, budget = 0, wide = {}, phone, change } = options
  const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  let small = false,
    task = 0,
    closed = false,
    signature = '',
    report
  const owned = new Set()
  const children = () => Array.from(root.children).filter((el) => el.matches('.pr-center,.pr-anchor'))
  function prop(el, key, value) {
    owned.add(el)
    const name = '--pr-place-' + key
    if (value == null) el.style.removeProperty(name)
    else el.style.setProperty(name, value)
  }
  function clear(el) {
    for (const k of ['x', 'y', 'tilt', 'width', 'ratio']) el.style.removeProperty('--pr-place-' + k)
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
  document.fonts?.addEventListener('loadingdone', queue)
  function refresh() {
    if (closed) return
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
    small = fitMode(root.clientWidth, threshold, small)
    const config = small && phone ? phone : wide
    root.toggleAttribute('data-compact', small)
    root.toggleAttribute('data-wrap-early', !!config.wrapEarly)
    const finish = (reason, conflicts = [], moves = []) => {
      root.toggleAttribute('data-arranged', !reason)
      if (reason) root.dataset.fallback = reason
      else delete root.dataset.fallback
      report = { reason, compact: small, keys, conflicts, moves }
      const next = JSON.stringify(report)
      if (next !== signature) {
        signature = next
        change?.(report)
      }
      return report
    }
    if (!anchors.length) return finish('empty')
    if (new Set(keys).size !== keys.length) return finish('duplicate')
    if (small && (!phone || phone.dock)) return finish('width')
    if (
      center &&
      [...center.querySelectorAll('img')].some((img) => !img.complete || !img.naturalWidth)
    )
      return finish('image')
    const cs = getComputedStyle(root)
    const token = (name, def) => parseFloat(cs.getPropertyValue('--pr-' + name)) || def
    const s = {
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
      ...config,
    }
    const positions = s.links || {}
    s.links = keys.map((key, i) => {
      const link = Array.isArray(positions)
        ? positions[i]
        : Object.hasOwn(positions, key)
        ? positions[key]
        : null
      return { dx: 0, dy: 0, free: [50, 50], ...link }
    })
    if (
      s.links.some(
        ({ group = 0 }) => !Number.isInteger(group) || group < 0 || group > (s.groups?.length || 0)
      )
    )
      return finish('group')
    root.setAttribute('data-directed', '')
    root.setAttribute('data-arranged', '')
    prop(root, 'ratio', s.ratio / 100)
    if (center) {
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
    const plotted = plot(s, w, h, ruler)
    const fixed = obstacles(s.zones, w, h)
    if (center && s.protect) {
      const r = center.getBoundingClientRect()
      fixed.unshift({
        ...box(
          'art',
          (w * s.ax) / 100,
          (h * s.ay) / 100,
          ((r.width / scale) * s.protect) / 100,
          ((r.height / scale) * s.protect) / 100,
          0,
          true
        ),
        oval: s.boundary === 'oval',
        zone: true,
      })
    }
    const boxes = anchors.map((el, i) => {
      const p = plotted.positions[i],
        b = el.getBoundingClientRect()
      return box(i, p.x, p.y, b.width / scale, b.height / scale, 0, !!s.links[i].pin)
    })
    const input = [...fixed, ...boxes]
    const raw = inspect(input, w, h, gap)
    const fit = settle(input, w, h, gap, budget)
    if (fit.conflicts.length)
      return finish(
        fit.conflicts.some((pair) => pair.includes('edge')) ? 'edge' : 'overlap',
        fit.conflicts
      )
    anchors.forEach((el, i) => {
      const p = fit.boxes[i + fixed.length]
      prop(el, 'x', p.x + 'px')
      prop(el, 'y', p.y + 'px')
    })
    return finish('', raw, fit.moves.slice(fixed.length))
  }
  refresh()
  return {
    refresh,
    get report() {
      return report
    },
    destroy() {
      closed = true
      cancelAnimationFrame(task)
      observer.disconnect()
      mutations.disconnect()
      root.removeEventListener('load', queue, true)
      root.removeEventListener('error', queue, true)
      document.fonts?.removeEventListener('loadingdone', queue)
      for (const el of owned) clear(el)
      for (const k of ['arranged', 'compact', 'directed', 'wrap-early', 'fallback'])
        root.removeAttribute('data-' + k)
    },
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
  const parent = panel.parentElement,
    events = new AbortController(),
    options = { signal: events.signal }
  let drag,
    moved = false
  function place(x, y) {
    if (getComputedStyle(panel).position !== 'absolute') return
    moved = true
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
  watch.observe(parent)
  watch.observe(panel)
  handle.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return
      handle.setPointerCapture(e.pointerId)
      const scale = parent.getBoundingClientRect().width / parent.offsetWidth || 1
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
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]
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
