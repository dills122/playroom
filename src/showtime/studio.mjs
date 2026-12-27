// Bind to existing controls. Each helper has a destroy method for SPA use.
export function tabs(root, { change } = {}) {
  const life = new AbortController()
  const buttons = [...root.querySelectorAll('[role="tab"]')]
  const panels = buttons.map((b) =>
    root.ownerDocument.getElementById(b.getAttribute('aria-controls'))
  )
  if (!buttons.length || panels.some((p) => !p)) throw TypeError('Each tab needs a panel ID')
  function select(i) {
    if (!buttons[i] || buttons[i].disabled) return false
    buttons.forEach((b, j) => {
      b.tabIndex = i === j ? 0 : -1
      b.setAttribute('aria-selected', String(i === j))
      panels[j].hidden = i !== j
    })
    change?.(i, panels[i])
    return true
  }
  buttons.forEach((b, i) => {
    b.addEventListener('click', () => select(i), life)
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
          if (select(j)) {
            buttons[j].focus()
            break
          }
        }
      },
      life
    )
  })
  if (!select(buttons.findIndex((b) => b.getAttribute('aria-selected') === 'true')))
    select(buttons.findIndex((b) => !b.disabled))
  return { select, destroy: () => life.abort() }
}

export function splitPane(root, { min = 24, max = 62, start = 35, change } = {}) {
  const grip = root.querySelector(':scope > [role="separator"]')
  const events = new AbortController()
  if (!grip || !(min > 0 && max < 100 && min < max))
    throw TypeError('Expected a vertical separator and percentage limits')
  grip.setAttribute('aria-orientation', 'vertical')
  grip.setAttribute('aria-valuemin', String(min))
  grip.setAttribute('aria-valuemax', String(max))
  let value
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
      if (e.button === 0) grip.setPointerCapture(e.pointerId)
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
        set(next)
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
  const items = [...dialog.querySelectorAll('[data-command]')]
  const status = dialog.querySelector('[role=status]')
  function filter() {
    const term = search.value.trim().toLowerCase()
    for (const el of items) el.hidden = !el.textContent.toLowerCase().includes(term)
    if (status)
      status.textContent = items.every((el) => el.hidden) ? 'No matches. Try another word.' : ''
  }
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
      const available = items.filter((b) => !b.hidden && !b.disabled)
      if (!available.length) return
      const i = available.indexOf(e.target)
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
  for (const b of items)
    b.addEventListener(
      'click',
      () => {
        dialog.close()
        run?.(b.dataset.command, b)
      },
      life
    )
  return {
    open,
    destroy: () => {
      life.abort()
      dialog.close()
    },
  }
}

export function toastQueue(root, { duration = 3000 } = {}) {
  const queue = []
  let timer
  function next() {
    timer = undefined
    root.textContent = queue.shift() || ''
    if (root.textContent) timer = setTimeout(next, duration)
  }
  return {
    push(text) {
      if (text) {
        queue.push(String(text))
        if (timer === undefined) next()
      }
    },
    destroy() {
      clearTimeout(timer)
      timer = undefined
      queue.length = 0
      root.textContent = ''
    },
  }
}
