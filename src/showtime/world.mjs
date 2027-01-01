// Native elements own focus and semantics. All coordinates here are in the board's own pixels.
const pick = (root, items) => Array.from(items || root.querySelectorAll('.pr-anchor'))
const bind = (items, fn) => {
  const life = new AbortController()
  items.forEach((el, i) => el.addEventListener('click', () => fn(i, el), { signal: life.signal }))
  return () => life.abort()
}
export function connect(
  board,
  {
    items,
    points,
    closed = false,
    material = 'dots',
    path = 'straight',
    progress = Infinity,
    marker,
    branches = [],
    layer,
    debug,
  } = {}
) {
  const create = (tag) => document.createElementNS('http://www.w3.org/2000/svg', tag)
  const svg = create('svg'),
    track = create('path'),
    done = create('path')
  svg.setAttribute('class', 'pr-connection')
  svg.dataset.materialLine = material
  svg.setAttribute('aria-hidden', 'true')
  if (Number.isFinite(layer)) svg.style.zIndex = String(layer)
  svg.append(track, done)
  board.prepend(svg)
  let count = progress,
    frame,
    lastWarning
  function refresh() {
    const anchors = pick(board, items)
    const resolve = (k) =>
      typeof k === 'number' ? anchors[k] : anchors.find((a) => a.dataset.key === k)
    const nodes = points ? points.map(resolve) : anchors
    const active = (el) => el && !el.hidden && !el.hasAttribute('data-docked')
    const arranged = board.hasAttribute('data-arranged')
    if (debug) {
      const missing = [...(points || []), ...branches.flat()].filter((key) => !resolve(key))
      let problem = ''
      if (!anchors.some(active)) problem = 'No visible .pr-anchor controls.'
      else if (missing.length) problem = 'Unknown keys: ' + missing.join(', ')
      else if (!arranged) problem = 'Board is not arranged. Check data-fallback.'
      if (problem && problem !== lastWarning)
        (debug === true ? console.warn : debug)('Playroom.connect: ' + problem)
      lastWarning = problem
    }
    const xy = (el) => [el.offsetLeft, el.offsetTop]
    const visible = arranged && nodes.some(active)
    svg.style.display = visible ? '' : 'none'
    if (marker) marker.hidden = !visible || !active(nodes[Math.min(nodes.length, count) - 1])
    if (!visible) return
    const draw = (list) => {
      let start,
        d = ''
      for (const el of list) {
        if (!active(el)) {
          start = null
          continue
        }
        const [x, y] = xy(el)
        if (!start) d += 'M' + x + ' ' + y
        else if (path === 'smooth') {
          const mid = (start[0] + x) / 2
          d += 'C' + mid + ' ' + start[1] + ' ' + mid + ' ' + y + ' ' + x + ' ' + y
        } else d += 'L' + x + ' ' + y
        start = [x, y]
      }
      return d
    }
    const full = (closed === 'layout' ? board.hasAttribute('data-loop') : closed)
      ? [...nodes, nodes[0]]
      : nodes
    track.setAttribute('d', draw(full) + branches.map((keys) => draw(keys.map(resolve))).join(''))
    done.setAttribute(
      'd',
      count >= nodes.length ? track.getAttribute('d') : draw(nodes.slice(0, count))
    )
    if (marker && !marker.hidden) {
      const [x, y] = xy(nodes[Math.min(nodes.length, count) - 1])
      Object.assign(marker.style, { position: 'absolute', left: x + 'px', top: y + 'px' })
    }
  }
  const queue = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(refresh)
  }
  const ro = new ResizeObserver(queue)
  ro.observe(board)
  board.addEventListener('pr:layout', queue)
  refresh()
  return {
    refresh,
    progress(n) {
      count = Math.max(0, n)
      refresh()
    },
    destroy() {
      ro.disconnect()
      cancelAnimationFrame(frame)
      board.removeEventListener('pr:layout', queue)
      svg.remove()
      if (marker) marker.hidden = true
    },
  }
}

