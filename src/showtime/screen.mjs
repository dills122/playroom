// One authored composition and an optional unscaled footer. Scale the completed
// layout so link positions and container breakpoints stay in design pixels.
export function fitScreen(
  host,
  {
    canvas = host.querySelector(':scope > main'),
    toggle = host.querySelector('[data-fit-toggle]'),
    minScale = 0.65,
    maxScale = 1.4,
    enabled = true,
    change,
  } = {}
) {
  if (!canvas || canvas.parentElement !== host) throw new TypeError('Expected a direct canvas child')
  const footer = host.querySelector(':scope > footer')
  const print = matchMedia('print')
  const events = new AbortController()
  let result,
    disposed = false,
    forceFit = false
  const watch = new ResizeObserver(refresh)
  function publish(scale, fits) {
    if (result && result.scale === scale && result.fits === fits && result.enabled === enabled) return
    result = { scale, fits, enabled }
    toggle?.setAttribute('aria-pressed', String(fits))
    change?.(result)
  }
  function refresh() {
    if (disposed || !enabled || print.matches) return
    const style = getComputedStyle(host)
    const width = host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    const height =
      host.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) -
      (footer?.offsetHeight || 0) -
      (parseFloat(style.rowGap) || 0)
    const w = canvas.offsetWidth,
      h = canvas.offsetHeight
    if (!w || !h || !width) return
    // Allow a rotated canvas without measuring a previously scaled rectangle.
    const transform = getComputedStyle(canvas).transform
    const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
    const scale = Math.max(
      0,
      Math.min(
        maxScale,
        width / (Math.abs(matrix.a) * w + Math.abs(matrix.c) * h),
        height / (Math.abs(matrix.b) * w + Math.abs(matrix.d) * h)
      )
    )
    if (scale >= minScale) forceFit = false
    const fits = scale > 0 && (forceFit || scale >= minScale)
    host.dataset.prFit = fits ? 'on' : 'flow'
    canvas.style.setProperty('--pr-screen-scale', fits ? scale : 1)
    publish(fits ? scale : 1, fits)
  }
  function clear() {
    watch.disconnect()
    host.removeAttribute('data-pr-fit')
    canvas.removeAttribute('data-pr-canvas')
    canvas.style.removeProperty('--pr-screen-scale')
  }
  function set(value, force = false) {
    if (disposed) return
    enabled = Boolean(value)
    forceFit = enabled && force
    if (!enabled) {
      clear()
      publish(1, false)
      return
    }
    host.dataset.prFit = 'on'
    canvas.dataset.prCanvas = ''
    for (const el of [host, canvas, footer]) if (el) watch.observe(el, { box: 'border-box' })
    refresh()
  }
  print.addEventListener('change', refresh, { signal: events.signal })
  const hidden = toggle?.hidden,
    pressed = toggle?.getAttribute('aria-pressed')
  if (toggle) {
    toggle.hidden = false
    // A deliberate click can opt back into fitting even below the automatic limit.
    toggle.addEventListener('click', () => set(!result?.fits, true), { signal: events.signal })
  }
  set(enabled)
  return {
    set,
    refresh,
    get state() {
      return result
    },
    destroy() {
      disposed = true
      clear()
      events.abort()
      if (toggle) {
        toggle.hidden = hidden
        if (pressed == null) toggle.removeAttribute('aria-pressed')
        else toggle.setAttribute('aria-pressed', pressed)
      }
    },
  }
}
