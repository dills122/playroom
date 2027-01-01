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
    // pr-pick covers what pr-change leaves out: repeats and calls from code. A
    // map reports a press as pr-activate.
    events: native ? ['change'] : map ? ['pr-activate', 'pr-pick'] : ['pr-change', 'pr-pick'],
    ready: () => native || !!host.controller,
    key(event) {
      if (event.target !== (native ? select() : host)) return
      if (native) return select().value
      if (map) return event.type === 'pr-activate' ? event.detail.key
        : event.detail.visitor ? undefined : event.detail.value.selected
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
      // During a joint redraw read() sees the new order while the old tab
      // controller still owns its original buttons. pr-ready will resync it.
      if (tabs && controller.stale?.()) return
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
  const pending = new Map()
  let input
  // A page listener can call select() before the original press reaches us.
  // Remember the enclosing DOM event, including a reset button outside the widget.
  function capture(event) {
    // A sequence or map may put its controls outside the custom element.
    const target = event.target
    if (!target?.closest || !(target.closest('[type=reset]') ||
      members.some(({ host }) => host.contains(target) ||
        host.localName === 'pr-sequence' && [host.options?.previous, host.options?.next].some(b => b?.contains(target)) ||
        host.localName === 'pr-connected' && host.options?.directory?.root?.contains?.(target)))) return
    remember(event)
  }
  function remember(event) {
    // A handler can dispatch more input synchronously. Keep the outer event
    // until its remaining handlers (including the original choice) have run.
    if (input?.eventPhase) return
    input = event
    win.setTimeout(() => { if (input === event) input = null })
  }
  let value, defaults, work, saving, writing, busy = false
  const ready = () => members.every(m => m.ready())
  // Only an automatic owner passes a claim check.
  const allowed = next => members.every(m => m.enabled(next[m.name], owns))
  // A sync after a DOM redraw echoes the previous key back through pr-pick.
  // Mark it just like a normal paint so it cannot cancel a queued page choice.
  function write(m) {
    const outer = writing
    writing = m
    try { m.write(value[m.name]) } finally { writing = outer }
  }
  function paint(next, source = null, program, fallback) {
    if (busy || life.signal.aborted || !ready()) return false
    const valid = allowed(next)
    if (!valid && !value) return false
    busy = true
    try {
      const previous = value
      if (valid) value = Object.freeze(next)
      for (const m of members) write(m)
      if (!valid) return false
      if (source && hash) {
        win.location.hash = prefix + names.map(n => encodeURIComponent(value[n])).join('/')
        // hashchange is queued. A later restore must win over our own pending event.
        lastHash = win.location.hash
      }
      // Rendering also handles repeats and restoration. Start work only for
      // real input, once per group update even when a reset changed several keys.
      const changed = onChange && previous && names.filter(n => previous[n] !== value[n] && !fallback?.has(n))
      // A dependent field can follow this choice from code. That write
      // supersedes work for its own key, never the original visitor's save.
      if (program !== undefined ? saving?.includes(program) : !source || changed?.length) work?.abort()
      if (life.signal.aborted) return false
      render?.(value, source)
      if (source && changed?.length && !life.signal.aborted) {
        work = new AbortController()
        saving = changed
        onChange(value, { previous, changed, source, signal: work.signal })
      }
      return true
    } finally {
      writing = undefined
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
    for (const name of Object.keys(patch)) pending.delete(name)
    return paint({ ...value, ...patch })
  }
  // The browser resets fields after dispatching reset, without a change event.
  // Reconcile the whole form in one render. Honor prevented resets and teardown.
  function reset(event) {
    const form = event.target
    if (!members.some(m => m.field?.()?.form === form)) return
    remember(event)
    // A trusted click may already have queued a write before reset fires.
    // Let the reset win unless the page prevents the browser's default.
    for (const m of members) {
      const write = pending.get(m.name)
      if (write && m.field?.()?.form === form) write.reset = event
    }
    win.setTimeout(() => {
      if (event.defaultPrevented || life.signal.aborted || !value) return
      const next = { ...value }
      const resetNames = new Set()
      const fallback = new Set()
      let source
      for (const m of members) {
        const field = m.field?.()
        if (field?.form !== form) continue
        resetNames.add(m.name)
        pending.delete(m.name)
        // Browsers may reset to a disabled selected option. Use this menu's
        // order and the live availability of every partner, even when a reset
        // listener disabled the default. A fallback is not a visitor choice.
        const accepts = key => members.every(other => other.name !== m.name || other.enabled(key, owns))
        if (!accepts(field.value)) {
          const option = Array.from(field.options).find(o => accepts(o.value))
          next[m.name] = option?.value ?? value[m.name]
          fallback.add(m.name)
        } else {
          next[m.name] = field.value
          fallback.delete(m.name)
          if (value[m.name] !== field.value) source = m.host
        }
      }
      if (source || fallback.size) paint(next, source, undefined, fallback)
      // A reset handler may have moved a partner even if the field was
      // already at its default. Repair only those groups, without a save.
      else if (ready()) for (const m of members)
        if (!m.field && resetNames.has(m.name)) write(m)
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
      const tree = m.host.getRootNode()
      if (tree && !trees.has(tree)) {
        trees.add(tree)
        tree.addEventListener('reset', reset, { capture: true, signal: life.signal })
        for (const type of ['click', 'keydown', 'input', 'change'])
          tree.addEventListener(type, capture, { capture: true, signal: life.signal })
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
      for (const m of members) if (!resumed || !m.field) write(m)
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
    pending.clear()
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
    if (m.layout) listen(m.host, 'pr-update', event => {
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
    for (const type of m.events) listen(m.host, type, event => {
      // A new choice is followed on pr-change, after listeners added before this one.
      if (!value || !ready() || (type === 'pr-pick' && event.detail.change)) return
      const code = type === 'pr-pick' && !event.detail.visitor
      if (busy && !code) return
      // An earlier listener can move the event target before a DOM observer
      // gets its turn. Never apply the event to the source's previous scope.
      if (owns && !owns(m.host)) return
      const key = m.key(event)
      const name = m.name
      if (key === undefined) {
        // A standalone picker can clear itself. A link needs a shared key.
        if (code && m.host.localName === 'pr-picker') m.write(value[name])
        return
      }
      // Ignore our own echo. A page callback selecting the original key
      // again must still supersede a previously queued selection.
      if (code && writing === m && value[name] === key) return
      pending.delete(name)
      if (!code) return paint({ ...value, [name]: key }, m.host)
      if (value[name] === key) return
      // Ordinary code is synchronous. Inside a press, let the visitor win.
      // A browser can run microtasks *between* trusted event listeners.
      const follow = () => {
        if (!pending.delete(name) || life.signal.aborted || (owns && !owns(m.host))) return
        if (follow.reset && !follow.reset.defaultPrevented) return
        if (value[name] !== key) paint({ ...value, [name]: key }, null, name)
      }
      pending.set(name, follow)
      const flush = () => { if (pending.get(name) === follow) follow() }
      if (input?.eventPhase) win.setTimeout(flush)
      else if (busy) queueMicrotask(flush)
      else flush()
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