export function announce(node, text, ms = 0) {
  clearTimeout(announcements.get(node))
  node.textContent = text
  if (ms)
    announcements.set(
      node,
      setTimeout(() => {
        node.textContent = ''
      }, ms)
    )
}
const announcements = new WeakMap()
export function history(initial, { change, limit = 50 } = {}) {
  const steps = [structuredClone(initial)]
  let i = 0
  const render = () => change?.(structuredClone(steps[i]), i > 0, i + 1 < steps.length)
  return {
    get value() {
      return structuredClone(steps[i])
    },
    push(next) {
      steps.splice(++i, Infinity, structuredClone(next))
      if (steps.length > limit) {
        steps.shift()
        i--
      }
      render()
    },
    undo() {
      if (i) {
        i--
        render()
      }
    },
    redo() {
      if (i < steps.length - 1) {
        i++
        render()
      }
    },
    reset() {
      steps.splice(0, Infinity, structuredClone(initial))
      i = 0
      render()
    },
  }
}
export function timeline({ delay = 900, frame, finish } = {}) {
  let timer,
    token = 0
  function stop() {
    clearTimeout(timer)
    token++
  }
  function play(list) {
    stop()
    const id = token
    let i = 0
    function next() {
      if (id !== token) return
      if (i >= list.length) return finish?.()
      const item = list[i]
      frame?.(item, i++)
      if (id === token) timer = setTimeout(next, item?.duration ?? delay)
    }
    next()
  }
  return { play, stop, destroy: stop }
}
export function route(root, {
  items, reset, change, disable = false, connection, [Symbol.for('playroom.pick')]: chose,
} = {}) {
  const pads = pick(root, items)
  let index = 0
  function update(wrong = false) {
    pads.forEach((b, i) => {
      if (disable) b.disabled = i < index
      else b.setAttribute('aria-pressed', String(i < index))
      b.toggleAttribute('data-earned', i < index)
    })
    connection?.progress(index === pads.length ? Infinity : index)
    change?.(index, pads[index], wrong)
  }
  const clear = () => {
    index = 0
    update()
  }
  const unbind = bind(pads, (i) => {
    if (i === index) {
      index++
      update()
      chose?.('new', index, pads[index], false)
    } else update(true)
  })
  // The reset button is the visitor. reset() is code.
  const restart = () => {
    const from = index
    clear()
    if (from) chose?.('new', index, pads[index], false)
  }
  reset?.addEventListener('click', restart)
  update()
  return {
    reset: clear,
    destroy() {
      unbind()
      reset?.removeEventListener('click', restart)
    },
  }
}
export function match(root, {
  items, reset, test, select, change, [Symbol.for('playroom.pick')]: chose,
} = {}) {
  const pads = pick(root, items)
  let first, count, focusable
  function restoreFocusTarget() {
    if (focusable) root.removeAttribute('tabindex')
    focusable = false
  }
  function clear() {
    restoreFocusTarget()
    count = 0
    first = null
    for (const p of pads) {
      p.disabled = false
      p.setAttribute('aria-pressed', 'false')
    }
  }
  clear()
  const unbind = bind(pads, (i, b) => {
    if (!first) {
      first = b
      b.setAttribute('aria-pressed', 'true')
      select?.(b)
      return
    }
    const success = b !== first && test(first, b)
    if (success) {
      count++
      // Disabling the focused pad sends the browser's focus to the body.
      // Advance before disabling it, and let change() choose another target.
      if (b.matches(':focus') || first.matches(':focus')) {
        for (const p of [...pads.slice(i + 1), ...pads.slice(0, i), reset, root]) {
          if (!p || p === first || p.disabled || p.hidden) continue
          if (p === root && !root.hasAttribute('tabindex')) {
            focusable = true
            root.tabIndex = -1
          }
          p.focus()
          if (p.matches(':focus')) break
        }
      }
      b.disabled = first.disabled = true
    }
    first.setAttribute('aria-pressed', 'false')
    const previous = first
    first = null
    change?.(previous, b, success, count)
    if (success) chose?.('new', previous, b, success, count)
  })
  reset?.addEventListener('click', clear)
  return {
    reset: clear,
    destroy() {
      restoreFocusTarget()
      unbind()
      reset?.removeEventListener('click', clear)
    },
  }
}
export function pattern(
  root,
  { items, start, screen, message, delay = 700, gap = 260, messages = {}, round }
) {
  const pads = pick(root, items)
  let list = [],
    position,
    ready = false
  const say = (text) => announce(message, text)
  const reel = timeline({
    frame({ index }) {
      pads.forEach((b, i) => b.classList.toggle('lit', i === index))
      screen.textContent = index < 0 ? '–' : index + 1
    },
    finish() {
      ready = true
      say(messages.turn ?? 'Your turn!')
      screen.textContent = messages.go ?? 'GO'
    },
  })
  function play() {
    if (ready || start.disabled || !pads.length) return
    start.disabled = true
    position = 0
    list.push(Math.floor(Math.random() * pads.length))
    say(messages.watch ?? 'Watch the lights…')
    reel.play(
      list.flatMap((index) => [
        { index, duration: delay },
        { index: -1, duration: gap },
      ])
    )
  }
  const unbind = bind(pads, (i) => {
    if (!ready) return
    const expected = list[position] + 1
    const success = i + 1 === expected
    if (!success) {
      say(messages.miss?.(expected) ?? 'It was ' + expected + '. Try a fresh round.')
      list = []
    } else if (++position === list.length)
      say(messages.win?.(position) ?? 'You matched ' + position + '! Add another light.')
    else return say(messages.continue?.(position) ?? position + ' right. Keep going!')
    screen.textContent = messages.points?.(list.length) ?? list.length + ' PTS'
    start.disabled = ready = false
    round?.({ success, score: list.length, expected })
  })
  start.addEventListener('click', play)
  return {
    play,
    destroy() {
      unbind()
      reel.stop()
      start.removeEventListener('click', play)
      start.disabled = false
      pads.forEach((p) => p.classList.remove('lit'))
    },
  }
}

