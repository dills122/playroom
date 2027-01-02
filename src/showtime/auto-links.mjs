import { ownedButtons } from '../owned-buttons.mjs'
import { bindControls } from './linked-group.mjs'

const marker = '[data-pr-link]'
const bindings = marker + ',[data-pr-panel],[data-pr-output]'
const nameOf = host => (host.dataset.prLink ?? host.dataset.prPanel ?? host.dataset.prOutput).trim()
const ambiguous = name => 'autoLinks: "' + name + '" is in more than one scope. Pass the scope element.'
const inputs = ['change', 'pr-pick', 'pr-activate']
// An option is off by itself or by its group, whether or not its select is disabled.
const unusable = 'option[disabled],optgroup[disabled] *'
// Each owner marks its root, on a symbol that separate classic bundles share.
const owners = Symbol.for('playroom.links.root')
const same = (a, b) => a?.length === b.length && b.every((item, i) => item === a[i])
// False when a listener calls preventDefault().
const emit = (host, type, detail) =>
  host.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, cancelable: type === 'pr-link-error', detail }))

// Only the inputs to a connection belong in its signature. A selection, a
// map redraw or a change to a caption must never tear down the connection.
function describe(host) {
  const tag = host.localName
  const field = tag === 'select' ? host : tag === 'pr-select' ? host.querySelector('select') : undefined
  let nodes = [], keys = [], current
  const signature = [host, field, field?.form, field?.multiple]
  if (field) {
    nodes = [...field.options]
    keys = nodes.map(option => option.value)
    current = field.value
  } else if (tag === 'pr-picker' || tag === 'pr-tabs') {
    // A picker rebinds now, so the index read below is current.
    if (host.contains(host.control)) host.controller?.rebind?.()
    nodes = ownedButtons(host.control || host, tag === 'pr-picker' ? 'button' : '[role="tab"]')
    keys = nodes.map(button => button.dataset.key)
    current = keys[tag === 'pr-tabs'
      ? nodes.findIndex(node => node.getAttribute('aria-selected') === 'true')
      : host.controller?.index]
  } else if (tag === 'pr-sequence' && Array.isArray(host.options?.items)) {
    keys = host.options.items
    current = keys[host.controller?.index]
  } else if (tag === 'pr-connected' && host.controller) {
    keys = host.controller.report.controls.map(item => item.key)
    current = host.controller.report.selected
  }
  // Buttons can be redrawn under the same controller. Keep ownership by key,
  // but remember the actual buttons so sync can reread their order.
  const buttons = tag === 'pr-picker' || tag === 'pr-tabs' ? nodes : undefined
  signature.push(host.controller, host.hasAttribute('manual'))
  if (buttons || tag === 'pr-connected') signature.push(...[...keys].sort())
  else signature.push(...nodes, ...keys)
  // A map has keys and no nodes of its own.
  const available = keys.filter((_, i) => !nodes[i]?.matches(field ? unusable : ':disabled'))
  // A disabled select, or a control with every button off, has no say.
  const off = field ? field.matches(':disabled') : nodes.length && !available.length
  return { host, field, current, available, off, signature, buttons }
}

function snapshot({ name, scope, controls, link, status, message }) {
  return { name, scope, controls: [...controls], status, message, value: status === 'ready' ? link.value[name] : undefined }
}

// These mirrors never act as inputs. Don't replace nested markup or reset
// focus on a live panel when a framework inserts a new sibling.
function display(views, value) {
  for (const node of views) {
    if (node.hasAttribute('data-pr-panel')) {
      const hidden = !value || node.dataset.key !== value
      if (node.hidden !== hidden) node.hidden = hidden
    } else if (!node.childElementCount && node.textContent !== value) node.textContent = value
  }
}

