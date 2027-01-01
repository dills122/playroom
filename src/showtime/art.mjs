// Decorative SVG is built from geometry and text. Controls remain ordinary HTML.
const svg = (root, tag) => root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag)
let nextPath = 0

export function archedTitle(root, { rise = 42, size = 64, path } = {}) {
  const content = [...root.childNodes]
  const original = root.getAttribute('aria-label')
  const text = root.textContent.trim()
  const graphic = svg(root, 'svg')
  const rail = svg(root, 'path')
  const label = svg(root, 'text')
  const line = svg(root, 'textPath')
  const doc = root.ownerDocument
  const y = 78 + rise / 2
  do rail.id = 'pr-arch-' + ++nextPath
  while (doc.getElementById(rail.id))
  rail.setAttribute('d', path || 'M18 ' + y + ' q322 ' + -2 * rise + ' 644 0')
  rail.setAttribute('fill', 'none')
  rail.setAttribute('stroke', 'none')
  line.setAttribute('href', '#' + rail.id)
  line.setAttribute('startOffset', '50%')
  line.setAttribute('text-anchor', 'middle')
  line.textContent = text
  label.append(line)
  graphic.setAttribute('viewBox', '0 0 680 136')
  graphic.setAttribute('aria-hidden', 'true')
  graphic.append(rail, label)
  root.setAttribute('aria-label', original || text)
  root.replaceChildren(graphic)
  function fit() {
    if (graphic.parentElement !== root) return
    label.style.fontSize = size + 'px'
    const length = label.getComputedTextLength()
    const width = rail.getTotalLength()
    if (length > width && width > 0) label.style.fontSize = (size * width) / length + 'px'
  }
  fit()
  doc.fonts?.ready.then(fit)
  return {
    destroy() {
      if (graphic.parentElement !== root) return
      root.replaceChildren(...content)
      if (original == null) root.removeAttribute('aria-label')
      else root.setAttribute('aria-label', original)
    },
  }
}

const restore = (el, attribute) => {
  const value = el.getAttribute(attribute)
  return () => {
    if (value === null) el.removeAttribute(attribute)
    else el.setAttribute(attribute, value)
  }
}

// Numbered buttons work with a pointer, Tab and Enter, or the arrow keys.
export function sceneDial(root, {
  items, index = 0, start = 0, sweep = 360, change, [Symbol.for('playroom.pick')]: pick,
} = {}) {
  const buttons = Array.from(items || root.querySelectorAll('[data-station]'))
  const life = new AbortController()
  const saved = buttons.flatMap((el) => [restore(el, 'aria-pressed'), restore(el, 'tabindex')])
  const turn = '--pr-dial-turn'
  const initial = root.style.getPropertyValue(turn)
  const full = Math.abs(sweep) === 360
  const step = sweep / Math.max(1, buttons.length - (full ? 0 : 1))
  const enabled = (el) =>
    el && !el.disabled && !el.hidden && el.getAttribute('aria-disabled') !== 'true'
  let active = -1,
    angle = start
  function select(i) {
    if (life.signal.aborted || !Number.isInteger(i) || !enabled(buttons[i])) return false
    if (active === i) return true
    const target = start + i * step
    angle = active >= 0 && full ? target + 360 * Math.round((angle - target) / 360) : target
    active = i
    root.style.setProperty(turn, angle + 'deg')
    buttons.forEach((el, k) => {
      el.setAttribute('aria-pressed', String(k === i))
      el.tabIndex = k === i ? 0 : -1
    })
    change?.(i, buttons[i])
    return true
  }
  // A press or an arrow key.
  function choose(i) {
    const from = active
    const found = select(i)
    if (found && active !== from) pick?.('new', active, buttons[active])
    return found
  }
  buttons.forEach((el, i) => {
    el.addEventListener('click', () => choose(i), { signal: life.signal })
    el.addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return
        const back = ['ArrowLeft', 'ArrowUp', 'End'].includes(e.key)
        if (!back && !['ArrowRight', 'ArrowDown', 'Home'].includes(e.key)) return
        e.preventDefault()
        const dir = back ? -1 : 1
        let j = e.key === 'Home' ? -1 : e.key === 'End' ? buttons.length : i
        for (let n = 0; n < buttons.length; n++) {
          j = (j + dir + buttons.length) % buttons.length
          if (choose(j)) {
            buttons[j].focus()
            break
          }
        }
      },
      { signal: life.signal }
    )
  })
  if (!select(index)) select(buttons.findIndex(enabled))
  return {
    get index() {
      return active
    },
    select,
    destroy() {
      life.abort()
      saved.forEach((undo) => undo())
      root.style.setProperty(turn, initial)
    },
  }
}

