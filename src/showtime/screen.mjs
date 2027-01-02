import { observeViewport } from './resize.mjs'

// One authored composition and an optional unscaled footer. Scale the completed
// layout so link positions and container breakpoints stay in design pixels.
export function fitScreen(
  host,
  {
    canvas = host.querySelector(':scope > main'),
    toggle = host.querySelector('[data-fit-toggle]'),
    mode = 'contain',
    smart = false,
    flexible = smart,
    minTarget = smart ? 44 : 0,
    focus = '50% 50%',
    minScale = 0.65,
    maxScale = 1.4,
    enabled = true,
    change,
  } = {}
) {
  if (!canvas || canvas.parentElement !== host)
    throw new TypeError('Expected a direct canvas child')
  const footer = host.querySelector(':scope > footer')
  const print = matchMedia('print')
  const events = new AbortController()
  let result,
    stopResize,
    disposed = false,
    forceFit = false
  let frame = 0
  // ResizeObserver cannot synchronously resize its own observed canvas.
  const watch = new ResizeObserver(() => {
    if (!smart) return refresh()
    if (!frame) frame = requestAnimationFrame(refresh)
  })
  function publish(scale, fits, detail = {}) {
    if (
      result &&
      result.scale === scale &&
      result.fits === fits &&
      result.enabled === enabled &&
      result.width === detail.width &&
      result.minTarget === detail.minTarget &&
      result.reason === detail.reason &&
      result.strategy === detail.strategy
    )
      return
    result = { scale, fits, enabled, ...detail }
    toggle?.setAttribute('aria-pressed', String(fits))
    change?.(result)
  }
  // An opt-in width search lets an illustrated layout reflow *before* reducing
  // touch targets. Keep trial widths out of the author’s styles and callbacks.
  let measuring = false
  const boards = () => [
    ...(canvas.matches('.pr-composition') ? [canvas] : []),
    ...canvas.querySelectorAll('.pr-composition'),
  ]
  function refresh() {
    cancelAnimationFrame(frame)
    frame = 0
    if (disposed || !enabled || print.matches || measuring) return
    measuring = true
    try {
      measure()
    } finally {
      measuring = false
    }
  }
  function measure() {
    const style = getComputedStyle(host)
    const width = host.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
    const height =
      host.clientHeight -
      parseFloat(style.paddingTop) -
      parseFloat(style.paddingBottom) -
      (footer?.offsetHeight || 0) -
      (parseFloat(style.rowGap) || 0)
    if (width <= 0) return
    const search = smart && (mode === 'contain' || mode === 'adaptive')
    const surfaces = search ? boards() : []
    const drawings = search && canvas.querySelectorAll('.pr-drawing')
    const controls = () => minTarget
      ? [...canvas.querySelectorAll('button,a[href],input,select,textarea,[data-target]')]
      : []
    let targets = controls()
    const transform = getComputedStyle(canvas).transform
    const matrix = new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
    function sample(limit, probe, ratio = 0) {
      if (search) {
        if (limit) canvas.style.setProperty('--pr-fit-width', limit + 'px')
        else canvas.style.removeProperty('--pr-fit-width')
        if (ratio) canvas.style.setProperty('--pr-fit-ratio', String(ratio))
        else canvas.style.removeProperty('--pr-fit-ratio')
        for (const root of surfaces)
          root.dispatchEvent(new CustomEvent('pr:measure', { detail: { probe } }))
        // Only commit the chosen width. Probes must not switch the scene or
        // invoke scene callbacks while testing candidate layouts.
        if (!probe && drawings.length) {
          for (const drawing of drawings) drawing.dispatchEvent(new Event('pr:measure'))
          // A frame switch can replace every button without changing aspect.
          targets = controls()
        }
      }
      const w = canvas.offsetWidth,
        h = canvas.offsetHeight
      if (!w || !h) return null
      let scale = Math.max(
        0,
        Math.min(
          maxScale,
          width / (Math.abs(matrix.a) * w + Math.abs(matrix.c) * h),
          height / (Math.abs(matrix.b) * w + Math.abs(matrix.d) * h)
        )
      )
      if (mode === 'cover') scale = Math.max(width / w, height / h)
      if (mode === 'pixel' && scale >= 1) scale = Math.max(1, Math.floor(scale))
      const smallest = targets.reduce(
        (n, el) =>
          el.offsetWidth && el.offsetHeight
            ? Math.min(n, el[Symbol.for('playroom.targetSize')]?.measure() ?? Math.min(el.offsetWidth, el.offsetHeight))
            : n,
        Infinity
      )
      const floor = Math.max(minScale, minTarget / smallest)
      return {
        limit,
        ratio,
        w,
        scale,
        floor,
        target: smallest === Infinity ? null : smallest,
        fallback: surfaces.some((el) => el.hasAttribute('data-fallback')),
        docked: search ? canvas.querySelectorAll('[data-docked]').length : 0,
        overflow: search && canvas.scrollWidth > w + 1,
      }
    }
    let best = sample(0, search)
    if (!best) return
    let trials = 1
    const safe = (s) => s && s.scale >= s.floor && !s.overflow
    if (search && !safe(best) && height > 0) {
      const natural = best
      const original = parseFloat(canvas.style.getPropertyValue('--pr-place-ratio'))
      const dock = parseFloat(canvas.style.getPropertyValue('--pr-dock-height')) || 0
      // Sample a bounded range, in descending order. A narrower stage may
      // change the whole composition, so the objective is not monotonic.
      const minimum = Math.max(320, Math.ceil(natural.w * 0.36))
      const step = Math.max(12, Math.ceil((natural.w - minimum) / 12))
      const predicted = Math.floor((natural.w * natural.scale) / natural.floor)
      const widths = new Set([predicted, minimum])
      for (let w = natural.w - step; w > minimum; w -= step) widths.add(w)
      for (const candidate of [...widths].sort((a, b) => b - a)) {
        if (!(candidate >= minimum && candidate < natural.w)) continue
        const trial = sample(candidate, true)
        trials++
        if (!safe(trial) || (trial.fallback && !natural.fallback)) continue
        if (best === natural || trial.docked < best.docked) best = trial
        if (!best.docked) break
      }
      // Only a bare composition can trade vertical room for horizontal space.
      // Keep the aspect of artwork and controls. Never alter a layered picture
      // whose overlays might depend on pixel registration.
      if (
        best === natural &&
        flexible &&
        surfaces.length === 1 &&
        surfaces[0] === canvas &&
        !canvas.querySelector('.pr-overlay') &&
        width > height &&
        height >= 160
      ) {
        for (const fraction of [1, 0.86, 0.72, 0.62]) {
          const w = Math.floor(natural.w * fraction)
          if (w < minimum) break
          for (const reserved of new Set([0, dock || 64])) {
            const ratio = Math.min(original * 1.65, w / Math.max(1, height - reserved - 1))
            if (!(ratio > original)) continue
            const trial = sample(w, true, ratio)
            trials++
            if (!safe(trial) || trial.fallback || canvas.scrollHeight > canvas.offsetHeight + 1)
              continue
            if (best === natural || trial.docked < best.docked) best = trial
            if (best.docked === 0) break
          }
          if (best !== natural && !best.docked) break
        }
      }
    }
    if (search) best = sample(best.limit, false, best.ratio) || best
    const { scale, floor } = best
    if (scale >= floor) forceFit = false
    const fits = scale > 0 && (forceFit || mode === 'kiosk' || mode === 'cover' || safe(best))
    const appliedScale = fits ? scale : 1
    host.dataset.prFit = fits ? 'on' : 'flow'
    canvas.style.setProperty('--pr-screen-scale', appliedScale)
    const detail = search
      ? {
          strategy: fits ? (best.ratio ? 'reshape' : best.limit ? 'reflow' : 'scale') : 'flow',
          width: best.w,
          trials,
          minTarget: best.target === null ? null : Math.floor(best.target * appliedScale),
          reason: fits ? null : best.overflow ? 'overflow' : scale < minScale ? 'scale' : 'target',
        }
      : {}
    publish(appliedScale, fits, detail)
  }
  function clear() {
    stopResize?.()
    stopResize = undefined
    watch.disconnect()
    cancelAnimationFrame(frame)
    frame = 0
    if (smart) {
      canvas.style.removeProperty('--pr-fit-width')
      canvas.style.removeProperty('--pr-fit-ratio')
    }
    host.removeAttribute('data-pr-fit')
    host.removeAttribute('data-fit-mode')
    canvas.style.removeProperty('--pr-fit-focus')
    canvas.removeAttribute('data-pr-canvas')
    canvas.style.removeProperty('--pr-screen-scale')
  }
  function set(value, force = false) {
    if (disposed) return
    enabled = Boolean(value) && mode !== 'natural'
    forceFit = enabled && force
    if (!enabled) {
      clear()
      publish(1, false)
      return
    }
    host.dataset.prFit = 'on'
    canvas.dataset.prCanvas = ''
    host.dataset.fitMode = mode
    canvas.style.setProperty('--pr-fit-focus', focus)
    for (const el of [host, canvas, footer]) if (el) watch.observe(el, { box: 'border-box' })
    refresh()
    if (enabled && !disposed) stopResize ??= observeViewport(host, refresh)
  }
  if (smart) {
    const schedule = () => {
      if (enabled && !disposed && !measuring && !frame) frame = requestAnimationFrame(refresh)
    }
    document.fonts?.addEventListener('loadingdone', schedule, { signal: events.signal })
    canvas.addEventListener('pr:layout', schedule, { capture: true, signal: events.signal })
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