// Opt in at the boundary the application owns. Nothing runs on import.
export function autoLinks(root = document, { signal, render, onChange, onError } = {}) {
  if (!root?.querySelectorAll) throw new TypeError('autoLinks needs a document, element or shadow root.')
  const failures = new WeakMap()
  const waiting = new Set()
  const pending = new Map()
  let groups = [], queued = false, stopped = false, scanning = false, clock = 0, watched
  const find = (name, scope) => groups.find(g => g.name === name && g.scope === scope)
  const scopeOf = host => {
    const boundary = host.closest('[data-pr-scope]')
    return boundary && root.contains(boundary) ? boundary : root
  }
  // A nested owner keeps its controls. Panels and outputs follow them, so one
  // whose own group has no control there still follows the outer choice.
  const foreign = (host, name) => {
    for (let node = host.parentNode; node && node !== root; node = node.parentNode)
      if (node[owners]?.size && (host.matches(marker) ||
        Array.from(node.querySelectorAll(marker)).some(el =>
          nameOf(el) === name && scopeOf(el) === scopeOf(host) && direct(el, node)))) return true
    return false
  }
  function direct(el, owner) {
    while ((el = el.parentNode) !== owner) if (el[owners]?.size) return false
    return true
  }
  // An omitted scope means the root's own group, or else the only one with
  // that name. Null when several scopes have it and none is the root.
  function locate(name) {
    const found = new Set(Array.from(root.querySelectorAll(marker))
      .filter(host => nameOf(host) === name && !foreign(host, name)).map(scopeOf))
    if (found.has(root) || !found.size) return root
    return found.size === 1 ? [...found][0] : null
  }
  const api = {
    get groups() { return groups.map(snapshot) },
    restore(name, value, scope) {
      // Only undefined is omitted. A null from a missed lookup matches nothing.
      const at = scope === undefined ? locate(name) : scope
      if (scope === undefined && !at) console.warn(ambiguous(name))
      const group = find(name, at)
      const done = group?.link?.restore({ [name]: value }) ?? false
      // What the page restores is newer than any reset before it.
      if (done) { group.chosen = ++clock; group.reset = undefined }
      return done
    },
    whenReady(name, callback, scope) {
      const cancel = () => { waiting.delete(check) }
      function check() {
        const at = scope === undefined ? locate(name) : scope
        // Waiting on would hand the callback whichever copy outlives the others.
        if (scope === undefined && !at) {
          console.warn(ambiguous(name))
          return cancel()
        }
        const group = find(name, at)
        if (group?.status !== 'ready') return
        cancel()
        callback(snapshot(group))
      }
      if (!stopped) {
        waiting.add(check)
        if (!scanning) {
          refresh(name, scope)
          // Nothing was rescanned when the scope is ambiguous.
          if (waiting.has(check)) check()
        }
      }
      return cancel
    },
    // Fields are final once a reset has been dispatched, so an explicit
    // refresh does not wait for the timer.
    refresh(name, scope) {
      for (const [settle, event] of pending) if (!event.eventPhase) settle()
      return refresh(name, scope)
    },
    destroy,
  }
  if (signal?.aborted) { stopped = true; return api }
  const observer = new MutationObserver(records => {
    if (records.some(affectsLinks)) schedule()
  })
  function affectsLinks({ target, type, attributeName, addedNodes, removedNodes }) {
    if (attributeName?.startsWith('data-pr-') ||
      // A fieldset disables controls far below it.
      attributeName === 'disabled' ||
      (attributeName === 'data-key' && target.hasAttribute('data-pr-panel'))) return true
    const node = target.nodeType === 1 ? target : target.parentElement
    const host = node?.closest(marker)
    if (host?.matches('select,pr-select,pr-picker,pr-tabs') || (host && attributeName === 'manual')) return true
    return type === 'childList' && [...addedNodes, ...removedNodes].some(child =>
      child.nodeType === 1 && (child.matches(bindings) || child.querySelector(bindings)))
  }
  function schedule() {
    if (queued || stopped) return
    queued = true
    queueMicrotask(() => {
      queued = false
      // Fields still hold old values while a reset is pending. It rescans after.
      if (!stopped && !pending.size) scan()
    })
  }
  // A controller may be replaced together with its keys. Retire the old
  // listener before it tries to synchronize the previous key set on pr-ready.
  function upgraded({ target, type, detail }) {
    if (!target.matches?.(marker)) return
    if (type === 'pr-error') failures.set(target, detail?.error?.message || 'Check the controller options.')
    else failures.delete(target)
    const group = groups.find(g => g.controls.includes(target))
    // A tab redraw emits pr-ready with the retained controller. Its link
    // already listens for that event and will sync the replacement buttons.
    if (type === 'pr-ready' && group?.status === 'ready' && target.localName === 'pr-tabs' &&
      same(group.parts[group.controls.indexOf(target)].signature, describe(target).signature)) return schedule()
    invalidate(group)
  }
  function invalidate(group) {
    if (group) {
      if (!group.stale && group.link) group.last = group.link.value[group.name]
      group.stale = true
      group.status = 'waiting'
      group.message = 'The controls changed. Refresh this group after rendering.'
      group.link?.destroy()
    }
    schedule()
  }
  // A nested owner that mounts takes its controls. One that goes returns them.
  function nested({ target }) {
    if (target === root) return
    for (const group of groups)
      if (group.controls.some(host => target.contains(host))) invalidate(group)
    schedule()
  }
  // A control moved from another owner can arrive before that owner lets go.
  function released({ target }) {
    const group = groups.find(g => g.status === 'error' && g.controls.includes(target))
    if (group) invalidate(group)
  }
  // With no link, nothing hears the visitor. What they choose then is newer
  // than the remembered choice, and than any reset before it.
  function touched(event) {
    const { type, target, detail } = event
    if (type === 'reset') return resetting(event)
    for (const group of groups) {
      if (group.status === 'ready') continue
      for (const { host, field = host } of group.parts)
        if (target === field && ((type === 'pr-activate') === (host.localName === 'pr-connected') ||
            type === 'pr-pick' && !detail.visitor)) {
          group.chosen = ++clock
          group.reset = undefined
          if (group.last !== undefined) {
            const key = detail?.key ?? describe(host).current
            if (group.last !== key) group.work?.abort()
            group.last = key
          }
        }
    }
  }
  // On reset skip disabled defaults, even if the browser selected one.
  function authored(field, reset) {
    const options = [...field.options]
    return ([...options].reverse().find(o => o.defaultSelected && !o.matches(unusable)) ||
      (reset && options.find(o => !o.matches(unusable))))?.value
  }
  // Fields change after the reset event, and a link applies them in a timeout of
  // its own, so no rescan runs until then. A reset that nothing canceled voids
  // the remembered choice, unless something newer has chosen, the link included.
  function resetting(event) {
    const at = ++clock
    // A shadow tree's event loses its target once dispatched. Read it now.
    const owned = groups.flatMap(group => {
      const part = group.parts.find(part => part.field?.form === event.target)
      return part ? [[group, part]] : []
    })
    if (!owned.length) return
    function settle() {
      if (!pending.delete(settle)) return
      if (!event.defaultPrevented) for (const [group, part] of owned) {
        if (group.chosen > at) continue
        const { field } = part
        // The link may already have applied a silent fallback. A reset
        // listener can re-enable the default before this observer settles.
        // Do not replay that reset on a later redraw. Replaced options still
        // need the new menu's default when the group reconnects.
        const key = group.status === 'ready' ? group.link.value[group.name] : undefined
        const applied = key !== undefined && (key === authored(field, true) ||
          key === field.value && same(part.signature, describe(part.host).signature))
        group.reset = applied ? undefined : field
      }
      schedule()
    }
    pending.set(settle, event)
    setTimeout(() => setTimeout(settle))
  }
  // A map reports every layout pass, including its own selection paints.
  // Retire the listener only for an actual change to the set of keys.
  function layout({ target }) {
    if (target.localName !== 'pr-connected' || !target.controller) return
    const group = groups.find(g => g.controls.includes(target))
    const keys = group?.parts[group.controls.indexOf(target)]?.available
    const controls = target.controller.report.controls
    if (keys && (keys.length !== controls.length || controls.some(c => !keys.includes(c.key)))) invalidate(group)
  }
  function connect(group, previous) {
    const { name, controls, scope, parts } = group
    // A code marks a mistake that cannot recover. It is logged at once.
    function problem(message, host = controls[0], code) {
      group.status = 'error'
      // Only a retry that failed the same way arrives with this message set.
      if (group.message === message) return
      group.message = message
      const report = snapshot(group)
      const show = emit(host, 'pr-link-error', report)
      if (!show || onError || code) group.code = ''
      onError?.(report)
      if (code && show) console.warn(code + message, host)
    }
    if (!controls.length) {
      if (group.views.includes(scope)) {
        group.code = 'PR-W3 '
        group.message = 'Move data-pr-scope inside the panel or output so it can follow "' + name + '" in the parent.'
      } else group.message = 'Add a control with data-pr-link="' + name + '" in this scope.'
      return
    }
    if (!name) return problem('Give data-pr-link a group name.')
    for (const host of controls) {
      if (!host.matches('select,pr-select,pr-picker,pr-tabs,pr-sequence,pr-connected'))
        return problem(name + ': <' + host.localName + '> cannot share a selection.', host, 'PR-W2 ')
      if (failures.has(host)) return problem(name + ': ' + failures.get(host), host)
      if (host.matches('pr-select') && host.querySelector('select')?.matches(marker))
        return problem(name + ': put data-pr-link on just one of pr-select and its select.', host)
    }
    if (controls.length < 2 && !group.views.length) {
      group.message = 'Add a second control, panel or output for "' + name + '" in this scope.'
      return
    }
    const pending = controls.find(el => !el.matches('select,pr-select') && !el.controller)
    if (pending) {
      group.message = name + ': waiting for <' + pending.localName + '>. ' +
        (pending.hasAttribute('manual') ? 'Remove manual to let the controller start.' :
          'Check its registration and required options.')
      return
    }

    // Honor native restoration on first mount. After removal, browsers can
    // pick different survivors for the same keyed DOM patch. Use author order.
    // After a reset, ask the reset field for its default. It may show something
    // else: a link that could not apply the reset wrote the old key back.
    // A select says where the group starts, disabled or not: it holds the saved value.
    // Buttons that are off have no say, and hold nothing back.
    const first = parts.find(part => !part.off) || parts[0]
    const native = parts.find(item => item.field && item.field === group.reset) || parts.find(item => item.field)
    const preferred = previous == null && !group.reset
      ? (native || first).current
      : native?.field && authored(native.field, group.reset)
    const initial = [previous, preferred, ...first.available].find(key =>
      key && parts.every(part => part.off && !part.field || part.available.includes(key)))
    try {
      group.link = bindControls({ [name]: controls }, {
        initial: { [name]: initial },
        render(state, source) {
          const value = state[name]
          // The visitor, or the link applying a reset.
          if (source) { group.chosen = ++clock; group.reset = undefined }
          display(group.views, value)
          render?.({ name, scope, value, source })
        },
        onChange(state, { previous, source, signal }) {
          const detail = { name, scope, source, signal, previous: previous[name], value: state[name] }
          emit(source, 'pr-link-change', detail)
          // onHost on the other controls hears it too. Parents hear only the source.
          for (const host of controls)
            if (host !== source) host.dispatchEvent(new CustomEvent('pr-link-partner', { detail }))
          onChange?.(detail)
        },
      }, host => root.contains(host) && host.dataset.prLink?.trim() === name && scopeOf(host) === scope &&
        !foreign(host, name), group)
      if (stopped) group.link.destroy()
      group.status = 'ready'
      group.reset = undefined
    } catch (error) {
      problem(error.message)
    }
  }
  // Report a group still unconnected after things settle. A group rebuilt in the
  // meantime has left the list, so only the latest one speaks.
  function unfinished(group) {
    const { status, code, controls, views, name } = group
    // A display on its own may follow an owner outside this root.
    if (status === 'ready' || !code || !groups.includes(group) || !controls.length &&
      Array.from(root.getRootNode().querySelectorAll(marker))
        .some(el => nameOf(el) === name && !root.contains(el))) return
    group.warned = true
    console.warn(code + group.message, controls[0] || views[0])
  }
  function refresh(name, scope) {
    if (name !== undefined && typeof name !== 'string') {
      console.warn('PR-W4 refresh takes a group name or nothing. Use () => links.refresh().')
      if (name?.preventDefault && name?.type) name = undefined
    }
    const named = name !== undefined
    const at = named ? scope === undefined ? locate(name) : scope : root
    // Fields still hold old values while a reset is pending. It rescans after.
    if (!stopped && !scanning && !pending.size && at) scan(named && { name, scope: at })
    if (!named) return
    const group = find(name, at)
    if (group && !scanning) return snapshot(group)
    const message = stopped ? 'This link owner was destroyed.' : scanning || pending.size
      ? 'Refresh after rendering finishes.'
      : !at && scope === undefined ? ambiguous(name)
      : 'No group "' + name + '" in this scope. Check data-pr-scope and data-pr-link.'
    return { name, scope: at || root, controls: [], status: 'waiting', message, value: undefined }
  }
  // Watching the DOM passes no target. A call from the page passes one, or
  // false for every group, and retries the failed ones.
  function scan(target) {
    scanning = true
    try {
      const scopes = new Map()
      const next = []
      for (const host of root.querySelectorAll(bindings)) {
        const scope = scopeOf(host)
        const name = nameOf(host)
        if (target && (target.scope !== scope || target.name !== name)) continue
        if (foreign(host, name)) continue
        if (!scopes.has(scope)) scopes.set(scope, new Map())
        const scoped = scopes.get(scope)
        if (!scoped.has(name)) {
          const group = { name, scope, status: 'waiting', code: 'PR-W5 ', controls: [], parts: [], views: [] }
          next.push(group)
          scoped.set(name, group)
        }
        const group = scoped.get(name)
        if (!host.matches(marker)) {
          group.views.push(host)
          continue
        }
        group.controls.push(host)
        group.parts.push(describe(host))
      }
      const start = []
      const keep = new Set(target
        ? groups.filter(g => g !== find(target.name, target.scope))
        : [])
      // A control that moved here is still claimed by its old group. Release it first.
      for (const group of keep)
        if (group.controls.some(host => next.some(g => g.controls.includes(host)))) invalidate(group)
      const updated = next.map(group => {
        const before = find(group.name, group.scope)
        // Moving a partner within the same scope must not cancel an in-flight save.
        const prior = before && group.controls.map(host => before.parts.find(part => part.host === host))
        const unchanged = before && !before.stale && before.controls.length === group.controls.length &&
          (group.controls.length !== 1 || !!before.views.length === !!group.views.length) &&
          group.parts.every((part, i) => same(prior[i]?.signature, part.signature) &&
            // A control that is off has nothing to choose. That only pauses a working
            // link, which ends if the chosen key goes from a control that still works.
            // A reset it could not apply waits for a change in what can be chosen.
            (before.link && !before.reset
              ? part.off && !part.field || part.available.includes(before.link.value[group.name])
              : same(prior[i].available, part.available)))
        let keeps = unchanged && (before.link || target == null)
        // A control that comes back shows what was chosen while it was off.
        if (keeps && before.link && group.parts.some((part, i) =>
          !same(prior[i].available, part.available) || part.buttons && !same(prior[i].buttons, part.buttons)))
          try {
            before.link.sync(true)
          } catch {
            // Connecting again reports the mistake. The other groups carry on.
            keeps = false
          }
        if (keeps) {
          before.controls = group.controls
          before.views = group.views
          before.parts = group.parts
          if (before.link) display(before.views, before.link.value[group.name])
          keep.add(before)
          return before
        }
        // A retry that fails the same way has been reported already.
        if (unchanged) {
          group.message = before.message
          group.code = before.code
          group.warned = before.warned
          group.since = before.since
        }
        // A group out of step, such as one whose options arrive a control at a
        // time, has no link. It keeps its last choice until it has one again.
        const held = before?.controls.some(el => group.controls.includes(el))
        group.last = held ? (before.stale ? before.last : before.link?.value?.[group.name] ?? before.last) : undefined
        group.reset = held ? before.reset : undefined
        // Listeners follow the current DOM. A deferred save follows the
        // scope and choice while at least one original partner survives.
        if (held && !group.reset) {
          group.work = before.work
          before.work = undefined
        }
        start.push([group, group.reset ? undefined : group.last, before?.link])
        return group
      })
      // A form outside the root can own a field inside it. Its reset is heard
      // only from the document or shadow root they share.
      // The root keeps its own listener, so a root that later moves still hears.
      watched?.removeEventListener('reset', touched, true)
      if (!stopped)
        for (const node of [watched = root.getRootNode(), root]) node.addEventListener('reset', touched, true)
      const dropped = groups.filter(group => !keep.has(group))
      for (const group of dropped) {
        clearTimeout(group.timer)
        group.link?.destroy()
        group.work?.abort()
      }
      if (target) {
        const index = groups.indexOf(find(target.name, target.scope))
        if (index < 0) groups.push(...updated)
        else groups.splice(index, 1, ...updated)
      } else groups = updated
      for (const [group, previous, bound] of start) {
        if (stopped) break
        connect(group, previous)
        // New controls may be waiting for registration. Keep the write
        // until reconciliation can determine whether its key still exists.
        if (group.status === 'error' || group.link && group.link.value[group.name] !== previous)
          group.work?.abort()
        if (!group.link && group.code && !group.warned) {
          group.since ??= Date.now()
          group.timer = setTimeout(unfinished, group.since + 5000 - Date.now(), group)
        }
        // Keep authored fallback before the first upgrade. A previously live
        // group with no usable key must stop advertising the old selection.
        if (bound && !group.link) display(group.views, '')
      }
      // Tell the owner a control moved to that it is free to claim now.
      for (const group of dropped)
        for (const host of group.controls)
          if (!groups.some(g => g.controls.includes(host))) emit(host, 'pr-link-free')
    } finally {
      scanning = false
    }
    for (const check of waiting) check()
  }
  function destroy() {
    if (stopped) return
    stopped = true
    observer.disconnect()
    waiting.clear()
    const marked = root[owners]?.delete(api)
    for (const type of inputs) root.removeEventListener(type, touched, true)
    for (const node of [watched, root]) node?.removeEventListener('reset', touched, true)
    root.removeEventListener('pr-link-root', nested)
    root.removeEventListener('pr-link-free', released)
    root.removeEventListener('pr-update', layout, true)
    root.removeEventListener('pr-ready', upgraded, true)
    root.removeEventListener('pr-error', upgraded, true)
    signal?.removeEventListener('abort', destroy)
    for (const group of groups) {
      clearTimeout(group.timer)
      group.link?.destroy()
      group.work?.abort()
    }
    groups = []
    if (marked) emit(root, 'pr-link-root')
  }
  observer.observe(root, {
    subtree: true, childList: true, characterData: true,
    attributeFilter: ['data-pr-link', 'data-pr-scope', 'data-pr-panel', 'data-pr-output',
      'data-pr-command', 'data-key', 'role', 'disabled', 'manual', 'form', 'multiple', 'value'],
  })
  root.addEventListener('pr-update', layout, true)
  root.addEventListener('pr-ready', upgraded, true)
  root.addEventListener('pr-error', upgraded, true)
  for (const type of inputs) root.addEventListener(type, touched, true)
  root.addEventListener('pr-link-root', nested)
  root.addEventListener('pr-link-free', released)
  signal?.addEventListener('abort', destroy, { once: true })
  try {
    if (root.nodeType === 1) {
      (root[owners] ||= new Set()).add(api)
      emit(root, 'pr-link-root')
    }
    refresh()
    return api
  } catch (error) {
    destroy()
    throw error
  }
}
