import { ownedButtons } from '../owned-buttons.mjs'
import { claimHash } from './hash-owner.mjs'

// Each classic bundle includes its own module copy. Store a non-enumerable
// claim on the actual input so a wrapper and its native select share a claim.
const owner = Symbol.for('playroom.selection.owner')

// Link choices, not all changes. A map measures on resize, a sequence reports
// an item and a picker reports an index. Only keys cross control boundaries.
function check(ok, message) {
  if (!ok) throw new TypeError('linkControls: ' + message)
}

const off = node => node?.matches(':disabled')

function member(host, name) {
  const tag = host?.localName
  const native = tag === 'select' || tag === 'pr-select'
  const map = tag === 'pr-connected'
  const steps = tag === 'pr-sequence'
  const tabs = tag === 'pr-tabs'
  const picker = tag === 'pr-picker'
  const label = name + ' <' + (tag || 'missing control') + '>' + (host?.id ? ' #' + host.id : '')
  check(native || map || steps || tabs || picker, label + ' cannot share a selection')
  const select = () => tag === 'select' ? host : host.querySelector('select')
  const buttons = () => ownedButtons(host.control, tabs ? '[role="tab"]' : 'button')
  let keys
  function read() {
    if (native) {
      const el = select()
      check(el && !el.multiple, label + ' needs one single-choice select')
      keys = Array.from(el.options, option => option.value)
    } else if (map) {
      check(host.options?.directory?.mode !== 'commands', label + ' needs selectable locations, not commands')
      keys = host.controller.report.controls.map(item => item.key)
    } else if (steps) {
      const items = host.options?.items
      check(Array.isArray(items), label + ' needs an array of keys in options.items')
      keys = items.slice()
    } else {
      keys = buttons().map(button => button.dataset.key)
    }
    check(keys.length && keys.every(key => typeof key === 'string' && key.trim()),
      label + (steps ? ' needs string keys in options.items' : native ? ' needs option values' : ' needs data-key on each button'))
    const unique = new Set()
    for (const key of keys) {
      check(!unique.has(key), label + ' repeats key "' + key + '"')
      unique.add(key)
    }
    return keys
  }
  return {
    host, name, label, read,
    field: native ? select : null,
    layout: map && (() => {
      const controls = host.controller?.report.controls
      return !keys || !controls || (keys.length === controls.length && controls.every(c => keys.includes(c.key)))
    }),
    event: native ? 'change' : map ? 'pr-activate' : 'pr-change',
    ready: () => native || !!host.controller,
    key(event) {
      if (event.target !== (native ? select() : host)) return
      // From code. A cleared or unknown key leaves the group alone.
      if (event.type === 'pr-pick') return keys.includes(event.detail.key) ? event.detail.key : undefined
      if (native) return select().value
      if (map) return event.detail.key
      if (steps) return event.detail.value
      // Read the pressed button itself. A redraw may have reordered the keys.
      return (picker && event.detail.args?.[1]?.dataset.key) || keys[event.detail.value]
    },
    // An automatic link passes over a disabled select, or a control with every
    // button off. A link made by hand refuses the choice, as it always has.
    enabled(key, auto) {
      const i = keys.indexOf(key)
      if (i < 0) return false
      // An option that is off by itself stays off, whatever its select does.
      if (native) return !select().options[i]?.matches(auto ? 'option[disabled],optgroup[disabled] *' : ':disabled')
      if (map) return host.controller.report.controls.some(item => item.key === key)
      const all = buttons()
      return steps || !off(picker ? all.find(button => button.dataset.key === key) : all[i]) || (auto && all.every(off))
    },
    write(key) {
      const controller = host.controller
      const index = keys.indexOf(key)
      if (native) select().value = key
      else if (map) {
        if (controller.report.selected !== key) controller.select(key)
      } else if (picker && controller.selectKey) controller.selectKey(key)
      else if (tabs || controller.index !== index) controller.select(index, { silent: true })
    },
  }
}

