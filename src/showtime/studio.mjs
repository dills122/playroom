import { ownedButtons } from '../owned-buttons.mjs'

// Bind to existing controls. Each helper has a destroy method for SPA use.
export function tabs(root, { active, change, [Symbol.for('playroom.pick')]: pick } = {}) {
  const life = new AbortController()
  const buttons = ownedButtons(root, '[role="tab"]')
  const scope = root.getRootNode()
  const panels = buttons.map((b) =>
    (scope.getElementById ? scope : root.ownerDocument).getElementById(
      b.getAttribute('aria-controls')
    )
  )
  if (!buttons.length || panels.some((p) => !p)) throw TypeError('Each tab needs a panel ID')
  let current = -1
  function show(i, options) {
    if (!buttons[i] || buttons[i].disabled) return false
    current = i
    buttons.forEach((b, j) => {
      b.tabIndex = i === j ? 0 : -1
      b.setAttribute('aria-selected', String(i === j))
      panels[j].hidden = i !== j
    })
    if (!options?.silent) change?.(i, panels[i])
    return true
  }
  function select(i, options) {
    const found = show(i, options)
    if (found && !options?.silent) pick?.('code', i, panels[i])
    return found
  }
  // A press or an arrow key.
  function choose(i) {
    const from = current
    const found = show(i)
    if (found) pick?.(i === from ? 'again' : 'new', i, panels[i])
    return found
  }
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => choose(i), life)
    b.addEventListener(
      'keydown',
      (e) => {
        const vertical = root.getAttribute('aria-orientation') === 'vertical'
        const step = {
          Home: 1,
          End: -1,
          [vertical ? 'ArrowUp' : 'ArrowLeft']: -1,
          [vertical ? 'ArrowDown' : 'ArrowRight']: 1,
        }[e.key]
        if (!step) return
        e.preventDefault()
        let j = e.key === 'Home' ? -1 : e.key === 'End' ? buttons.length : i
        for (let n = 0; n < buttons.length; n++) {
          j = (j + step + buttons.length) % buttons.length
          if (choose(j)) {
            buttons[j].focus()
            break
          }
        }
      },
      life
    )
  })
  if (!show(active) && !show(buttons.findIndex((b) => b.getAttribute('aria-selected') === 'true')))
    show(buttons.findIndex((b) => !b.disabled))
  return { select, destroy: () => life.abort() }
}

export function splitPane(root, {
  min = 24, max = 62, start = 35, change, [Symbol.for('playroom.pick')]: pick,
} = {}) {
  const grip = root.querySelector(':scope > [role="separator"]')
  const events = new AbortController()
  if (!grip || !(min > 0 && max < 100 && min < max))
    throw TypeError('Expected a vertical separator and percentage limits')
  grip.setAttribute('aria-orientation', 'vertical')
  grip.setAttribute('aria-valuemin', String(min))
  grip.setAttribute('aria-valuemax', String(max))
  let value, dragged
  // A drag is one choice, made when the visitor lets go.
  const chose = (from) => value !== from && pick?.('new', value)
  function set(n) {
    if (!Number.isFinite(n)) return
    value = Math.max(min, Math.min(max, Math.round(n)))
    grip.setAttribute('aria-valuenow', String(value))
    root.style.setProperty('--pr-pane', value + '%')
    change?.(value)
  }
  const rtl = () => getComputedStyle(root).direction === 'rtl'
  grip.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return
      grip.setPointerCapture(e.pointerId)
      dragged = value
    },
    events
  )
  grip.addEventListener(
    'lostpointercapture',
    () => {
      if (dragged !== undefined) chose(dragged)
      dragged = undefined
    },
    events
  )
  grip.addEventListener(
    'pointermove',
    (e) => {
      if (!grip.hasPointerCapture(e.pointerId)) return
      const box = root.getBoundingClientRect()
      set(((rtl() ? box.right - e.clientX : e.clientX - box.left) * 100) / box.width)
    },
    events
  )
  grip.addEventListener(
    'keydown',
    (e) => {
      const step = (rtl() ? -1 : 1) * (e.shiftKey ? 10 : 2)
      const next = { ArrowLeft: value - step, ArrowRight: value + step, Home: min, End: max }[e.key]
      if (Number.isFinite(next)) {
        e.preventDefault()
        const from = value
        set(next)
        chose(from)
      }
    },
    events
  )
  set(start)
  return { set, destroy: () => events.abort() }
}

