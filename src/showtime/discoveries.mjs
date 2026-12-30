// Track authored identities, never the order of controls or the ID of a shared dialog.
export function discoveries(keys, { root, initial = [], onChange, signal } = {}) {
  const known = new Set()
  for (const key of keys) {
    if (typeof key !== 'string' || !key.trim() || known.has(key))
      throw new TypeError('Expected a unique discovery key: ' + key)
    known.add(key)
  }
  const found = new Set([...initial].filter(key => known.has(key)))
  const saved = new Map()
  const flag = 'data-pr-discovered'
  let dead = false
  const scope = root?.closest?.('[data-pr-scope]') ?? null
  const owns = node => root.contains(node) && node.closest('[data-pr-scope]') === scope &&
    known.has(node.dataset.prDiscovery)

  function restore(node, value) {
    if (value == null) node.removeAttribute(flag)
    else node.setAttribute(flag, value)
  }
  function refresh() {
    if (dead || !root) return
    for (const [node, value] of saved) {
      if (!owns(node)) {
        restore(node, value)
        saved.delete(node)
      }
    }
    for (const node of root.querySelectorAll('[data-pr-discovery]')) {
      const key = node.dataset.prDiscovery
      if (!owns(node)) continue
      if (!saved.has(node)) saved.set(node, node.getAttribute(flag))
      node.toggleAttribute(flag, found.has(key))
    }
  }
  function destroy() {
    dead = true
    signal?.removeEventListener('abort', destroy)
    for (const [node, value] of saved) restore(node, value)
    saved.clear()
  }
  const api = {
    get count() { return found.size },
    get total() { return known.size },
    get keys() { return [...found] },
    has: key => found.has(key),
    mark(key) {
      if (dead || !known.has(key) || found.has(key)) return false
      found.add(key)
      refresh()
      onChange?.(key, api)
      return true
    },
    reset() {
      if (dead || !found.size) return
      found.clear()
      refresh()
      onChange?.(null, api)
    },
    refresh, destroy,
  }
  if (signal?.aborted) destroy()
  else {
    signal?.addEventListener('abort', destroy, { once: true })
    refresh()
  }
  return api
}
