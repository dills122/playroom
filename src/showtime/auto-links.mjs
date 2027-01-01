import { ownedButtons } from '../owned-buttons.mjs'
import { linkControls } from './links.mjs'

const marker = '[data-pr-link]'
const bindings = marker + ',[data-pr-panel],[data-pr-output]'
const nameOf = host => (host.dataset.prLink ?? host.dataset.prPanel ?? host.dataset.prOutput).trim()
const ambiguous = name => 'autoLinks: "' + name + '" is in more than one scope. Pass the scope element.'
const inputs = ['change', 'pr-change', 'pr-activate']
// Each owner marks its root, on a symbol that separate classic bundles share.
const owners = Symbol.for('playroom.links.root')
const same = (a, b) => a?.length === b.length && b.every((item, i) => item === a[i])
// False when a listener calls preventDefault().
const emit = (host, type, detail) =>
  host.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, cancelable: true, detail }))

// Only the inputs to a connection belong in its signature. A selection, a
// map redraw or a change to a caption must never tear down the connection.
function describe(host, buttons) {
  const tag = host.localName
  const field = tag === 'select' ? host : tag === 'pr-select' ? host.querySelector('select') : undefined
  let nodes = [], keys = [], current
  const signature = [host, field, field?.form, field?.multiple]
  if (field) {
    nodes = [...field.options]
    keys = nodes.map(option => option.value)
    current = field.value
  } else if (tag === 'pr-picker' || tag === 'pr-tabs') {
    // Rebind before reading the index. A picker can do that in place, so a
    // controller the page holds survives.
    const inPlace = host.controller?.rebind && host.contains(host.control)
    if (inPlace) host.controller.rebind()
    nodes = ownedButtons(host.control || host, tag === 'pr-picker' ? 'button' : '[role="tab"]')
    // Other controllers bind once. A framework can replace their buttons
    // without replacing the host.
    const before = buttons.get(host)
    if (!inPlace && host.controller && before?.controller === host.controller && !same(before.nodes, nodes))
      host.refresh()
    buttons.set(host, { nodes, controller: host.controller })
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
  const disabled = nodes.filter(node => node.matches(':disabled'))
  // A frame may reorder the same map controls with no effect on this link.
  signature.push(host.controller, host.hasAttribute('manual'), ...nodes,
    ...(tag === 'pr-connected' ? [...keys].sort() : keys), ...disabled)
  const available = disabled.length ? keys.filter((_, i) => !nodes[i].matches(':disabled')) : keys
  return { host, field, current, available, signature }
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
  const buttons = new WeakMap()
  const failures = new WeakMap()
  const waiting = new Set()
  let groups = [], queued = false, stopped = false, scanning = false, watched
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
      return find(name, at)?.link?.restore({ [name]: value }) ?? false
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
    refresh, destroy,
  }
  if (signal?.aborted) { stopped = true; return api }
  const observer = new MutationObserver(records => {
    if (records.some(affectsLinks)) schedule()
  })
  function affectsLinks({ target, type, attributeName, addedNodes, removedNodes }) {
    if (attributeName?.startsWith('data-pr-') ||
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
      refresh()
    })
  }
  // A controller may be replaced together with its keys. Retire the old
  // listener before it tries to synchronize the previous key set on pr-ready.
  function upgraded({ target, type, detail }) {
    if (!target.matches?.(marker)) return
    if (type === 'pr-error') failures.set(target, detail?.error?.message || 'Check the controller options.')
    else failures.delete(target)
    invalidate(groups.find(g => g.controls.includes(target)))
  }
  function invalidate(group) {
    if (group) {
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
  // than the remembered choice, and so is a reset that nothing cancels.
  function touched(event) {
    const { type, target, detail } = event
    for (const group of groups) {
      if (group.status === 'ready' || group.last === undefined) continue
      for (const { host, field = host } of group.parts) {
        if (type === 'reset') {
          // Only a later look can tell whether it was canceled, so keep the event.
          if (field?.form === target && group.reset?.defaultPrevented !== false) group.reset = event
        } else if (target === field && (type === 'pr-activate') === (host.localName === 'pr-connected')) {
          group.last = detail?.key ?? describe(host, buttons).current
          group.reset = undefined
        }
      }
    }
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
      group.message = message
      const report = snapshot(group)
      if (!emit(host, 'pr-link-error', report) || onError || code) group.code = ''
      onError?.(report)
      if (code) console.warn(code + message, host)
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
    const native = parts.find(item => item.field)
    const preferred = previous == null ? native?.current ?? parts[0].current
      : native?.field && [...native.field.options].reverse().find(o => o.defaultSelected)?.value
    const initial = [previous, preferred, ...parts[0].available].find(key =>
      key && parts.every(part => part.available.includes(key)))
    try {
      group.link = linkControls({ [name]: controls }, {
        initial: { [name]: initial },
        render(state, source) {
          const value = state[name]
          display(group.views, value)
          render?.({ name, scope, value, source })
        },
        onChange(state, { previous, source, signal }) {
          const detail = { name, scope, source, signal, previous: previous[name], value: state[name] }
          emit(source, 'pr-link-change', detail)
          onChange?.(detail)
        },
      }, host => root.contains(host) && host.dataset.prLink?.trim() === name && scopeOf(host) === scope &&
        !foreign(host, name))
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
    console.warn(code + group.message, controls[0] || views[0])
  }
  function refresh(name, scope) {
    const named = name !== undefined
    if (named && typeof name !== 'string')
      console.warn('PR-W4 refresh takes a group name or nothing. Use () => links.refresh().')
    const at = named ? scope === undefined ? locate(name) : scope : root
    if (!stopped && !scanning && at) scan(named && { name, scope: at })
    if (!named) return
    const group = find(name, at)
    if (group && !scanning) return snapshot(group)
    const message = stopped ? 'This link owner was destroyed.' : scanning
      ? 'Refresh after rendering finishes.'
      : !at && scope === undefined ? ambiguous(name)
      : 'No group "' + name + '" in this scope. Check data-pr-scope and data-pr-link.'
    return { name, scope: at || root, controls: [], status: 'waiting', message, value: undefined }
  }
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
        group.parts.push(describe(host, buttons))
      }
      const start = []
      const keep = new Set(target
        ? groups.filter(g => g.scope !== target.scope || g.name !== target.name)
        : [])
      const updated = next.map(group => {
        const before = find(group.name, group.scope)
        if (before && !before.stale && !(target && before.status === 'error') &&
          same(before.controls, group.controls) &&
          (group.controls.length !== 1 || !!before.views.length === !!group.views.length) &&
          group.parts.every((part, i) => same(before.parts[i].signature, part.signature))) {
          before.views = group.views
          if (before.link) display(before.views, before.link.value[group.name])
          keep.add(before)
          return before
        }
        // A group out of step, such as one whose options arrive a control at a
        // time, has no link. It keeps its last choice until it has one again.
        const held = before?.controls.some(el => group.controls.includes(el))
        group.last = held ? before.link?.value?.[group.name] ?? before.last : undefined
        group.reset = held ? before.reset : undefined
        // An event still marked unprevented by now really did reset the form.
        start.push([group, group.reset?.defaultPrevented === false ? undefined : group.last, before?.link])
        return group
      })
      // A form outside the root can own a field inside it. Its reset is heard
      // only from the document or shadow root they share.
      watched?.removeEventListener('reset', touched, true)
      watched = root.getRootNode()
      watched.addEventListener('reset', touched, true)
      const dropped = groups.filter(group => !keep.has(group))
      for (const group of dropped) group.link?.destroy()
      if (target) {
        const index = groups.findIndex(g => g.scope === target.scope && g.name === target.name)
        if (index < 0) groups.push(...updated)
        else groups.splice(index, 1, ...updated)
      } else groups = updated
      for (const [group, previous, bound] of start) {
        if (stopped) break
        connect(group, previous)
        setTimeout(unfinished, 5000, group)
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
    watched?.removeEventListener('reset', touched, true)
    root.removeEventListener('pr-link-root', nested)
    root.removeEventListener('pr-link-free', released)
    root.removeEventListener('pr-change', layout, true)
    root.removeEventListener('pr-ready', upgraded, true)
    root.removeEventListener('pr-error', upgraded, true)
    signal?.removeEventListener('abort', destroy)
    for (const group of groups) group.link?.destroy()
    groups = []
    if (marked) emit(root, 'pr-link-root')
  }
  observer.observe(root, {
    subtree: true, childList: true, characterData: true,
    attributeFilter: ['data-pr-link', 'data-pr-scope', 'data-pr-panel', 'data-pr-output',
      'data-pr-command', 'data-key', 'role', 'disabled', 'manual', 'form', 'multiple', 'value'],
  })
  root.addEventListener('pr-change', layout, true)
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
