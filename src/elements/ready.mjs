// Wait for a group of interactive hosts, regardless of registration order.
// Display-only, disabled and manual hosts do not have live controllers.
export function whenReady(hosts, callback, { signal } = {}) {
  const ordered = Array.from(hosts)
  const controls = [...new Set(ordered)]
  if (!controls.length || controls.some((el) => !el?.addEventListener) || typeof callback !== 'function')
    throw new TypeError('whenReady expects interactive elements and a callback')
  let stopped = false
  function stop() {
    stopped = true
    for (const el of controls) el.removeEventListener('pr-ready', check)
    signal?.removeEventListener('abort', stop)
  }
  function check(event) {
    if (stopped || (event && event.target !== event.currentTarget)) return
    if (!controls.every((el) => el.controller)) return
    stop()
    callback(...ordered.map(el => el.controller))
  }
  if (!signal?.aborted) {
    for (const el of controls) el.addEventListener('pr-ready', check)
    signal?.addEventListener('abort', stop, { once: true })
    check()
  }
  return stop
}

// pr-* events bubble. Only the emitting element can vouch for its own detail type.
export function onHost(host, type, callback, { signal } = {}) {
  // A linked control also hears choices made on its partners, which do not bubble.
  const types = type === 'pr-link-change' ? [type, 'pr-link-partner'] : [type]
  function listen(event) {
    if (event.target !== host || event.composedPath()[0] !== host) return
    // A partner's copy travels under another name, so no ancestor hears it twice.
    if (event.type !== type) Object.defineProperty(event, 'type', { value: type })
    callback(event.detail, event)
  }
  for (const name of types) host.addEventListener(name, listen, { signal })
  return () => {
    for (const name of types) host.removeEventListener(name, listen)
  }
}