export function place(surface, {
  items, undo, redo, change, max = 48, [Symbol.for('playroom.pick')]: chose,
}) {
  const pads = Array.from(items)
  let selected
  const stack = history([], {
    change(list, back, forward) {
      surface.querySelectorAll('[data-decal]').forEach((el) => el.remove())
      for (const { i, x, y } of list) {
        const el = pads[i].querySelector('img').cloneNode()
        el.removeAttribute('id')
        el.className = 'pr-decal decal'
        el.alt = pads[i].textContent.trim()
        el.dataset.decal = ''
        el.style.left = x + '%'
        el.style.top = y + '%'
        surface.append(el)
      }
      selected = list.at(-1)?.i
      pads.forEach((b, i) => b.setAttribute('aria-pressed', String(i === selected)))
      if (undo) undo.disabled = !back
      if (redo) redo.disabled = !forward
      change?.(pads[selected], list.length)
    },
  })
  // Buttons, taps and arrow keys are the visitor. move() and the stack are code.
  const visitor = (act) => (...args) => {
    const before = JSON.stringify(stack.value)
    act(...args)
    if (JSON.stringify(stack.value) !== before) chose?.('new', pads[selected], stack.value.length)
  }
  const unbind = bind(pads, visitor((i) => {
    const current = stack.value
    stack.push([
      ...current.slice(Math.max(0, current.length - Math.max(1, max) + 1)),
      { i, x: 12 + Math.random() * 72, y: 12 + Math.random() * 46 },
    ])
  }))
  function move(x, y) {
    const list = stack.value
    if (!list.length) return
    Object.assign(list.at(-1), { x: Math.max(0, Math.min(78, x)), y: Math.max(0, Math.min(62, y)) })
    stack.push(list)
  }
  const tap = visitor((e) => {
    if (e.target.closest('input,textarea,button,a')) return
    const r = surface.getBoundingClientRect()
    move((100 * (e.clientX - r.left)) / r.width - 10, (100 * (e.clientY - r.top)) / r.height - 14)
  })
  const key = visitor((e) => {
    const p = stack.value.at(-1)
    if (!p || e.target !== surface || !e.key.startsWith('Arrow')) return
    e.preventDefault()
    move(
      p.x + 3 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft')),
      p.y + 3 * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp'))
    )
  })
  const back = visitor(stack.undo), again = visitor(stack.redo)
  if (undo) {
    undo.disabled = true
    undo.addEventListener('click', back)
  }
  if (redo) {
    redo.disabled = true
    redo.addEventListener('click', again)
  }
  surface.addEventListener('click', tap)
  surface.addEventListener('keydown', key)
  return {
    stack,
    move,
    destroy() {
      unbind()
      surface.removeEventListener('click', tap)
      surface.removeEventListener('keydown', key)
      undo?.removeEventListener('click', back)
      redo?.removeEventListener('click', again)
    },
  }
}

