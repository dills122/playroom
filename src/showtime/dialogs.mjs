import { activation } from './activation.mjs'

// The id belongs to the Web Component. Worlds owns native dialog ids.
const triggers = 'button[data-pr-open],summary[data-pr-open]'
const watched = triggers + ',pr-dialog,[data-pr-content]'

export function bindDialogs(root = document, { signal, returnTarget, onActivate } = {}) {
  if (!root?.querySelectorAll || !root.addEventListener)
    throw new TypeError('bindDialogs needs a document, element or shadow root.')
  const active = new Map()
  const marked = new Set()
  const repeated = new WeakSet()
  let stopped = false
  const api = { refresh, destroy }
  if (signal?.aborted) { stopped = true; return api }

  function owner(el) {
    const scope = el.closest('[data-pr-scope]')
    return scope && root.contains(scope) ? scope : root
  }

  function resolve(opener) {
    const id = opener.dataset.prOpen
    if (!id || opener.matches(':disabled,[aria-disabled="true"]')) return
    const scope = owner(opener)
    const matches = [...scope.querySelectorAll('pr-dialog[id]')].filter(
      host => host.id === id && owner(host) === scope)
    if (matches.length !== 1) {
      if (matches[1] && !repeated.has(matches[1])) {
        repeated.add(matches[1])
        console.warn('PR-W1 More than one pr-dialog has id "' + id + '" in this scope.', matches[1])
      }
      return
    }
    const host = matches[0]
    const dialog = host.control
    if (host.disabled || !host.controller?.open || dialog?.localName !== 'dialog' ||
        dialog.parentElement !== host || !dialog.isConnected) return
    let content
    if (opener.localName === 'summary') {
      const inline = opener.parentElement
      if (inline?.localName !== 'details' || inline.open) return
      const borrowed = active.get(dialog)
      content = borrowed?.opener === opener ? borrowed.content
        : inline.querySelector(':scope > [data-pr-content]')
      if (!content || content === opener || content.contains(host)) return
    }
    return { id, scope, host, dialog, content, opener }
  }

  function finish(dialog) {
    const entry = active.get(dialog)
    if (!entry) return
    active.delete(dialog)
    dialog.removeEventListener('close', closed)
    const { opener, scope, id, content, marker } = entry
    if (entry.labelledBy !== undefined) {
      if (entry.labelledBy === null) dialog.removeAttribute('aria-labelledby')
      else dialog.setAttribute('aria-labelledby', entry.labelledBy)
    }
    if (marker && content.parentNode === dialog) marker.replaceWith(content)
    else marker?.remove()

    // Prefer native focus restoration. Do not pull focus from a new window.
    const doc = dialog.ownerDocument
    const focused = root.getRootNode().activeElement
    if (focused && focused !== doc.body && !dialog.contains(focused)) return
    if (!root.contains(scope)) return
    const candidates = [...scope.querySelectorAll(triggers)].filter(
      el => el.dataset.prOpen === id && owner(el) === scope && !el.matches(':disabled,[aria-disabled="true"]'))
    const target = returnTarget?.(id, opener)
    const sameKey = opener.dataset.key && candidates.find(el => el.dataset.key === opener.dataset.key)
    if (sameKey) candidates.unshift(sameKey)
    if (candidates.includes(opener)) candidates.unshift(opener)
    if (target) candidates.unshift(target)
    for (const el of candidates) {
      el.focus({ preventScroll: true })
      if (el.getRootNode().activeElement === el) break
    }
  }

  function closed(event) {
    if (!event.target.open) finish(event.target)
  }

  function click(event) {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey) return
    const trigger = event.target.closest?.(triggers + ',button[data-pr-close]')
    if (!trigger || !root.contains(trigger) || trigger.matches(':disabled,[aria-disabled="true"]')) return
    if (trigger.hasAttribute('data-pr-close')) {
      const dialog = trigger.closest('dialog')
      const host = dialog?.parentElement
      if (host?.localName !== 'pr-dialog' || !root.contains(host) ||
          host.control !== dialog || !host.controller?.close || !dialog.open) return
      event.preventDefault()
      host.controller.close()
      return
    }

    // A native close event can still be queued if a caller reopens immediately.
    for (const dialog of active.keys()) if (!dialog.open) finish(dialog)
    const entry = resolve(trigger)
    if (!entry || entry.dialog.open) return
    const { host, dialog, content } = entry
    trigger.focus({ preventScroll: true })
    if (stopped || host.control !== dialog || !host.controller || !dialog.isConnected || dialog.open) return
    active.set(dialog, entry)
    dialog.addEventListener('close', closed)
    if (content) {
      const label = content.getAttribute('aria-labelledby')
      if (label) {
        entry.labelledBy = dialog.getAttribute('aria-labelledby')
        dialog.setAttribute('aria-labelledby', label)
      }
      entry.marker = dialog.ownerDocument.createComment('pr-content')
      content.before(entry.marker)
      dialog.prepend(content)
    }
    try {
      host.controller.open()
      event.preventDefault()
      if (dialog.open) onActivate?.(activation(entry.id, { opener: trigger }))
    } finally {
      if (!dialog.open) finish(dialog)
    }
  }

  // Advertise a popup only while there is a working dialog. Native summaries
  // still open inline before upgrade and can close an already visible message.
  function refresh() {
    if (stopped) return
    for (const opener of marked) {
      if (root.contains(opener) && opener.matches(triggers) && resolve(opener)) continue
      if (opener.getAttribute('aria-haspopup') === 'dialog') opener.removeAttribute('aria-haspopup')
      marked.delete(opener)
    }
    for (const opener of root.querySelectorAll(triggers)) {
      if (opener.hasAttribute('aria-haspopup') || !resolve(opener)) continue
      opener.setAttribute('aria-haspopup', 'dialog')
      marked.add(opener)
    }
  }

  function registration(event) {
    if (event.target.localName === 'pr-dialog') refresh()
  }
  const observer = new MutationObserver(records => {
    if (records.some(r => r.type === 'attributes' || [...r.addedNodes, ...r.removedNodes].some(
      el => el.nodeType === 1 && (el.matches(watched) || el.querySelector(watched))))) refresh()
  })
  function destroy() {
    if (stopped) return
    stopped = true
    observer.disconnect()
    root.removeEventListener('click', click)
    root.removeEventListener('pr-ready', registration)
    root.removeEventListener('pr-error', registration)
    signal?.removeEventListener('abort', destroy)
    for (const dialog of active.keys()) {
      if (dialog.open) dialog.close()
      finish(dialog)
    }
    for (const opener of marked)
      if (opener.getAttribute('aria-haspopup') === 'dialog') opener.removeAttribute('aria-haspopup')
    marked.clear()
  }
  root.addEventListener('click', click)
  root.addEventListener('pr-ready', registration)
  root.addEventListener('pr-error', registration)
  signal?.addEventListener('abort', destroy, { once: true })
  observer.observe(root, {
    childList: true, subtree: true,
    attributeFilter: ['id', 'open', 'disabled', 'aria-disabled', 'data-pr-open', 'data-pr-content', 'data-pr-scope'],
  })
  refresh()
  return api
}
