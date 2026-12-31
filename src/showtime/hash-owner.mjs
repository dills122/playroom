// The links and worlds entry points may come from separate script bundles.
// Only one Playroom writer may change this window's fragment at a time.
const slot = Symbol.for('playroom.history.owner')
export function claimHash(win, name, signal) {
  const current = win[slot]
  if (current)
    throw new TypeError(name + ' cannot share the URL hash with ' + current.name +
      '. Give one world history: false or omit hash from linkControls. Destroy the previous owner before remounting.')
  const owner = { name }
  function release() {
    if (win[slot] === owner) delete win[slot]
    signal?.removeEventListener('abort', release)
  }
  if (!signal?.aborted) {
    win[slot] = owner
    signal?.addEventListener('abort', release, { once: true })
  }
  return release
}