// Animate only the arriving panel. The previous page immediately leaves the tab order.
export function turnPage(root, {
  index = 0, loop = false, change, [Symbol.for('playroom.pick')]: pick,
} = {}) {
  const pages = [...root.querySelectorAll('[data-page]')]
  const prev = root.querySelector('[data-prev]')
  const next = root.querySelector('[data-next]')
  const life = new AbortController()
  const saved = [
    ...pages.flatMap((el) => [restore(el, 'hidden'), restore(el, 'data-enter')]),
    ...[prev, next].filter(Boolean).map((el) => restore(el, 'disabled')),
  ]
  let active = -1
  function select(i) {
    if (life.signal.aborted || !pages.length || !Number.isInteger(i)) return false
    if (loop) i = ((i % pages.length) + pages.length) % pages.length
    if (!pages[i]) return false
    if (i === active) return true
    const previous = active
    const focused = root.ownerDocument.activeElement
    const leaving = pages[active]?.contains(focused)
    active = i
    pages.forEach((el, k) => {
      el.hidden = i !== k
      if (k === i && previous >= 0) el.dataset.enter = i > previous ? 'forward' : 'back'
      else el.removeAttribute('data-enter')
    })
    if (prev) prev.disabled = !loop && i === 0
    if (next) next.disabled = !loop && i === pages.length - 1
    if (leaving || (focused === prev && prev.disabled) || (focused === next && next.disabled)) {
      const control =
        pages[i].querySelector('button:enabled,a[href],input:enabled') ||
        [next, prev].find((el) => el && !el.disabled)
      if (control) control.focus()
      else {
        const undo = restore(pages[i], 'tabindex')
        pages[i].tabIndex = -1
        pages[i].focus()
        undo()
      }
    }
    change?.(i, pages[i])
    return true
  }
  function turn(step) {
    const from = active
    if (select(active + step) && active !== from) pick?.('new', active, pages[active])
  }
  prev?.addEventListener('click', () => turn(-1), { signal: life.signal })
  next?.addEventListener('click', () => turn(1), { signal: life.signal })
  if (!select(index)) select(0)
  return {
    get index() {
      return active
    },
    select,
    destroy() {
      life.abort()
      saved.forEach((undo) => undo())
    },
  }
}

// Direct anchors only, so nested scenes can have separate ropes.
export function thread(root, { items, material = 'rope', sag = 24 } = {}) {
  const points = items && Array.from(items)
  const line = svg(root, 'svg')
  line.setAttribute('aria-hidden', 'true')
  line.setAttribute('class', 'pr-thread')
  line.setAttribute('data-pr-drawn', '')
  line.dataset.material = material
  line.append(svg(root, 'path'), svg(root, 'path'))
  root.prepend(line)
  function refresh() {
    const arranged = root.hasAttribute('data-arranged')
    let path = '',
      last
    for (const el of points || root.querySelectorAll(':scope > .pr-anchor')) {
      if (!arranged || el.hidden || el.hasAttribute('data-docked') || !el.offsetWidth) {
        last = null
        continue
      }
      const x = el.offsetLeft
      const y = el.offsetTop
      path += last
        ? 'Q' + (last.x + x) / 2 + ' ' + ((last.y + y) / 2 + sag * 2) + ' ' + x + ' ' + y
        : 'M' + x + ' ' + y
      last = { x, y }
    }
    for (const stroke of line.children) stroke.setAttribute('d', path)
  }
  // direction() observes anchor mutations. Only listen for its completed reports.
  const observer = new ResizeObserver(refresh)
  observer.observe(root)
  root.addEventListener('pr:layout', refresh)
  refresh()
  return {
    refresh,
    destroy() {
      observer.disconnect()
      root.removeEventListener('pr:layout', refresh)
      line.remove()
    },
  }
}
