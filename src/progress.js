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
  function saveSlot(key, initial, { storage, validate = () => true, notice, onStatus, sets = [], latest: newest = [] } = {}) {
    const seed = JSON.stringify(initial)
    const fresh = () => JSON.parse(seed)
    const data = fresh()
    // Keep the record format unchanged. Compare to this tab's last successful read/write.
    let raw, status, baseline = seed
    // Fields both tabs changed: name to the other tab's value. Only these are held back.
    let held = new Map()
    function report(state) {
      const previous = status
      status = state
      const ok = state === 'saved' || state === 'empty'
      if (state !== previous && !notice && !onStatus && (state === 'conflict' || state === 'partial'))
        console.warn('Playroom save ' + state + '. Review conflicts before reloading.')
      if (notice) {
        notice.hidden = ok
        notice.textContent =
          state === 'memory'
            ? 'Storage unavailable. Changes will last for this visit.'
            : state === 'invalid'
            ? 'This save could not be read or validated.'
            : state === 'partial'
            ? 'Some changes saved. Another tab edited the same field. Review your changes.'
            : state === 'conflict'
            ? 'Another tab changed this save. Your edits are still here. Review before reloading.'
            : ''
      }
      if (state !== previous) onStatus?.(state)
      return ok
    }
    function record(source) {
      const value = fresh()
      if (!source || typeof source !== 'object' || Array.isArray(source)) throw new TypeError()
      for (const name of Object.keys(value)) {
        if (!Object.hasOwn(source, name)) continue
        const field = source[name]
        const sample = value[name]
        // A null seed explicitly declares a nullable JSON field.
        if (sample !== null && (field === null || typeof field !== typeof sample ||
            Array.isArray(field) !== Array.isArray(sample))) throw new TypeError()
        if ((typeof field === 'number' && !Number.isFinite(field)) || JSON.stringify(field) === undefined)
          throw new TypeError()
        value[name] = field
      }
      for (const name of sets) {
        const list = value[name]
        if (!Array.isArray(list) || new Set(list).size !== list.length ||
            list.some((id) => !(typeof id === 'string' && id) && !Number.isSafeInteger(id)))
          throw new TypeError()
      }
      if (!validate(value)) throw new TypeError()
      return value
    }
    // A mounted path or collection may keep a reference to one of these arrays.
    function apply(value) {
      for (const name of Object.keys(data)) {
        if (value[name] !== data[name] && Array.isArray(value[name]) && Array.isArray(data[name])) {
          data[name].splice(0, data[name].length, ...value[name])
          value[name] = data[name]
        }
        delete data[name]
      }
      Object.assign(data, value)
    }
    function read() {
      if (storage === undefined) storage = root.localStorage
      return storage.getItem(key)
    }
    function refresh() {
      let latest
      try {
        latest = read()
      } catch {
        return report('memory')
      }
      try {
        const next = latest == null ? fresh() : record(JSON.parse(latest))
        baseline = JSON.stringify(next)
        apply(next)
      } catch {
        // An explicit first save can repair a broken initial record. A failed refresh
        // must not give a stale tab permission to overwrite a newly damaged record.
        if (!status) raw = latest
        return report('invalid')
      }
      raw = latest
      held = new Map()
      return report(raw == null ? 'empty' : 'saved')
    }
    refresh()
    const restored = status === 'saved'

    function merge(local, remote) {
      const base = JSON.parse(baseline)
      const clashes = new Map()
      for (const name of Object.keys(base)) {
        const before = base[name], mine = local[name], theirs = remote[name]
        if (JSON.stringify(mine) === JSON.stringify(before)) local[name] = theirs
        else if (JSON.stringify(theirs) !== JSON.stringify(before) &&
                 JSON.stringify(mine) !== JSON.stringify(theirs)) {
          if (newest.includes(name)) continue
          if (!sets.includes(name)) {
            clashes.set(name, theirs)
            local[name] = theirs
            continue
          }
          // Merge only explicit ID sets. Ordered lists are atomic fields.
          local[name] = theirs.filter((id) => !before.includes(id) || mine.includes(id))
            .concat(mine.filter((id) => !before.includes(id) && !theirs.includes(id)))
        }
      }
      return clashes
    }
    function save() {
      let clashes = new Map()
      const mine = Object.create(null)
      let latest, next, json
      try {
        latest = read()
      } catch {
        return report('memory')
      }
      try {
        next = record(data)
        if (latest !== raw || held.size) {
          // Clearing another tab's save takes precedence over a stale auto-save.
          if (latest == null) return report('conflict')
          const draft = JSON.parse(JSON.stringify(next))
          clashes = merge(next, record(JSON.parse(latest)))
          for (const name of clashes.keys()) mine[name] = draft[name]
          next = record(next)
        }
        json = JSON.stringify(next)
      } catch {
        return report('invalid')
      }
      try {
        if (json !== latest) storage.setItem(key, json)
        if (storage.getItem(key) !== json) return report('conflict')
      } catch {
        return report('memory')
      }
      const before = JSON.parse(baseline)
      const base = JSON.parse(json)
      for (const name of clashes.keys()) base[name] = before[name]
      raw = json
      baseline = JSON.stringify(base)
      held = clashes
      apply({ ...next, ...mine })
      return report(!held.size ? 'saved' : json === latest ? 'conflict' : 'partial')
    }
    function reset() {
      try {
        const latest = read()
        if (latest != null && latest !== raw) return report('conflict')
        storage.removeItem(key)
      } catch {
        apply(fresh())
        return report('memory')
      }
      raw = null
      held.clear()
      baseline = seed
      apply(fresh())
      return report('empty')
    }
    // Coordinate simultaneous writers in secure contexts. Sync writes can only detect staleness.
    async function locked(write) {
      const locks = root.navigator?.locks
      if (!locks) return write()
      const name = 'playroom:' + key
      const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
      const before = raw
      async function commit(waiting) {
        // The lock manager and storage replication use different queues. A queued
        // writer may receive the lock before the preceding commit reaches its tab.
        if (waiting) {
          try {
            // A no-op, failed write or reset of an empty key sends no storage event.
            const deadline = Date.now() + 1000
            while (read() === before && Date.now() < deadline)
              await delay(16)
          } catch { /* The ordinary write path reports storage errors. */ }
        } else await delay(32)
        once()
        await delay(16)
        return result
      }
      // A page on its way out cannot wait for its turn. Write once, now or as it leaves.
      let result
      const once = () => (result ??= write())
      root.addEventListener?.('pagehide', once)
      try {
        return await locks.request(name, { ifAvailable: true }, lock =>
          lock ? commit(false) : locks.request(name, () => commit(true))
        )
      } finally {
        root.removeEventListener?.('pagehide', once)
      }
    }
    return {
      data,
      restored,
      save,
      reset,
      refresh,
      // The visitor chose this tab's value. The next save may replace the other one.
      keep(name) {
        if (!held.has(name)) return
        const base = JSON.parse(baseline)
        base[name] = held.get(name)
        held.delete(name)
        baseline = JSON.stringify(base)
      },
      get conflicts() {
        return JSON.parse(JSON.stringify(Object.fromEntries(held)))
      },
      saveAsync: () => locked(save),
      resetAsync: () => locked(reset),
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
  if (typeof module === 'object' && module.exports) module.exports = { path, saveSlot, pages, indices }
  else root.Playroom = Object.assign(root.Playroom || {}, { path, saveSlot, pages, indices })
})(globalThis)
