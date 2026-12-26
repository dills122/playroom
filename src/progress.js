// Optional helpers. Nothing reads the DOM or storage until a component is mounted.
;(function (root) {
  'use strict'

  function indices(list, size) {
    return (
      Array.isArray(list) &&
      new Set(list).size === list.length &&
      list.every((i) => Number.isInteger(i) && i >= 0 && i < size)
    )
  }

  // Flat JSON records. Preserve the original key and ignore fields the site did not opt into.
  function saveSlot(key, initial, { storage, validate = () => true, notice } = {}) {
    const seed = JSON.stringify(initial)
    const fresh = () => JSON.parse(seed)
    let data = fresh()
    let restored = false
    let status = 'empty'
    function report(state) {
      status = state
      if (notice) {
        notice.hidden = state !== 'memory' && state !== 'invalid'
        notice.textContent =
          state === 'memory'
            ? 'Storage unavailable. Changes will last for this visit.'
            : state === 'invalid'
            ? 'This save could not be read. Starting fresh.'
            : ''
      }
      return state === 'saved' || state === 'empty'
    }
    function record(source) {
      const value = fresh()
      if (!source || typeof source !== 'object' || Array.isArray(source)) throw new TypeError()
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(source, key)) continue
        const field = source[key]
        if (
          typeof field !== typeof value[key] ||
          Array.isArray(field) !== Array.isArray(value[key]) ||
          (field === null) !== (value[key] === null)
        )
          throw new TypeError()
        value[key] = field
      }
      if (!validate(value)) throw new TypeError()
      return value
    }
    let raw
    try {
      if (storage === undefined) storage = root.localStorage
      raw = storage.getItem(key)
      report('empty')
    } catch {
      report('memory')
    }
    if (raw != null) {
      try {
        data = record(JSON.parse(raw))
        restored = true
        report('saved')
      } catch {
        report('invalid')
      }
    }
    function save() {
      let json
      try {
        json = JSON.stringify(record(data))
      } catch {
        return report('invalid')
      }
      try {
        storage.setItem(key, json)
        return report('saved')
      } catch {
        return report('memory')
      }
    }
    function reset() {
      const defaults = fresh()
      for (const field of Object.keys(data)) {
        if (Array.isArray(defaults[field]) && Array.isArray(data[field])) {
          data[field].splice(0, data[field].length, ...defaults[field])
          defaults[field] = data[field]
        }
        delete data[field]
      }
      Object.assign(data, defaults)
      try {
        storage.removeItem(key)
        return report('empty')
      } catch {
        return report('memory')
      }
    }
    return {
      data,
      restored,
      save,
      reset,
      get status() {
        return status
      },
    }
  }

  // A single array is the source of truth for check marks, the count and the next stop.
  function path(
    root,
    { labels, done = [], ordered = false, total, unit = '', progress, onSelect } = {}
  ) {
    if (labels)
      root.replaceChildren(
        ...labels.map((label) => {
          const button = root.ownerDocument.createElement('button')
          button.type = 'button'
          button.textContent = label
          return button
        })
      )
    const buttons = [...root.querySelectorAll('button')]
    const names = buttons.map((b) => b.getAttribute('aria-label') || b.textContent.trim())
    const size = buttons.length
    const valid = (i) => Number.isInteger(i) && i >= 0 && i < size
    if (!size || !indices(done, size))
      throw new RangeError('Expected buttons and unique, in-range stop indices')
    let current = Math.max(
      0,
      buttons.findIndex((_, i) => !done.includes(i))
    )
    function paint() {
      const first = buttons.findIndex((_, i) => !done.includes(i))
      buttons.forEach((b, i) => {
        const earned = done.includes(i)
        if (ordered) b.disabled = !earned && i !== first
        b.toggleAttribute('data-earned', earned)
        if (i === current) b.setAttribute('aria-current', 'step')
        else b.removeAttribute('aria-current')
        b.setAttribute('aria-label', names[i] + (earned ? ' · complete' : b.disabled ? ' · locked' : ''))
        b.title = names[i]
      })
      if (total) total.textContent = (done.length + ' / ' + size + ' ' + unit).trim()
      if (progress) {
        progress.max = size
        progress.value = done.length
      }
    }
    function select(i) {
      if (!valid(i) || buttons[i].disabled) return false
      current = i
      paint()
      return true
    }
    function click(event) {
      const i = buttons.indexOf(event.target.closest('button'))
      if (select(i)) onSelect?.(i)
    }
    root.addEventListener('click', click)
    paint()
    return {
      select,
      done,
      get current() {
        return current
      },
      get next() {
        for (let n = 1; n <= size; n++) {
          const i = (current + n) % size
          if (!done.includes(i) && !buttons[i].disabled) return i
        }
        return -1
      },
      complete(i = current) {
        if (!valid(i) || buttons[i].disabled || done.includes(i)) return false
        done.push(i)
        paint()
        return true
      },
      reset() {
        done.length = 0
        current = 0
        paint()
      },
      destroy() {
        root.removeEventListener('click', click)
      },
    }
  }

  // Fragment links retain native history. Never intercept clicks or rewrite the URL.
  function pages(container, { resolve = (hash) => hash, change } = {}) {
    const doc = container.ownerDocument
    const win = doc.defaultView
    const panels = [...container.querySelectorAll('[data-page]')]
    if (!panels.length) throw new Error('Expected at least one [data-page] view')
    const links = [...container.querySelectorAll('.pr-nav a[href^="#"]')]
    const original = panels.map((p) => p.hidden)
    const active = links.map((link) => link.getAttribute('aria-current'))
    function show(event) {
      const hash = win.location.hash.slice(1)
      const key = resolve(hash)
      const match = panels.find((p) => p.dataset.page === key)
      if (!match && hash && event && doc.getElementById(hash)) return
      const panel = match || panels[0]
      const name = panel.dataset.page
      for (const p of panels) p.hidden = p !== panel
      for (const link of links) {
        if (link.hash === '#' + (match && hash ? hash : name)) link.setAttribute('aria-current', 'page')
        else link.removeAttribute('aria-current')
      }
      change?.(name, hash, panel)
      if (event) {
        const heading = panel.querySelector('h1,h2,h3,h4,h5,h6') || panel
        if (!heading.hasAttribute('tabindex')) {
          heading.tabIndex = -1
          heading.addEventListener('blur', () => heading.removeAttribute('tabindex'), { once: true })
        }
        heading.focus()
      }
    }
    show()
    win.addEventListener('hashchange', show)
    return () => {
      win.removeEventListener('hashchange', show)
      panels.forEach((p, i) => (p.hidden = original[i]))
      links.forEach((link, i) =>
        active[i] == null
          ? link.removeAttribute('aria-current')
          : link.setAttribute('aria-current', active[i])
      )
    }
  }
  const api = { path, saveSlot, pages, indices }
  if (typeof module === 'object' && module.exports) module.exports = api
  else root.Playroom = Object.assign(root.Playroom || {}, api)
})(globalThis)
