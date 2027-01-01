// Optional, DOM-free on import. Use stable string or integer keys, never display order.
;(function (root) {
  'use strict'
  const locked = require('./locked.cjs')
  // Several lists and slots can share a notice. Each clears only its own warning.
  const warnings = new WeakMap()
  function collection(
    ids,
    { owned = [], initial, key, notice, change, total, unit = '', rewards, stale = 'drop' } = {}
  ) {
    if (!Array.isArray(ids) || !Array.isArray(owned)) throw new TypeError('Expected ID arrays')
    ids = ids.slice()
    const allowed = new Set(ids)
    if (
      allowed.size !== ids.length ||
      ids.some((id) => !(typeof id === 'string' && id.length) && !Number.isSafeInteger(id))
    )
      throw new TypeError('Expected unique string or integer IDs')
    // Use initial for imported/legacy lists. An explicitly owned array is shared by reference.
    const restore = (values) => new Set(values.filter((id) => allowed.has(id)))
    if (initial !== undefined) owned = Array.isArray(initial) ? [...restore(initial)] : []
    const warn = () => {
      if (!notice) return
      warnings.set(notice, (warnings.get(notice) ?? new Set()).add(key))
      notice.hidden = false
    }
    // Keep failed edits in memory. Retry them against the latest saved IDs on the next write.
    const pending = new Map()
    let raw
    function sync() {
      if (!key) return true
      try {
        const latest = root.localStorage.getItem(key)
        if (latest === raw) return true
        if (latest === null && raw === undefined) {
          raw = latest
          return true
        }
        const saved = latest === null ? [] : JSON.parse(latest)
        if (!Array.isArray(saved)) throw new TypeError()
        const merged = restore(saved)
        for (const [id, on] of pending) on ? merged.add(id) : merged.delete(id)
        owned.splice(0, owned.length, ...merged)
        raw = latest
        return true
      } catch {
        warn()
        return false
      }
    }
    function readOwned() {
      const ok = sync()
      // A save slot can restore an older ID list into this same array after mount.
      const valid = restore(owned)
      if (valid.size !== owned.length) {
        if (stale !== 'drop') throw new RangeError('Unknown or duplicate collection item')
        owned.splice(0, owned.length, ...valid)
      }
      return ok
    }
    readOwned()
    const has = (id) => owned.includes(id)
    const paint = () => {
      if (rewards)
        for (const button of rewards.querySelectorAll('button[data-unlock],button[data-unlock-count]')) {
          const { unlock: value, unlockCount: count } = button.dataset
          const open =
            count !== undefined
              ? /^[1-9]\d*$/.test(count) && owned.length >= Number(count)
              : value === '*'
              ? owned.length === ids.length
              : /^(0|[1-9]\d*)$/.test(value) && has(ids[Number(value)])
          button.disabled = !open
          button.dataset.state = open ? 'owned' : 'locked'
          const status = button.querySelector('[data-status]')
          if (status) status.textContent = open ? status.dataset.status || 'Unlocked' : 'Locked'
        }
      if (total) total.textContent = (owned.length + ' of ' + ids.length + ' ' + unit).trim()
    }
    function set(id, on) {
      if (!allowed.has(id)) return false
      const canWrite = readOwned()
      if (on === undefined) on = !has(id)
      const changed = has(id) !== on
      if (changed) {
        if (on) owned.push(id)
        else owned.splice(owned.indexOf(id), 1)
        if (key) pending.set(id, on)
      }
      if (canWrite && pending.size)
        try {
          const value = JSON.stringify(owned)
          root.localStorage.setItem(key, value)
          raw = value
          pending.clear()
          const failing = warnings.get(notice)
          if (failing?.delete(key) && !failing.size) notice.hidden = true
        } catch {
          warn()
        }
      if (changed) change?.(id, on)
      paint()
      return changed
    }
    const edit = (id, on) =>
      locked(key || null, () => raw, () => root.localStorage.getItem(key), () => set(id, on))
    // Reflect state without replacing an author's icon or changing the accessible name.
    function mark(button, id) {
      const on = has(id)
      button.setAttribute('aria-pressed', on)
      const label = on ? button.dataset.on : button.dataset.off
      if (label != null) button.textContent = label
    }
    paint()
    return {
      has,
      mark,
      refresh() {
        readOwned()
        paint()
      },
      add: (id) => set(id, true),
      remove: (id) => set(id, false),
      toggle: (id) => set(id),
      addAsync: (id) => edit(id, true),
      removeAsync: (id) => edit(id, false),
      toggleAsync: (id) => edit(id),
      get size() {
        return owned.length
      },
      get items() {
        return owned.slice()
      },
      get missing() {
        return ids.filter((id) => !has(id))
      },
    }
  }

  // Dataset entries can have scalar or multi-valued facets. Preserve the source order.
  function catalog(
    items,
    {
      search,
      searchFields,
      restoreOnShow = false,
      focusOnRemove,
      filters = {},
      predicates = {},
      rankBy,
      plurals = false,
      sort,
      saved,
      list,
      template,
      render,
      empty,
      total,
      change,
      params,
      only = () => false,
      [Symbol.for('playroom.pick')]: pick,
    } = {}
  ) {
    // Curly or straight apostrophes, accents and capitals all match.
    const plain = (text) => {
      const normalized = String(text).normalize('NFD').replace(/[\u0300-\u036f'‘’]/g, '').toLowerCase()
      if (!plurals) return normalized
      return normalized.replace(/\b[a-z]{3,}s\b/g, (word) => {
        if (/(ss|us|news|series|species)$/.test(word)) return word
        if (/[^aeiou]ies$/.test(word)) return word.slice(0, -3) + 'y'
        return word.replace(/(ch|sh|ss|x|z)es$|s$/, '$1')
      })
    }
    const isBox = (field) => field.type === 'checkbox'
    const read = (field) => (isBox(field) && !field.checked ? '' : field.value)
    const write = (field, value) => {
      if (isBox(field)) field.checked = value === field.value
      else field.value = value
    }
    const fields = { ...filters }
    if (search) fields.search = search
    if (sort) fields.order = sort
    const defaults = new Map()
    const events = []
    let visible = [], live = true
    // The visitor used a field. Only different results count as a change.
    function filter() {
      const before = visible
      update()
      if (visible.length !== before.length || visible.some((item, i) => item !== before[i]))
        pick?.('new', visible)
    }
    // Controls take their first values back after the reset event, unless a page cancels it.
    const onReset = (event) => setTimeout(() => live && !event.defaultPrevented && filter())
    for (const [name, field] of Object.entries(fields)) {
      defaults.set(field, read(field))
      const initial = params?.get(name)
      // Missing parameters preserve defaults. An empty value can clear a field.
      if (isBox(field)) {
        if (initial === '' || initial === field.value) write(field, initial)
      } else if (initial != null && (!field.options || [...field.options].some((o) => o.value === initial)))
        write(field, initial)
      const event = field === search ? 'input' : 'change'
      const { form } = field
      field.addEventListener(event, filter)
      form?.addEventListener('reset', onReset)
      events.push(() => {
        live = false
        field.removeEventListener(event, filter)
        form?.removeEventListener('reset', onReset)
      })
    }
    // Back can restore controls silently after pageshow. Compare against the latest draw.
    const watched = restoreOnShow && new Map()
    if (watched && defaults.size) {
      const view = defaults.keys().next().value.ownerDocument?.defaultView ?? root
      let timer
      const restore = () => {
        clearTimeout(timer)
        timer = setTimeout(() => {
          for (const [field, value] of watched)
            if (read(field) !== value) return update(previous)
        })
      }
      view.addEventListener?.('pageshow', restore)
      events.push(() => {
        view.removeEventListener?.('pageshow', restore)
        clearTimeout(timer)
      })
    }
    // New tiles replace the old ones. Keep focus on the same control of the same item.
    let tiles = [], focusing
    // Recover after the empty state, count and the page's change handler have settled.
    function removed(old, active, index, current) {
      const action = active.getAttribute('data-action')
      const neighbor = step => {
        if (!action) return null
        for (let i = step === 1 ? index : Math.min(index, current.length) - 1; current[i]; i += step) {
          const matches = current[i].roots.flatMap(root => [root, ...root.querySelectorAll('[data-action]')])
            .filter(el => el.localName === active.localName && el.type === active.type &&
              el.getAttribute('data-action') === action && !el.matches(':disabled,[aria-disabled="true"]') &&
              !el.closest('[hidden],[inert]'))
          if (matches.length === 1) return matches[0]
        }
        return null
      }
      const available = () => {
        const doc = list.ownerDocument
        return current === tiles && list.isConnected &&
          (!doc.activeElement || doc.activeElement === doc.body)
      }
      if (!available()) return
      focusing = true
      try {
        const target = typeof focusOnRemove === 'function'
          ? focusOnRemove({ key: old.key, index, action, control: active, next: neighbor(1), previous: neighbor(-1) })
          : focusOnRemove
        if (available()) target?.focus()
      } finally {
        focusing = false
      }
    }
    function draw(nodes) {
      const active = !focusing && list.getRootNode().activeElement
      const old = active && tiles.find((tile) => tile.roots.some((el) => el.contains(active)))
      const index = old && focusOnRemove ? tiles.indexOf(old) : -1
      // A fragment empties on insertion, so note its children first.
      tiles = nodes.map((node, i) => ({
        key: visible[i]?.id ?? visible[i],
        roots: node?.nodeType === 1 ? [node] : [...(node?.children ?? [])],
      }))
      list.replaceChildren(...nodes)
      if (!old) return
      const tile = tiles.find((candidate) => candidate.key === old.key)
      if (!tile) {
        const current = tiles
        return focusOnRemove ? () => removed(old, active, index, current) : undefined
      }
      // A reused ID doesn't make a checkbox and a submit button the same action.
      const keys = ['id', 'data-action', 'name', 'href', 'formaction', 'value']
      const controls = ({ roots }) => roots.flatMap(el => [el, ...el.querySelectorAll('*')])
        .filter(el => el.localName === active.localName && el.type === active.type &&
          keys.every(key => el.getAttribute(key) === active.getAttribute(key)))
      let before = controls(old), targets = controls(tile)
      if (!keys.some(key => active.getAttribute(key))) {
        const text = el => el.textContent.trim()
        if (before.length === 1 && targets.length === 1) {
          // Allow a state suffix (Add → Added), not an unrelated action.
          const a = text(active), b = text(targets[0])
          if (a !== b && !(a && b && (a.startsWith(b) || b.startsWith(a)))) return
        } else {
          const label = el => el.ariaLabel || text(el)
          const match = el => label(active) && label(el) === label(active)
          before = before.filter(match)
          targets = targets.filter(match)
        }
      }
      if (before.length !== 1 || targets.length !== 1) return
      focusing = true
      try {
        targets[0].focus({ preventScroll: true })
      } finally {
        focusing = false
      }
    }
    let previous
    function update(options = {}) {
      previous = options
      const { query = search?.value || '', where = {}, order = sort?.value, onlySaved = only() } = options
      const terms = plain(query).trim().split(/\s+/).filter(Boolean)
      const matches = {
        ...Object.fromEntries(Object.entries(filters).map(([k, f]) => [k, read(f)])),
        ...where,
      }
      if (watched) watched.clear()
      for (const [name, field] of Object.entries(fields)) {
        // An explicit query, sort or facet takes precedence over its attached field.
        if (watched && (field === search ? options.query === undefined :
          field === sort ? options.order === undefined : !Object.hasOwn(where, name)))
          watched.set(field, read(field))
        if (params) {
          const value = read(field)
          if (value === defaults.get(field)) params.delete(name)
          else params.set(name, value)
        }
      }
      visible = items.filter((item) => {
        if (onlySaved && !saved?.has(item.id)) return false
        for (const [key, value] of Object.entries(matches)) {
          if (value === '' || value == null) continue
          if (Object.hasOwn(predicates, key)) {
            if (!predicates[key](item, value)) return false
          } else {
            const fromField = !Object.hasOwn(where, key)
            if (![item[key]].flat().some((v) => v === value ||
              (fromField && typeof v === 'number' && String(v) === value))) return false
          }
        }
        if (!terms.length) return true
        const values = searchFields
          ? searchFields.map((key) => Object.hasOwn(item, key) ? item[key] : '')
          : Object.values(item)
        const text = plain(values.flat().join(' '))
        return terms.every((t) => text.includes(t))
      })
      if (order && order !== 'featured') {
        const desc = order.startsWith('-')
        const field = desc ? order.slice(1) : order
        const compare = (a, b) => {
          const gap = typeof a === 'number' && typeof b === 'number' ? a - b : NaN
          return Number.isNaN(gap)
            ? String(a).localeCompare(String(b), undefined, { numeric: true })
            : gap
        }
        visible.sort(
          (a, b) =>
            (desc ? -1 : 1) * compare(a[field], b[field]) ||
            String(a.name).localeCompare(String(b.name))
        )
      } else if (!order && rankBy && terms.length) {
        const term = terms.join(' ')
        const score = (row) => {
          const title = plain(row[rankBy] ?? '')
          return title === term ? 2 : terms.every((word) => title.includes(word)) ? 1 : 0
        }
        visible.sort((a, b) => score(b) - score(a))
      }
      let recover
      if (list && (render || template))
        recover = draw(
          visible.map((item) => {
            if (!template) return render(item)
            const entry = template.content.firstElementChild.cloneNode(true)
            for (const el of entry.querySelectorAll('[data-field]'))
              el.textContent = item[el.dataset.field] ?? ''
            render?.(item, entry)
            return entry
          })
        )
      if (empty) empty.hidden = !!visible.length
      if (total) total.textContent = visible.length + ' of ' + items.length
      change?.(visible)
      recover?.()
      return visible
    }
    function reset() {
      for (const [field, value] of defaults) write(field, value)
      return update()
    }
    return {
      update,
      reset,
      // A callback-only redraw reuses both the last source and the active query.
      replace(next = items, options = previous) {
        items = next
        return update(options)
      },
      destroy: () => events.forEach((off) => off()),
      get visible() {
        return visible.slice()
      },
    }
  }

  // A fixed set of ordinary buttons or a native select can drive a detail view.
  function inspector(
    source,
    {
      initial = 0,
      previous,
      next,
      wrap = false,
      title,
      position,
      preview,
      details = {},
      change,
      listen = true,
      [Symbol.for('playroom.pick')]: pick,
    } = {}
  ) {
    // A custom element may also expose a configuration property named options.
    const selectOptions = (source.localName === 'select' || !source.localName) && source.options
    const items = [...(selectOptions || source.querySelectorAll('button'))]
    const count = items.length
    const events = []
    let current
    const on = (node, event, fn) => {
      if (!node) return
      node.addEventListener(event, fn)
      events.push(() => node.removeEventListener(event, fn))
    }
    function neighbor(step) {
      for (let offset = 1; offset < count; offset++) {
        const i = current + step * offset
        const index = wrap ? (i + count) % count : i
        if (items[index] && !items[index].disabled) return index
      }
      return -1
    }
    function select(i) {
      if (!Number.isInteger(i)) return false
      if (i < 0 || i >= count) return false
      const item = items[i]
      if (!item || item.disabled) return false
      current = i
      if (selectOptions) source.selectedIndex = i
      else if (listen) items.forEach((b, j) => b.setAttribute('aria-pressed', j === i))
      if (previous) previous.disabled = neighbor(-1) === -1
      if (next) next.disabled = neighbor(1) === -1
      if (title)
        title.textContent =
          item.dataset.name ||
          item.title ||
          item.textContent.trim() ||
          item.getAttribute('aria-label')
      if (position) position.textContent = i + 1 + ' of ' + count
      if (preview) {
        const art = item.firstElementChild
        if (preview.tagName === 'IMG') {
          preview.hidden = !art?.src
          if (art?.src) {
            preview.src = art.src
            preview.alt = item.dataset.alt || art.alt || ''
          }
        } else preview.replaceChildren(...(art ? [art.cloneNode(true)] : []))
      }
      for (const [name, field] of Object.entries(details))
        field.textContent = item.dataset[name] || ''
      change?.(i, item)
      return true
    }
    if (!count || !select(initial)) throw new RangeError('Expected an item to inspect')
    // The visitor's own input, as against select() from the page.
    function choose(i) {
      const from = current
      if (select(i)) pick?.(current === from ? 'again' : 'new', current, items[current])
    }
    if (listen) {
      if (selectOptions) on(source, 'change', () => choose(source.selectedIndex))
      else items.forEach((b, i) => on(b, 'click', () => choose(i)))
    }
    on(previous, 'click', () => choose(neighbor(-1)))
    on(next, 'click', () => choose(neighbor(1)))
    return {
      select,
      get current() {
        return current
      },
      destroy: () => events.forEach((off) => off()),
    }
  }
  // The standalone bundle also exposes these through globalThis.Playroom.
  module.exports = { collection, catalog, inspector }
})(globalThis)