export function storyboard(
  root,
  { image, caption, frames, play, reset, strip, limit = 3, delay = 1800, message }
) {
  const initial = [image.getAttribute('src'), image.alt, caption.textContent]
  const list = []
  function show([src, alt, text = alt]) {
    image.src = src
    image.alt = alt
    caption.textContent = text
  }
  const say = (text) => announce(message, text)
  const reel = timeline({ frame: show, delay, finish: () => say('The end. Encore?') })
  const unbind = bind(pick(root), (i) => {
    if (list.length >= limit) return say('Play your picture or clear the strip.')
    reel.stop()
    show(frames[i])
    list.push(frames[i])
    const thumb = image.cloneNode()
    thumb.removeAttribute('id')
    thumb.dataset.frame = ''
    strip.append(thumb)
    say(
      list.length === limit
        ? 'Ready to roll! Press Play.'
        : list.length + ' of ' + limit + ' tickets'
    )
  })
  const begin = () => {
    if (!list.length) return say('Choose a ticket first!')
    say('Now showing • Your picture')
    reel.play([...list])
  }
  const clear = () => {
    reel.stop()
    list.length = 0
    strip.querySelectorAll('[data-frame]').forEach((el) => el.remove())
    show(initial)
    say('Choose a new sequence.')
  }
  play.addEventListener('click', begin)
  reset.addEventListener('click', clear)
  return {
    clear,
    play: begin,
    destroy() {
      unbind()
      reel.stop()
      play.removeEventListener('click', begin)
      reset.removeEventListener('click', clear)
    },
  }
}

export function motion(root, button) {
  let paused = false,
    visible = true
  function update() {
    root.toggleAttribute('data-motion-paused', paused || document.hidden || !visible)
    button?.setAttribute('aria-pressed', String(paused))
  }
  function toggle() {
    paused = !paused
    update()
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  })
  observer.observe(root)
  document.addEventListener('visibilitychange', update)
  button?.addEventListener('click', toggle)
  update()
  return {
    toggle,
    destroy() {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
      button?.removeEventListener('click', toggle)
      root.removeAttribute('data-motion-paused')
    },
  }
}

// Event descriptions are data only. Callers supply display text, never executable source.
export function actions(root, commands = {}, { status, dialog } = {}) {
  const lifecycle = new AbortController()
  const counters = new Map()
  const on = (el, handler) => el.addEventListener('click', handler, { signal: lifecycle.signal })
  for (const el of root.querySelectorAll('[data-key]')) {
    const key = el.dataset.key,
      cmd = commands[key]
    if (!cmd) continue
    const { action, text = el.textContent } = cmd
    if (action === 'toggle' || action === 'motion') el.setAttribute('aria-pressed', 'false')
    on(el, () => {
      let message = text
      if (action === 'toggle' || action === 'motion') {
        const active = el.getAttribute('aria-pressed') !== 'true'
        el.setAttribute('aria-pressed', String(active))
        if (action === 'motion') root.toggleAttribute('data-motion-paused', active)
        message += ' · ' + (active ? 'On' : 'Off')
      } else if (action === 'count') {
        counters.set(key, (counters.get(key) || 0) + 1)
        message += ' × ' + counters.get(key)
      } else if (action === 'dialog' && dialog) {
        dialog.querySelector('[data-content]').textContent = text
        dialog.showModal()
        return
      } else if (action === 'event') {
        root.dispatchEvent(new CustomEvent('pr:action', { bubbles: true, detail: { key, text } }))
      }
      if (status) announce(status, message)
    })
  }
  return {
    destroy() {
      lifecycle.abort()
    },
  }
}

