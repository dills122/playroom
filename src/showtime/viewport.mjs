// Resize a live preview without reloading its document. Only a new URL replaces the frame.
export function viewport(frame, { width = 1180 } = {}) {
  const stage = frame.parentElement
  let height = 0
  function fit(size = width, tall = height) {
    height = tall || 0
    if (size > 0) width = size
    const scale = Math.min(1, stage.clientWidth / width, height ? stage.clientHeight / height : 1)
    if (!scale) return
    const factor = 'scale(' + scale + ') translateX(-50%)'
    Object.assign(frame.style, {
      width: width + 'px',
      top: height ? (stage.clientHeight - height * scale) / 2 + 'px' : '0px',
      height: (height || Math.round(stage.clientHeight / scale)) + 'px',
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
