import { linkControls } from './links.mjs'

const marker = '[data-pr-link]'
const bindings = marker + ',[data-pr-panel],[data-pr-output]'
const same = (a, b) => a?.length === b.length && b.every((item, i) => item === a[i])
const emit = (host, type, detail) =>
  host.dispatchEvent(new CustomEvent(type, { bubbles: true, composed: true, detail }))

// Only the inputs to a connection belong in its signature. A selection, a
// map redraw or a change to a caption must never tear down the connection.
function describe(host, buttons) {
  const tag = host.localName
  const field = tag === 'select' ? host : tag === 'pr-select' ? host.querySelector('select') : null
  let nodes = [], keys = [], current
  const signature = [host, field, field?.form, field?.multiple]
  if (field) {
    nodes = [...field.options]
    keys = nodes.map(option => option.value)
    current = field.value
  } else if (tag === 'pr-picker' || tag === 'pr-tabs') {
    nodes = [...(host.control || host).querySelectorAll(tag === 'pr-picker' ? 'button' : '[role="tab"]')]
    // A picker binds listeners to the buttons present when it mounts. A
    // framework can replace those buttons without replacing the host.
    const before = buttons.get(host)
    if (host.controller && before?.controller === host.controller && !same(before.nodes, nodes))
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
  signature.push(host.controller, host.hasAttribute('manual'), ...nodes, ...keys, ...disabled)
  const available = disabled.length ? keys.filter((_, i) => !nodes[i].matches(':disabled')) : keys
  return { host, field, current, available, signature }
}

function snapshot({ name, scope, controls, link, status, message }) {
  return { name, scope, controls: [...controls], status, message, value: link?.value?.[name] }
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
  let groups = [], queued = false, stopped = false, scanning = false
  const find = (name, scope) => groups.find(g => g.name === name && g.scope === scope)
  const api = {
    get groups() { return groups.map(snapshot) },
    restore(name, value, scope = root) {
      return find(name, scope)?.link?.restore({ [name]: value }) ?? false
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
    const group = groups.find(g => g.controls.includes(target))
    if (group) {
      group.link?.destroy()
      group.stale = true
    }
    schedule()
  }
  function connect(group, previous) {
    const { name, controls, scope, parts } = group
    function problem(message, host = controls[0]) {
      group.status = 'error'
      group.message = message
      const report = snapshot(group)
      emit(host, 'pr-link-error', report)
      onError?.(report)
    }
    if (!controls.length) {
      group.message = 'Add a control with data-pr-link="' + name + '" in this scope.'
      return
    }
    if (!name) return problem('Give data-pr-link a group name.')
    for (const host of controls) {
      if (!host.matches('select,pr-select,pr-picker,pr-tabs,pr-sequence,pr-connected'))
        return problem(name + ': <' + host.localName + '> cannot share a selection.', host)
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

    // Preserve a shared key when possible. A native field also carries the
    // browser's restored selection, which can differ from the HTML default.
    const preferred = parts.find(item => item.field)?.current ?? parts[0].current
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
      })
      if (stopped) group.link.destroy()
      group.status = 'ready'
    } catch (error) {
      problem(error.message)
    }
  }
  function refresh() {
    if (stopped || scanning) return
    scanning = true
    try {
      const scopes = new Map()
      const next = []
      for (const host of root.querySelectorAll(bindings)) {
        const boundary = host.closest('[data-pr-scope]')
        const scope = boundary && root.contains(boundary) ? boundary : root
        if (!scopes.has(scope)) scopes.set(scope, new Map())
        const scoped = scopes.get(scope)
        const name = (host.dataset.prLink ?? host.dataset.prPanel ?? host.dataset.prOutput).trim()
        if (!scoped.has(name)) {
          const group = { name, scope, status: 'waiting', controls: [], parts: [], views: [] }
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
      const keep = new Set()
      const updated = next.map(group => {
        const before = find(group.name, group.scope)
        if (before && !before.stale && same(before.controls, group.controls) &&
          (group.controls.length !== 1 || !!before.views.length === !!group.views.length) &&
          group.parts.every((part, i) => same(before.parts[i].signature, part.signature))) {
          before.views = group.views
          if (before.link) display(before.views, before.link.value[group.name])
          keep.add(before)
          return before
        }
        const previous = before?.controls.some(el => group.controls.includes(el))
          ? before.link?.value?.[group.name] : undefined
        start.push([group, previous, before?.link])
        return group
      })
      for (const group of groups) if (!keep.has(group)) group.link?.destroy()
      groups = updated
      for (const [group, previous, bound] of start) {
        if (stopped) break
        connect(group, previous)
        // Keep authored fallback before the first upgrade. A previously live
        // group with no usable key must stop advertising the old selection.
        if (bound && !group.link) display(group.views, '')
      }
    } finally {
      scanning = false
    }
  }
  function destroy() {
    if (stopped) return
    stopped = true
    observer.disconnect()
    root.removeEventListener('pr-ready', upgraded, true)
    root.removeEventListener('pr-error', upgraded, true)
    signal?.removeEventListener('abort', destroy)
    for (const group of groups) group.link?.destroy()
    groups = []
  }
  observer.observe(root, {
    subtree: true, childList: true, characterData: true,
    attributeFilter: ['data-pr-link', 'data-pr-scope', 'data-pr-panel', 'data-pr-output',
      'data-key', 'role', 'disabled', 'manual', 'form', 'multiple', 'value'],
  })
  root.addEventListener('pr-ready', upgraded, true)
  root.addEventListener('pr-error', upgraded, true)
  signal?.addEventListener('abort', destroy, { once: true })
  try {
    refresh()
    return api
  } catch (error) {
    destroy()
    throw error
  }
}