// The scene owns destinations and actions. A visible text index shares them;
// its toggle hands keyboard navigation to the list without a second Tab circuit.
export function directory(root, list, toggle) {
  const events = new AbortController(),
    options = { signal: events.signal }
  const sources = Array.from(root.querySelectorAll(':scope > .pr-anchor[data-key]'))
  const before = sources.map((el) => el.getAttribute('aria-current'))
  const original = [...list.childNodes],
    pressed = toggle.getAttribute('aria-pressed'),
    hidden = root.hidden,
    wasHidden = toggle.hidden
  let plain = false
  const copies = sources.map((el) => {
    const copy = document.createElement(el.matches('a') ? 'a' : 'button')
    copy.dataset.key = el.dataset.key
    if (copy.matches('button')) copy.type = 'button'
    for (const item of [el, copy]) {
      const mark = (on) => {
        for (const node of [el, copy]) node.toggleAttribute('data-partner', on)
      }
      for (const type of ['focus', 'pointerenter', 'blur', 'pointerleave'])
        item.addEventListener(
          type,
          () =>
            mark(
              type === 'focus' ||
                type === 'pointerenter' ||
                [el, copy].includes(document.activeElement)
            ),
          options
        )
    }
    el.addEventListener('click', () => select(el.dataset.key), options)
    copy.addEventListener(
      'click',
      (e) => {
        if (copy.matches('a') && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)) return
        e.preventDefault()
        copy.focus({ preventScroll: true })
        el.click()
      },
      options
    )
    return copy
  })
  const set = (el, name, value) =>
    value == null ? el.removeAttribute(name) : el.setAttribute(name, value)
  function refresh() {
    sources.forEach((el, i) => {
      const copy = copies[i]
      copy.textContent = el.getAttribute('aria-label') || el.textContent.trim()
      copy.hidden = el.hidden
      if (copy.matches('button')) copy.disabled = el.disabled
      for (const name of ['href', 'target', 'rel', 'aria-current', 'aria-pressed', 'aria-disabled'])
        set(copy, name, el.getAttribute(name))
    })
  }
  function select(key) {
    for (const el of sources) set(el, 'aria-current', el.dataset.key === key ? 'page' : null)
    refresh()
  }
  function show(value) {
    const from = value ? sources : copies,
      to = value ? copies : sources
    const index = from.indexOf(document.activeElement)
    plain = value
    root.hidden = plain
    toggle.setAttribute('aria-pressed', String(plain))
    copies.forEach((el) => (el.tabIndex = plain ? 0 : -1))
    if (!plain) root.dispatchEvent(new CustomEvent('pr:measure'))
    if (index >= 0) to[index].focus()
  }
  toggle.hidden = false
  list.replaceChildren(...copies)
  toggle.addEventListener('click', () => show(!plain), options)
  const watch = new MutationObserver(refresh)
  for (const el of sources)
    watch.observe(el, {
      attributes: true,
      attributeFilter: [
        'href',
        'target',
        'rel',
        'aria-pressed',
        'aria-current',
        'aria-label',
        'aria-disabled',
        'hidden',
        'disabled',
      ],
      childList: true,
      subtree: true,
      characterData: true,
    })
  refresh()
  show(hidden)
  return {
    show,
    select,
    refresh,
    destroy() {
      watch.disconnect()
      events.abort()
      show(hidden)
      toggle.hidden = wasHidden
      set(toggle, 'aria-pressed', pressed)
      list.replaceChildren(...original)
      sources.forEach((el, i) => {
        el.removeAttribute('data-partner')
        set(el, 'aria-current', before[i])
      })
    },
  }
}
