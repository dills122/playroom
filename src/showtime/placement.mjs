// Optional Connected attachment policy. Keep the normal follow-only path small.
// A policy can be shared by several attachments. Each board owns its observers.
const boards = new WeakMap()

function watch(signal, root) {
  const entries = new Map()
  const refresh = () => {
    if (signal.aborted) return
    const occupied = []
    for (const entry of entries.values()) entry.position(occupied)
  }
  // Hiding a link changes its measured size. Never write layout from a size callback.
  let frame
  const queue = () => {
    frame ??= requestAnimationFrame(() => {
      frame = undefined
      refresh()
    })
  }
  const sizes = new ResizeObserver(changes => {
    if (changes.some(({ target }) => !target.hasAttribute('data-pr-detached'))) queue()
  })
  // An attachment can see a narrow frame before Connected commits a resize.
  // Observe the board too so a rapid return to its old width wakes hidden links.
  sizes.observe(root)
  const visibility = new MutationObserver(changes => {
    // The page may reveal the link immediately after changing the selection.
    // Position it before the first paint. Size observer writes still wait a frame.
    if (changes.some(m => m.attributeName === 'hidden' && entries.has(m.target))) return refresh()
    if (changes.some(m => m.attributeName !== 'style' || m.target.hasAttribute('data-pr-detached'))) queue()
  })
  const fonts = root.ownerDocument.fonts
  fonts?.addEventListener('loadingdone', refresh, { signal })
  signal.addEventListener('abort', () => {
    if (frame != null) cancelAnimationFrame(frame)
    sizes.disconnect()
    visibility.disconnect()
    for (const { element, original } of entries.values()) {
      if (original == null) element.removeAttribute('data-pr-placement')
      else element.dataset.prPlacement = original
    }
    entries.clear()
    boards.delete(signal)
  }, { once: true })
  const board = { entries, sizes, visibility, refresh }
  boards.set(signal, board)
  return board
}

function check(options) {
  const names = new Set(['follow', 'pending', 'detached'])
  if (!Number.isFinite(options.gap) || options.gap < 0) throw new RangeError('Expected a nonnegative placement gap')
  for (const { name, x, y, offsetX = 0, offsetY = 0 } of options.alternatives) {
    if (typeof name !== 'string' || !name.trim() || names.has(name)) throw new TypeError('Expected distinct placement names')
    names.add(name)
    if ((x != null || y != null) && ![x, y].every(v => Number.isFinite(v) && v >= 0 && v <= 1))
      throw new RangeError('Expected both placement coordinates between 0 and 1')
    if (![offsetX, offsetY].every(Number.isFinite)) throw new TypeError('Expected finite placement offsets')
  }
}

// All calculations use local CSS pixels. The existing Connected polygon test
// works in drawing units, including padded and rotated hit shapes.
function choose(root, entry, report, options, occupied, intersects) {
  const key = entry.key ?? report.selected
  const target = report.controls.find(c => c.key === key)
  const attempts = []
  const detached = { name: 'detached', key, attempts }
  const width = root.clientWidth
  if (report.fallback || !target || !width) return detached
  const element = entry.element
  element.removeAttribute('data-pr-detached')
  const rect = element.getBoundingClientRect()
  // An ancestor may still be waiting for custom-element upgrade or a stylesheet.
  // Leave externally hidden links measurable so ResizeObserver can see them appear.
  if (!rect.width || !rect.height) return { name: 'pending', key, attempts }
  const scale = width / report.width
  const h = report.height * scale
  const dx = rect.width / 2 + options.gap, dy = rect.height / 2 + options.gap
  const { box, center } = target
  const first = { name: 'follow', offsetX: entry.offsetX, offsetY: entry.offsetY }
  for (const p of [first, ...options.alternatives]) {
    const x = p.x == null ? (center.x + (p.offsetX ?? 0) * (box.right - box.left)) * scale : width * p.x
    const y = p.y == null ? (center.y + (p.offsetY ?? 0) * (box.bottom - box.top)) * scale : h * p.y
    const a = { name: p.name, x, y, width: rect.width, height: rect.height, reason: 'clear' }
    attempts.push(a)
    const left = x - dx, right = x + dx, top = y - dy, bottom = y + dy
    if (left < 0 || right > width || top < 0 || bottom > h) {
      a.reason = 'outside'
      continue
    }
    if (Math.abs(center.x * scale - x) <= dx && Math.abs(center.y * scale - y) <= dy) {
      a.reason = 'center'
      a.blocker = key
      continue
    }
    const area = [[left, top], [left, bottom], [right, bottom], [right, top]].map(([x,y])=>({x:x/scale,y:y/scale}))
    const touches = c => c !== target && c.box.left * scale < right && c.box.right * scale > left &&
      c.box.top * scale < bottom && c.box.bottom * scale > top && intersects(area, c.bounds)
    const other = report.controls.find(touches)
    const obstacle = other || report.obstacles.find(touches)
    if (obstacle) {
      a.reason = other ? 'target' : 'obstacle'
      a.blocker = obstacle.key
      continue
    }
    const sibling = occupied.find(b => left < b.right && right > b.left && top < b.bottom && bottom > b.top)
    if (sibling) {
      a.reason = 'overlap'
      a.blocker = sibling.key
      continue
    }
    occupied.push({ left, right, top, bottom, key })
    element.style.setProperty('--pr-x', 100 * x / width + '%')
    element.style.setProperty('--pr-y', 100 * y / h + '%')
    return { name: p.name, key, attempts }
  }
  return detached
}

export function safePlacement({ alternatives = [], gap = 4, fallback, onChange } = {}) {
  const options = { alternatives, gap }
  check(options)
  return (entry, root, report, signal, items, intersects) => {
    const { element } = entry
    const board = boards.get(signal) ?? watch(signal, root)
    let state = board.entries.get(element)
    if (!state) {
      state = { element, original: element.getAttribute('data-pr-placement') }
      board.entries.set(element, state)
      board.sizes.observe(element)
      board.visibility.observe(element, { attributes: true, attributeFilter: ['hidden', 'class', 'style'], childList: true, characterData: true, subtree: true })
    }
    state.position = occupied => {
      const result = choose(root, entry, report, options, occupied, intersects)
      const off = result.name === 'detached'
      if (off && element.contains(element.ownerDocument.activeElement)) {
        const alternate = fallback ?? items.get(result.key)
        alternate?.focus()
      }
      if (element.dataset.prPlacement !== result.name) element.dataset.prPlacement = result.name
      element.toggleAttribute('data-pr-detached', off)
      const signature = JSON.stringify(result)
      if (state.last !== signature) {
        state.last = signature
        onChange?.(result)
      }
    }
    board.refresh()
  }
}
