// ResizeObserver delivers after animation callbacks. On rotation, waiting another
// frame can paint a landscape drawing inside a portrait page. Handle the viewport
// event immediately and keep each controller's observer for container changes.
const views = new WeakMap()

function depth(node) {
  let count = 0
  while ((node = node.parentNode || node.host)) count++
  return count
}

export function observeViewport(root, refresh) {
  const win = root.ownerDocument.defaultView
  if (!win) return () => {}
  if (!views.has(win)) {
    const entries = new Set()
    function resize() {
      // A child can mount before its parent or move to another board. Take a
      // snapshot in the current nesting order and honor disposal during a pass.
      const pending = [...entries].map((item) => [depth(item.root), item])
      pending.sort((a, b) => a[0] - b[0])
      for (const [, item] of pending) {
        if (!entries.has(item) || !item.root.isConnected) continue
        // Keep the error visible without blocking unrelated boards in the same window.
        try {
          item.refresh()
        } catch (error) {
          if (win.reportError) win.reportError(error)
          else console.error(error)
        }
      }
    }
    views.set(win, { entries, resize })
    win.addEventListener('resize', resize)
  }
  const { entries, resize } = views.get(win)
  const item = { root, refresh }
  entries.add(item)
  return () => {
    if (entries.delete(item) && !entries.size) {
      win.removeEventListener('resize', resize)
      views.delete(win)
    }
  }
}
