// Each entry point also ships as a standalone script. Gather the writes started
// together, even when the page loads the collection and save slot separately.
function waitForLink(write, ok) {
  const win = globalThis
  if (!win.document || !win.addEventListener) return
  const key = Symbol.for('playroom.pendingLink')
  const batch = (win[key] ??= [])
  batch.push(write.then(ok, () => false))
  if (batch.length > 1) return

  // Listen only for the immediate default action. Leave routers, downloads,
  // alternate targets, cross-origin links and fragment jumps to the browser.
  function follow(event) {
    const a = event.target?.closest?.('a[href]')
    if (!a || !event.cancelable || event.defaultPrevented || event.button ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        a.origin !== location.origin || !/^https?:$/.test(a.protocol) ||
        a.matches('[download],[rel],[referrerpolicy],[ping],[attributionsrc]') ||
        (a.target || document.querySelector('base[target]')?.target || '_self') !== '_self' ||
        (a.pathname === location.pathname && a.search === location.search)) return
    event.preventDefault()
    const from = location.href, to = a.href
    clear()
    // A slow save must not redirect after the visitor has already left or
    // has chosen another destination, including on a back/forward cache restore.
    let current = true
    const cancel = () => { current = false }
    win.addEventListener('pagehide', cancel)
    win.addEventListener('click', cancel)
    Promise.all(batch).then(results => {
      win.removeEventListener('pagehide', cancel)
      win.removeEventListener('click', cancel)
      if (current && results.every(Boolean) && location.href === from) location.assign(to)
    })
  }
  function clear() {
    win.removeEventListener('click', follow)
    if (win[key] === batch) delete win[key]
  }
  win.addEventListener('click', follow)
  setTimeout(clear, 0)
}

// Coordinate asynchronous writes per storage key. Synchronous callers can only
// detect stale data. A forced departure can flush a pending write only as best effort.
module.exports = async function locked(key, before, read, write, ok = Boolean) {
  const win = globalThis
  const locks = key != null && win.navigator?.locks
  if (!locks) return write()
  const name = 'playroom:' + key
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
  let result
  const once = () => (result ??= write())
  async function commit(waiting) {
    // A queued writer may receive the lock before storage reaches its tab.
    if (waiting) {
      try {
        // No-op, failed and already-empty resets send no storage event.
        const deadline = Date.now() + 1000
        while (read() === before && Date.now() < deadline) await delay(16)
      } catch { /* The ordinary write path reports storage errors. */ }
    } else await delay(32)
    once()
    await delay(16)
    return result
  }
  win.addEventListener?.('pagehide', once)
  try {
    const pending = locks.request(name, { ifAvailable: true }, lock =>
      lock ? commit(false) : locks.request(name, () => commit(true))
    )
    waitForLink(pending, ok)
    return await pending
  } finally {
    win.removeEventListener?.('pagehide', once)
  }
}
