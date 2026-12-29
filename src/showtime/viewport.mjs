// Resize a live preview without reloading its document. Only a new URL replaces the frame.
export function viewport(frame, { width = 1180 } = {}) {
  if (frame?.localName !== 'iframe' || !frame.parentElement)
    throw new TypeError('Viewport needs an iframe inside a container')
  const stage = frame.parentElement
  // Keep the measured box independent of its child, even without Playroom CSS.
  const styled = frame.hasAttribute('style')
  const stageStyled = stage.hasAttribute('style')
  const original = {}
  for (const key of ['width', 'height', 'top', 'transform', 'left', 'position', 'transformOrigin'])
    original[key] = frame.style[key]
  const title = frame.getAttribute('title')
  const src = frame.getAttribute('src')
  const position = stage.style.position
  const ratio = stage.style.aspectRatio
  const anchor = getComputedStyle(stage).position === 'static'
  if (anchor) stage.style.position = 'relative'
  Object.assign(frame.style, { position: 'absolute', left: '50%', transformOrigin: 'top left' })
  const auto = !stage.clientHeight && getComputedStyle(stage).aspectRatio === 'auto'
  if (auto) stage.style.aspectRatio = '16 / 10'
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
      // An element's controller and its framework both hold the original DOM reference.
      if (stage.localName === 'pr-viewport') {
        frame.title = title
        frame.src = src
        return
      }
      const copy = frame.cloneNode(false)
      copy.title = title
      copy.src = src
      frame.replaceWith(copy)
      frame = copy
      fit()
    },
    clear() {
      // Navigating a live iframe to about:blank discards the browser's
      // Forward entry when Back closes a preview. Clear a detached frame.
      if (stage.localName === 'pr-viewport' || frame.parentNode !== stage) {
        frame.removeAttribute('src')
        return
      }
      const next = frame.nextSibling
      frame.remove()
      frame.removeAttribute('src')
      stage.insertBefore(frame, next)
    },
    destroy() {
      watch.disconnect()
      Object.assign(frame.style, original)
      if (anchor) stage.style.position = position
      if (auto) stage.style.aspectRatio = ratio
      if (!styled && !frame.style.length) frame.removeAttribute('style')
      if (!stageStyled && !stage.style.length) stage.removeAttribute('style')
      if (stage.localName === 'pr-viewport') {
        if (title === null) frame.removeAttribute('title')
        else frame.title = title
        if (src === null) frame.removeAttribute('src')
        else if (src !== frame.getAttribute('src')) frame.setAttribute('src', src)
      }
    },
  }
}
