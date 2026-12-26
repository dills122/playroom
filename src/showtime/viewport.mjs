// Resize a live preview without reloading its document. Only a new URL replaces the frame.
export function viewport(frame, { width = 1180 } = {}) {
  const stage = frame.parentElement
  function fit(size = width) {
    if (size > 0) width = size
    const scale = Math.min(1, stage.clientWidth / width)
    if (!scale) return
    const factor = 'scale(' + scale + ') translateX(-50%)'
    Object.assign(frame.style, {
      width: width + 'px',
      height: Math.round(stage.clientHeight / scale) + 'px',
      transform: factor,
    })
  }
  const watch = new ResizeObserver(() => fit())
  watch.observe(stage)
  fit()
  return {
    fit,
    open(src, title) {
      const copy = frame.cloneNode(false)
      copy.title = title
      copy.src = src
      frame.replaceWith(copy)
      frame = copy
      fit()
    },
    clear() {
      frame.removeAttribute('src')
    },
    destroy() {
      watch.disconnect()
    },
  }
}
