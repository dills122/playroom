// An opt-in enhancement for ordinary links. The browser still owns history.
// A custom navigate() replaces the network trip, useful in a preview or host router.
export function travel(root, options = {}) {
  const doc = root?.ownerDocument || root
  const win = doc?.defaultView
  if (!win || !root.contains) throw new TypeError('travel needs a document or an element')
  const {
    selector = 'a[data-trip]', key = 'playroom.travel', timeout = 15000,
    cover, label = 'Opening page…', cancelLabel = 'Cancel trip',
    leave, arrive, save, navigate, reset, returnKey, returnTarget, onError, onState, signal,
  } = options
  if ((returnKey || returnTarget) && (typeof returnKey !== 'function' || typeof returnTarget !== 'function'))
    throw new TypeError('Provide both returnKey and returnTarget for travel')
  if (!Number.isFinite(timeout) || timeout <= 0) throw new TypeError('travel needs a positive timeout')
  if (cover && (cover.parentNode || cover.ownerDocument !== doc))
    throw new TypeError('travel needs a detached cover in the same document')
  doc.documentElement.matches(selector) // Validate once, before intercepting clicks.
  const life = new win.AbortController()
  const listen = (node, name, fn, capture = false) =>
    node.addEventListener(name, fn, { capture, signal: life.signal })
  const media = '(prefers-reduced-motion: reduce)'
  const reduced = win.matchMedia(media)
  const enabled = options.enabled ?? (() => !win.matchMedia(media).matches)
  const location = win.location
  const path = url => url.pathname + url.search
  const dialog = doc.createElement('dialog')
  const controls = doc.createElement('div')
  const message = doc.createElement('span')
  const button = doc.createElement('button')
  dialog.className = 'pr-dialog pr-window'
  dialog.dataset.prTravel = ''
  dialog.setAttribute('aria-label', label)
  controls.dataset.prTravelControls = ''
  controls.className = 'pr-cluster'
  message.setAttribute('role', 'status')
  message.textContent = label
  button.className = 'pr-button'
  button.type = 'button'
  button.autofocus = true
  button.textContent = cancelLabel
  controls.append(message, button)
  if (cover) dialog.append(cover)
  dialog.append(controls)

  let current, observer, timer, restore, held, state = 'idle'
  function report(error) {
    if (onError) onError(error)
    else root.dispatchEvent(new win.CustomEvent('pr-error', { bubbles: true, composed: true, detail: { error } }))
  }
  function change(next) {
    state = next
    dialog.dataset.prTravel = next
    root.dispatchEvent(new win.CustomEvent('pr-travel-state', { bubbles: true, detail: next }))
    onState?.(next)
  }
  function finish(run, hidden = false) {
    if (!run || current !== run) return
    current = undefined
    win.clearTimeout(timer)
    if (run.sent && !hidden) {
      // The request can be stopped only while this document still owns the page.
      try { win.stop() } catch {}
      try { win.sessionStorage.removeItem(key) } catch {}
    }
    run.controller.abort()
    run.visual.abort()
    if (hidden) restore = run.link
    // At pagehide the browser may still display the outgoing document.
    // Keep its final frame intact until a cached page is shown again.
    if (hidden && run.sent && cover) {
      held = true
      return
    }
    uncover(hidden ? null : run.link)
  }
  function uncover(link) {
    held = false
    if (dialog.open) dialog.close()
    link?.focus({ preventScroll: true })
    try { reset?.() } finally { change('idle') }
  }
  function cancel() { finish(current) }
  function fail(run, error) {
    if (run && current === run) {
      finish(run)
      report(error)
    }
  }
  function begin(link, url) {
    const controller = new win.AbortController()
    const visual = new win.AbortController()
    const run = current = { controller, visual, link, context: { link, url, signal: controller.signal } }
    timer = win.setTimeout(() => fail(run, new Error('Page transition timed out')), timeout)
    try {
      dialog.showModal()
      // Explicit focus also works when autofocus has already run on the page.
      if (current === run) button.focus({ preventScroll: true })
    } catch (error) { fail(run, error) }
    return run
  }
  // A change in the motion preference skips only the visual work.
  // A queued save or an in-flight host navigation still owns its original signal.
  async function effect(run, callback) {
    const { signal } = run.visual
    if (!callback || signal.aborted || !enabled()) return
    const skipped = new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }))
    try {
      await Promise.race([callback({ ...run.context, signal }), skipped])
    } catch (error) {
      if (!signal.aborted) throw error
    }
  }
  async function reveal(run) {
    try {
      change('arriving')
      if (current !== run) return
      if (doc.readyState === 'loading') {
        await new Promise(resolve => {
          doc.addEventListener('DOMContentLoaded', resolve, { once: true, signal: run.controller.signal })
          run.controller.signal.addEventListener('abort', resolve, { once: true })
        })
      }
      if (current === run) await effect(run, arrive)
      finish(run)
    } catch (error) { fail(run, error) }
  }
  // Same-click collection and progress writes already use one shared batch.
  // Claiming the click bypasses their default link handler, so honor its deadline.
  function writes(run) {
    const pending = win[Symbol.for('playroom.pendingLink')]
    if (!pending?.length) return
    return new Promise(resolve => {
      const stop = () => { win.clearTimeout(id); resolve() }
      const id = win.setTimeout(stop, 1500)
      run.controller.signal.addEventListener('abort', stop, { once: true })
      Promise.allSettled(pending).then(stop)
    })
  }
  async function depart(run, animate) {
    try {
      const source = location.href
      const url = run.context.url.href
      const destination = path(run.context.url)
      change('leaving')
      if (current !== run) return
      const pending = writes(run)
      // Explicit save is a veto. A failed draft stays with its page.
      if (save && await save(run.context) === false) return finish(run)
      if (current !== run) return
      await Promise.all([pending, animate && effect(run, leave)])
      if (current !== run) return
      if (!root.isConnected || !run.link.isConnected || location.href !== source) return finish(run)
      change('waiting')
      if (current !== run) return
      if (navigate) {
        await navigate(run.context)
        if (current === run) await reveal(run)
      } else {
        if (animate && !run.visual.signal.aborted && enabled()) {
          try {
            win.sessionStorage.setItem(key, JSON.stringify({ destination, until: Date.now() + timeout }))
          } catch { /* The destination will simply render normally. */ }
        }
        run.sent = true
        location.assign(url)
      }
    } catch (error) { fail(run, error) }
  }
  // BFCache preserves the actual opener. A rebuilt page needs a stable key
  // instead. Store it only on departure, never during a cancellable animation.
  const marker = key + '.return:' + location.pathname
  let native
  function hide() {
    const link = current?.sent ? current.link : native && !native.event.defaultPrevented && native.link
    native = null
    if (link && returnKey) {
      try {
        const id = returnKey(link)
        if (typeof id === 'string' && id) win.sessionStorage.setItem(marker, id)
      } catch { /* Focus recovery must never block the trip. */ }
    }
    finish(current, true)
  }
  function show({ persisted }) {
    if (persisted) {
      if (held) uncover()
      cancel()
    }
    let id
    if (returnTarget && !navigate) {
      try {
        id = win.sessionStorage.getItem(marker)
        win.sessionStorage.removeItem(marker)
      } catch {}
    }
    const opener = restore
    restore = null
    if (doc.activeElement && doc.activeElement !== doc.body) return
    if (persisted && opener?.isConnected) opener.focus({ preventScroll: true })
    if (id && doc.activeElement === doc.body &&
        (persisted || win.performance.getEntriesByType?.('navigation')[0]?.type === 'back_forward')) {
      try { returnTarget(id)?.focus({ preventScroll: true }) } catch (error) { report(error) }
    }
  }
  function click(event) {
    native = null
    const link = event.target?.closest?.('a[href]')
    if (!link || !root.contains(link) || !link.matches(selector) || !event.cancelable ||
        event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        link.origin !== location.origin || (!/^https?:$/.test(link.protocol) &&
          !(navigate && link.protocol === 'file:' && location.protocol === 'file:' && link.pathname === location.pathname)) ||
        link.matches('[download],[rel],[referrerpolicy],[ping],[attributionsrc]') ||
        (link.target || doc.querySelector('base[target]')?.target || '_self') !== '_self' ||
        path(link) === path(location)) return
    if (current) return event.preventDefault()
    let animate = enabled()
    if (animate && !navigate) {
      try {
        // Only close over a document if it can read the matching handoff.
        win.sessionStorage.setItem(key, '')
        win.sessionStorage.removeItem(key)
      } catch { animate = false }
    }
    if (!animate && !navigate && !save) {
      if (returnKey) native = { link, event }
      return
    }
    event.preventDefault()
    const run = begin(link, new win.URL(link.href))
    if (current === run) depart(run, animate)
  }
  function mount() {
    if (!doc.body) return
    observer?.disconnect()
    doc.body.append(dialog)
    if (navigate) return
    let entry
    try {
      const text = win.sessionStorage.getItem(key)
      if (text) win.sessionStorage.removeItem(key)
      entry = JSON.parse(text)
    } catch { return }
    if (entry && entry.destination === path(location) && entry.until > Date.now() && enabled() &&
        win.performance.getEntriesByType?.('navigation')[0]?.type !== 'back_forward') {
      const run = begin(null, new win.URL(location.href))
      if (current === run) reveal(run)
    }
  }
  function destroy() {
    if (life.signal.aborted) return
    life.abort()
    observer?.disconnect()
    signal?.removeEventListener('abort', destroy)
    cancel()
    if (held) uncover()
    dialog.remove()
    cover?.remove()
  }
  const api = { cancel, destroy, get state() { return state } }
  if (signal?.aborted || !dialog.showModal) {
    destroy()
    return api
  }
  signal?.addEventListener('abort', destroy, { once: true })
  listen(button, 'click', cancel)
  listen(dialog, 'cancel', event => { event.preventDefault(); cancel() })
  listen(win, 'keydown', event => {
    if (current && event.key === 'Escape') {
      event.preventDefault()
      cancel()
    }
  }, true)
  listen(win, 'click', click)
  listen(reduced, 'change', () => { if (current && !enabled()) current.visual.abort() })
  listen(win, 'pagehide', hide)
  listen(win, 'pageshow', show)
  if (doc.body) mount()
  else {
    observer = new win.MutationObserver(mount)
    observer.observe(doc.documentElement, { childList: true })
  }
  return api
}