export function commands(dialog, { run } = {}) {
  const life = new AbortController()
  const search = dialog.querySelector('input[type=search]')
  const buttons = () => [...dialog.querySelectorAll('[data-command]')]
  const status = dialog.querySelector('[role=status]')
  function filter() {
    const items = buttons()
    const term = search.value.trim().toLowerCase()
    for (const el of items) el.hidden = !el.textContent.toLowerCase().includes(term)
    const message = items.every((el) => el.hidden) ? 'No matches. Try another word.' : ''
    if (status && status.textContent !== message) status.textContent = message
  }
  const observer = new MutationObserver(() => {
    if (dialog.open) filter()
  })
  observer.observe(dialog, {
    childList: true,
    subtree: true,
    characterData: true,
    attributeFilter: ['data-command'],
  })
  function open() {
    search.value = ''
    filter()
    dialog.showModal()
    search.focus()
  }
  search.addEventListener('input', filter, life)
  dialog.addEventListener(
    'keydown',
    (e) => {
      const available = buttons().filter((b) => !b.hidden && !b.disabled)
      if (!available.length) return
      const i = available.indexOf(e.target)
      if (e.target !== search && i === -1) return
      if (e.key === 'Enter' && e.target === search) {
        e.preventDefault()
        available[0].click()
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        available[
          (i + (e.key === 'ArrowDown' ? 1 : i === -1 ? 0 : -1) + available.length) %
            available.length
        ].focus()
      }
    },
    life
  )
  dialog.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest?.('[data-command]')
      if (!b || !dialog.contains(b) || b.disabled || b.hidden) return
      dialog.close()
      run?.(b.dataset.command, b)
    },
    life
  )
  return {
    open,
    refresh: filter,
    destroy: () => {
      observer.disconnect()
      life.abort()
      dialog.close()
    },
  }
}

export function toastQueue(root, { duration = 3000, dismissLabel = 'Dismiss' } = {}) {
  const doc = root.ownerDocument
  const queue = []
  let host = root,
    current,
    timer,
    previous,
    limit = 0,
    yields = false,
    closed = false
  const addStatus = !root.hasAttribute('role')
  if (addStatus) root.setAttribute('role', 'status')

  // A modal makes everything outside it inert. Move only our generated content
  // so a framework-owned root never disconnects during delivery.
  function deliver() {
    let modal
    for (let el = doc.activeElement; el; el = el.shadowRoot?.activeElement)
      modal = el.closest('dialog:modal') || modal
    modal ||= [...doc.querySelectorAll('dialog:modal')].at(-1)
    if (modal && !modal.contains(root)) {
      if (host !== root && host.parentElement === modal) return
      const region = doc.createElement('div')
      region.className = 'pr-toast'
      region.setAttribute('role', root.getAttribute('role') || 'status')
      modal.append(region)
      // A shadow tree is outside the document observer's scope.
      observer.observe(modal, { attributeFilter: ['open'] })
      observer.observe(modal.parentNode, { childList: true })
      region.append(...host.childNodes)
      if (host !== root) host.remove()
      host = region
    } else if (host !== root) {
      root.replaceChildren(...host.childNodes)
      host.remove()
      host = root
    }
  }
  const observer = new MutationObserver(deliver)
  function clear() {
    observer.disconnect()
    clearTimeout(timer)
    current?.abort()
    current = undefined
    const restore = host.matches(':focus-within')
    host.replaceChildren()
    if (host !== root) host.remove()
    host = root
    if (restore) previous?.focus()
  }
  // A message that waits for its action makes way once another is queued. Keep it while
  // someone is on it, or their click could land on the next message's button.
  function makeWay() {
    if (!yields || limit || !queue.length) return
    limit = duration
    if (limit > 0 && !host.matches(':focus-within')) timer = setTimeout(expire, limit)
  }
  function expire() {
    if (yields && host.matches(':hover')) timer = setTimeout(expire, limit)
    else next()
  }
  function next() {
    clear()
    if (!queue.length) return
    const { text, options } = queue.shift()
    const { action, dismiss = !!action } = options
    limit = options.duration ?? (action ? 0 : duration)
    yields = !!action && options.duration === undefined
    current = new AbortController()
    observer.observe(doc, { subtree: true, attributeFilter: ['open'] })
    const scope = root.getRootNode()
    if (scope !== doc) observer.observe(scope, { subtree: true, attributeFilter: ['open'] })
    deliver()
    previous = doc.activeElement
    const label = doc.createElement('span')
    label.textContent = text
    host.append(label)
    function button(attr, title, run) {
      const b = doc.createElement('button')
      b.type = 'button'
      b.setAttribute(attr, '')
      b.textContent = title
      b.addEventListener(
        'focus',
        (e) => {
          clearTimeout(timer)
          if (e.relatedTarget && !host.contains(e.relatedTarget)) previous = e.relatedTarget
        },
        current
      )
      b.addEventListener(
        'blur',
        () => {
          clearTimeout(timer)
          if (limit > 0) timer = setTimeout(expire, limit)
        },
        current
      )
      b.addEventListener(
        'click',
        () => {
          next()
          run?.()
        },
        current
      )
      host.append(b)
    }
    if (action) button('data-toast-action', action.label, action.run)
    if (dismiss) button('data-toast-dismiss', dismissLabel)
    if (limit > 0) timer = setTimeout(expire, limit)
    makeWay()
  }
  return {
    push(text, options = {}) {
      if (!closed && text) {
        queue.push({ text: String(text), options })
        if (current) makeWay()
        else next()
      }
    },
    dismiss() {
      if (current) next()
    },
    destroy() {
      if (closed) return
      closed = true
      queue.length = 0
      clear()
      if (addStatus) root.removeAttribute('role')
    },
  }
}
