// Keep labels attached to a picture until actual signs no longer clear each other.
export function atlas(root, key, visit) {
  const image = root.querySelector(':scope > img')
  const pins = Array.from(root.querySelectorAll(':scope > .pr-hotspot'))
  const events = new AbortController(),
    opts = { signal: events.signal }
  const labels = pins.map((b) => b.textContent)
  const suffixes = []
  // A server that knows the picture's size can mark the scene ready before it loads.
  const served = root.hasAttribute('data-ready')
  let frame = 0
  function refresh() {
    frame = 0
    if (!image || image.complete) root.toggleAttribute('data-ready', !!image?.naturalWidth)
    root.removeAttribute('data-crowded')
    if (
      !root.hasAttribute('data-ready') ||
      !pins.length ||
      getComputedStyle(pins[0]).position !== 'absolute'
    )
      return
    const r = image.getBoundingClientRect(),
      boxes = []
    for (const el of pins) {
      if (el.hidden) continue
      const b = el.getBoundingClientRect()
      if (
        b.left < r.left ||
        b.right > r.right ||
        b.top < r.top ||
        b.bottom > r.bottom ||
        boxes.some(
          (a) =>
            a.left < b.right + 6 &&
            a.right + 6 > b.left &&
            a.top < b.bottom + 6 &&
            a.bottom + 6 > b.top
        )
      ) {
        root.setAttribute('data-crowded', '')
        return
      }
      boxes.push(b)
    }
  }
  function queue() {
    if (!events.signal.aborted && !frame) frame = requestAnimationFrame(refresh)
  }
  pins.forEach((b, i) => {
    const [x, y] = b.dataset.at?.split(',') || []
    if (x && y) {
      b.style.setProperty('--pr-x', x + '%')
      b.style.setProperty('--pr-y', y + '%')
    }
    b.addEventListener('click', () => visit(Number(b.dataset[key] ?? i), b), opts)
  })
  const resize = new ResizeObserver(queue)
  if (image) {
    resize.observe(image)
    image.addEventListener('load', queue, opts)
    image.addEventListener('error', queue, opts)
  }
  const changes = new MutationObserver(queue)
  // Visibility changes affect collisions. Ignore our own layout attributes.
  changes.observe(root, { characterData: true, childList: true, subtree: true, attributeFilter: ['hidden'] })
  document.fonts?.addEventListener('loadingdone', queue, opts)
  queue()
  return {
    pins,
    labels,
    refresh: queue,
    mark(ids, { marks, symbols, suffix = '' } = {}) {
      pins.forEach((b, i) => {
        const won = ids.includes(i)
        b.toggleAttribute('data-earned', won)
        // Keep the link's existing artwork, labels and listeners intact.
        if (won && suffix) {
          const mark = (suffixes[i] ??= b.ownerDocument.createTextNode(suffix))
          if (mark.data !== suffix) mark.data = suffix
          if (mark.parentNode !== b) b.append(mark)
        } else suffixes[i]?.remove()
        if (marks?.[i]) {
          marks[i].toggleAttribute('data-earned', won)
          marks[i].textContent = won ? symbols?.[i] || '★' : '?'
        }
      })
      queue()
    },
    destroy() {
      resize.disconnect()
      changes.disconnect()
      events.abort()
      cancelAnimationFrame(frame)
      suffixes.forEach((mark) => mark.remove())
      if (!served) root.removeAttribute('data-ready')
      root.removeAttribute('data-crowded')
    },
  }
}