// A group has one key and one or more views. Each view can use a different
// order. Never replace an author's options, controllers or event handlers.
export function linkControls(groups, { initial = {}, render, onChange, hash, signal } = {}, owns) {
  const names = Object.keys(groups)
  check(names.length, 'provide at least one group')
  check(!hash || /^[\w-]+$/.test(hash), 'hash must be a simple prefix without #')
  const members = names.flatMap(name => {
    const controls = Array.isArray(groups[name]) ? groups[name] : [groups[name]]
    check(controls.length, name + ' has no controls')
    return controls.map(host => member(host, name))
  })
  const hosts = members.map(m => m.host)
  check(new Set(hosts).size === hosts.length, 'a control can belong to only one group')
  const win = hosts[0].ownerDocument.defaultView
  for (const name of Object.keys(initial)) check(names.includes(name), 'unknown group "' + name + '"')
  const life = new AbortController()
  const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: life.signal })
  const prefix = '#' + hash + '/'
  let lastHash = hash && win.location.hash
  const trees = new Set()
  const claims = []
  let value, defaults, work, busy = false
  const ready = () => members.every(m => m.ready())
  // Only an automatic owner passes a claim check.
  const allowed = next => members.every(m => m.enabled(next[m.name], owns))
  function paint(next, source = null) {
    if (busy || life.signal.aborted || !ready()) return false
    const valid = allowed(next)
    if (!valid && !value) return false
    busy = true
    try {
      const previous = value
      if (valid) value = Object.freeze(next)
      for (const m of members) m.write(value[m.name])
      if (!valid) return false
      if (source && hash) {
        win.location.hash = prefix + names.map(n => encodeURIComponent(value[n])).join('/')
        // hashchange is queued. A later restore must win over our own pending event.
        lastHash = win.location.hash
      }
      // Rendering also handles repeats and restoration. Start work only for
      // real input, once per group update even when a reset changed several keys.
      const changed = onChange && previous && names.filter(n => previous[n] !== value[n])
      if (!source || changed?.length) work?.abort()
      if (life.signal.aborted) return false
      render?.(value, source)
      if (source && changed?.length && !life.signal.aborted) {
        work = new AbortController()
        onChange(value, { previous, changed, source, signal: work.signal })
      }
      return true
    } finally {
      busy = false
    }
  }
  function saved() {
    if (!hash || !win.location.hash.startsWith(prefix)) return defaults
    const parts = win.location.hash.slice(prefix.length).split('/')
    if (parts.length !== names.length) return defaults
    let next
    try {
      next = Object.fromEntries(names.map((n, i) => [n, decodeURIComponent(parts[i])]))
    } catch {
      return defaults
    }
    return allowed(next) ? next : defaults
  }
  function restore(patch) {
    if (!value || !patch || Object.keys(patch).some(n => !names.includes(n))) return false
    return paint({ ...value, ...patch })
  }
  // The browser resets fields after dispatching reset, without a change event.
  // Reconcile the whole form in one render. Honor prevented resets and teardown.
  function reset(event) {
    const form = event.target
    if (!members.some(m => m.field?.()?.form === form)) return
    win.setTimeout(() => {
      if (event.defaultPrevented || life.signal.aborted || !value) return
      const next = { ...value }
      let source
      for (const m of members) {
        const field = m.field?.()
        if (field?.form !== form || next[m.name] === field.value) continue
        next[m.name] = field.value
        source = m.host
      }
      if (source) paint(next, source)
    })
  }
  function sync(resumed) {
    if (life.signal.aborted || !ready()) return
    const first = new Map()
    for (const m of members) {
      const keys = m.read()
      // A form can appear outside the widget after mount or acquire its ID
      // later. Capture in the current document or shadow tree and use the
      // field's live form association when the reset actually occurs.
      const tree = m.field?.().getRootNode()
      if (tree && !trees.has(tree)) {
        trees.add(tree)
        tree.addEventListener('reset', reset, { capture: true, signal: life.signal })
      }
      if (!first.has(m.name)) first.set(m.name, new Set(keys))
      const expected = first.get(m.name)
      const actual = new Set(keys)
      for (const key of expected) check(actual.has(key), m.label + ' is missing key "' + key + '"')
      for (const key of actual) check(expected.has(key), m.label + ' has unexpected key "' + key + '"')
    }
    if (value) {
      check(allowed(value), 'the current selection is no longer available')
      // A field takes every write, even while off. On resume, one that differs was
      // given its value since, by the app or the browser. Only buttons catch up.
      for (const m of members) if (!resumed || !m.field) m.write(value[m.name])
      return
    }
    defaults = Object.fromEntries(names.map(n => [n, (Object.hasOwn(initial, n) ? initial[n] : null) ?? first.get(n).values().next().value]))
    check(allowed(defaults), 'choose an enabled initial key in each group')
    // The first render can reveal a whole hidden panel. Measure newly visible
    // maps now so they never paint their temporary zero-width menu.
    const hidden = hosts.filter(host => host.localName === 'pr-connected' && !host.control.clientWidth)
    paint(saved())
    for (const host of hidden) if (host.control?.clientWidth) host.controller?.refresh()
  }
  function destroy() {
    for (const node of claims) delete node[owner]
    claims.length = 0
    life.abort()
    work?.abort()
    trees.clear()
    signal?.removeEventListener('abort', destroy)
  }
  // An automatic owner calls sync(true) to repeat the choice to buttons that come back.
  const api = { get value() { return value }, restore, destroy, sync }
  if (signal?.aborted) return api
  try {
    if (hash) claimHash(win, 'linkControls #' + hash, life.signal)
    for (const m of members) {
      const node = m.field?.() || m.host
      if (node[owner]) check(false, m.label + ' is already linked by "' + node[owner] +
        '". Use one owner. Destroy the previous link or remove data-pr-link before mounting.')
      Object.defineProperty(node, owner, { value: m.name, configurable: true })
      claims.push(node)
    }
  } catch (error) {
    destroy()
    throw error
  }
  signal?.addEventListener('abort', destroy, { once: true })
  for (const m of members) {
    // Automatic links retire changed members in capture phase. An explicit
    // link has fixed keys, so a different frame must fail before more input.
    if (m.layout) listen(m.host, 'pr-change', event => {
      if (event.target !== m.host || m.layout()) return
      destroy()
      const error = new TypeError('linkControls: ' + m.label + ' changed keys. Keep the same keys in both frames and reconnect.')
      m.host.dispatchEvent(new CustomEvent('pr-error', { bubbles: true, composed: true, detail: { error } }))
    })
    const resync = event => {
      if (event.target !== m.host) return
      try {
        sync()
      } catch (error) {
        destroy()
        m.host.dispatchEvent(new CustomEvent('pr-error', { bubbles: true, composed: true, detail: { error } }))
      }
    }
    listen(m.host, 'pr-ready', resync)
    // An automatic owner rescans on its own. An explicit link rereads the buttons.
    if (!owns) listen(m.host, 'pr-redraw', resync)
    for (const type of [m.event, 'pr-pick']) listen(m.host, type, event => {
      const code = type === 'pr-pick'
      if (!value || (busy && !code) || !ready()) return
      // An earlier listener can move the event target before a DOM observer
      // gets its turn. Never apply the event to the source's previous scope.
      if (owns && !owns(m.host)) return
      const key = m.key(event)
      if (key === undefined) return
      if (!code) return paint({ ...value, [m.name]: key }, m.host)
      // Code moves the group without a report or an address. A select() inside
      // render or onChange waits for this paint. The link's own writes match.
      const follow = () => value[m.name] !== key && paint({ ...value, [m.name]: key })
      if (value[m.name] !== key) busy ? queueMicrotask(follow) : follow()
    })
  }
  if (hash) listen(win, 'hashchange', () => {
    const current = win.location.hash
    if (current === lastHash) return
    lastHash = current
    if (!value || (current && !current.startsWith(prefix))) return
    const next = saved()
    if (names.some(n => next[n] !== value[n])) paint(next)
  })
  try {
    sync()
  } catch (error) {
    destroy()
    throw error
  }
  return api
}
