// Place first, then check real, transformed boxes (including wrapped text).
// Keep DOM order and focus intact. Never move or clone a navigation target.
export function composition(root, { minWidth = 520, gap = 8, change } = {}) {
  let last,
    pending,
    dead = false
  const nodes = () => [...root.children].filter((el) => el.matches('.pr-anchor,.pr-center'))
  const queue = () => {
    if (!pending && !dead) pending = requestAnimationFrame(refresh)
  }
  const sizes = new WeakMap()
  const resize = new ResizeObserver((entries) => {
    for (const {
      target,
      contentRect: { width, height },
    } of entries) {
      const size = target === root ? width : width + ':' + height
      if (sizes.get(target) !== size) {
        sizes.set(target, size)
        queue()
      }
    }
  })
  const mutations = new MutationObserver(queue)
  mutations.observe(root, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['hidden', 'src'],
  })
  // Image load errors do not bubble. Listen on the capture path.
  root.addEventListener('load', queue, true)
  root.addEventListener('error', queue, true)
  let watched = new Set()
  function refresh() {
    if (dead) return
    cancelAnimationFrame(pending)
    pending = 0
    const all = nodes(),
      now = new Set([root, ...all])
    for (const el of watched) if (!now.has(el)) resize.unobserve(el)
    for (const el of now) if (!watched.has(el)) resize.observe(el)
    watched = now
    const items = all.filter((el) => !el.hidden && el.matches('.pr-anchor'))
    const layout = root.dataset.layout
    // Directory styles can resize the frame or its links. Measure without them.
    delete root.dataset.fallback
    let reason = root.clientWidth < minWidth ? 'width' : !items.length ? 'empty' : ''
    const picture = root.querySelector(':scope > .pr-center img')
    if (picture && (!picture.complete || !picture.naturalWidth)) reason = 'image'
    if (!reason) {
      items.forEach((el, i) =>
        el.style.setProperty('--pr-step', i / Math.max(1, items.length - (layout === 'arc' ? 1 : 0)))
      )
      root.setAttribute('data-arranged', '')
      const r = root.getBoundingClientRect(),
        boxes = []
      for (const el of all) {
        if (!el.getClientRects().length) continue
        const b = el.getBoundingClientRect()
        if (
          b.left < r.left + gap ||
          b.top < r.top + gap ||
          b.right > r.right - gap ||
          b.bottom > r.bottom - gap
        ) {
          reason = 'edge'
          break
        }
        if (
          boxes.some(
            (a) =>
              a.left < b.right + gap &&
              b.left < a.right + gap &&
              a.top < b.bottom + gap &&
              b.top < a.bottom + gap
          )
        ) {
          reason = 'overlap'
          break
        }
        boxes.push(b)
      }
    }
    if (reason) {
      root.removeAttribute('data-arranged')
      root.dataset.fallback = reason
    }
    if (last !== reason) {
      last = reason
      change?.(reason)
    }
    return reason
  }
  refresh()
  return {
    refresh,
    destroy() {
      dead = true
      cancelAnimationFrame(pending)
      root.removeEventListener('load', queue, true)
      root.removeEventListener('error', queue, true)
      mutations.disconnect()
      resize.disconnect()
      root.removeAttribute('data-arranged')
      delete root.dataset.fallback
      for (const el of nodes()) el.style.removeProperty('--pr-step')
    },
  }
}
