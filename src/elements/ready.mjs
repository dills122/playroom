// Wait for a group of interactive hosts, regardless of registration order.
// Display-only, disabled and manual hosts do not have live controllers.
export function whenReady(hosts, callback, { signal } = {}) {
  const controls = Array.from(new Set(hosts))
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
    callback()
  }
  if (!signal?.aborted) {
    for (const el of controls) el.addEventListener('pr-ready', check)
    signal?.addEventListener('abort', stop, { once: true })
    check()
  }
  return stop
}
