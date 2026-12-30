// Optional visual effects. The caller owns the swap, links and cover artwork.
function time(value, name) {
  if (!Number.isFinite(value) || value < 0) throw new RangeError(name + ' must be a nonnegative number of milliseconds')
  return value
}

function sceneDuration(style) {
  const match = /^((?:\d*\.)?\d+)(ms|s)$/.exec(style.getPropertyValue('--pr-duration-scene').trim())
  return match ? Number(match[1]) * (match[2] === 's' ? 1000 : 1) : 430
}

function motion(element, enabled) {
  const media = element.ownerDocument.defaultView.matchMedia('(prefers-reduced-motion: reduce)')
  return { media, enabled: enabled ?? (() => !media.matches) }
}

// A departure may remain on screen after pagehide. Hold completed poses until
// reset, even if the trip signal has been aborted in the meantime.
function play({ media, enabled }, owned = true) {
  let active, effects = []
  function settle(result) {
    const run = active
    if (!run) return
    active = undefined
    media.removeEventListener('change', preference)
    run.signal?.removeEventListener('abort', reset)
    run.resolve(result)
  }
  function reset() {
    settle('cancelled')
    if (owned) for (const effect of effects) effect.cancel()
    effects = []
  }
  function finish() {
    if (active && owned) for (const effect of effects) effect.finish()
    settle('skipped')
  }
  function preference() {
    if (!enabled()) finish()
  }
  function start(create, signal, reverse) {
    if (signal?.aborted || !enabled()) {
      reset()
      return Promise.resolve(signal?.aborted ? 'cancelled' : 'skipped')
    }
    if (owned && active && reverse !== active.reverse) {
      settle('cancelled')
      for (const effect of effects) {
        // reverse() auto-rewinds from zero to the far end. A second click
        // before the first frame must keep the cover at the current pose.
        const position = effect.currentTime
        effect.reverse()
        if (effect.currentTime !== position) effect.currentTime = position
      }
    } else {
      reset()
      effects = create()
    }
    if (!effects.length) return Promise.resolve('skipped')
    return new Promise(resolve => {
      const run = active = { signal, reverse, resolve }
      media.addEventListener('change', preference)
      signal?.addEventListener('abort', reset, { once: true })
      Promise.all(effects.map(a => a.finished)).then(
        () => { if (active === run) settle('finished') },
        () => { if (active === run) reset() }
      )
    })
  }
  return { start, reset, finish }
}

export function coverEffect(cover, options = {}) {
  const { effect = 'css', enabled } = options
  const paired = effect === 'split' || effect === 'curtain'
  if (!paired && !['css', 'fade', 'wipe'].includes(effect))
    throw new TypeError('Unknown cover effect: ' + effect)
  if (typeof cover === 'string') {
    const el = document.createElement('div')
    el.className = cover
    el.setAttribute('aria-hidden', 'true')
    if (paired) el.append(document.createElement('div'), document.createElement('div'))
    else el.textContent = options.text ?? ''
    cover = el
  }
  if (!cover?.ownerDocument?.defaultView) throw new TypeError('A cover element is required')
  if (paired && cover.children.length !== 2) throw new TypeError(effect + ' needs two cover panels')
  const player = play(motion(cover, enabled), effect !== 'css')
  function run(reverse, { signal, duration, delay, easing } = {}) {
    return player.start(() => {
      if (effect === 'css') {
        // Ignore a looping decoration, a paused animation or a child spinner.
        return (cover.getAnimations?.() || []).filter(a =>
          a.animationName && a.playState === 'running' && Number.isFinite(a.effect.getComputedTiming().endTime))
      }
      if (!cover.animate) return []
      const style = cover.ownerDocument.defaultView.getComputedStyle(cover)
      const ms = time(duration ?? options.duration ?? sceneDuration(style), 'duration')
      const curve = style.getPropertyValue('--pr-ease-mechanical').trim() || 'cubic-bezier(.48,0,.37,1)'
      const timing = {
        duration: ms, delay: time(delay ?? options.delay ?? 0, 'delay'),
        easing: easing ?? options.easing ?? (paired ? curve : 'ease-in-out'),
        direction: reverse ? 'reverse' : 'normal', fill: 'both'
      }
      if (!ms) return []
      const panels = paired ? [...cover.children] : [cover]
      return panels.map((node, i) => {
        const delta = i ? '101%' : '-101%'
        const from = effect === 'split' ? '0,' + delta : delta + ',0'
        const frames = effect === 'fade' ? [{opacity:0}, {opacity:1}] : [
          {transform:'translate3d(' + from + ',0)'}, {transform:'translate3d(0,0,0)'}
        ]
        return node.animate(frames, timing)
      })
    }, signal, reverse)
  }
  return {
    cover, leave: options => run(false, options), arrive: options => run(true, options),
    finish: player.finish, reset: player.reset
  }
}

// Capture only styles changed by commitStyles. Keep edits made by other owners
// during the dive, including updates on the very same animated element.
function holdDrawing(camera, restore) {
  const snapshots = new Map()
  for (const a of camera.getAnimations?.({ subtree: true }) || []) {
    const node = a.effect?.target
    if (!a.animationName || !a.commitStyles || !node?.style || a.effect.pseudoElement) continue
    const style = node.style
    if (!snapshots.has(node)) snapshots.set(node, {
      hadStyle:node.hasAttribute('style'),
      before:new Map(Array.from(style, name =>
        [name, [style.getPropertyValue(name), style.getPropertyPriority(name)]]))
    })
    try { a.commitStyles() } catch { /* Some engines cannot commit an SVG transform. */ }
  }
  for (const [node, { before, hadStyle }] of snapshots) {
    const style = node.style
    for (const name of Array.from(style)) {
      const committed = style.getPropertyValue(name)
      const [value, priority] = before.get(name) ?? ['', '']
      const committedPriority = style.getPropertyPriority(name)
      if (committed !== value || committedPriority !== priority) restore.push(() => {
        if (style.getPropertyValue(name) === committed && style.getPropertyPriority(name) === committedPriority)
          style.setProperty(name, value, priority)
      })
    }
    if (!hadStyle) restore.push(() => { if (!style.length) node.removeAttribute('style') })
  }
}

export function zoomTo(camera, target, options = {}) {
  if (!camera?.contains?.(target) || !target?.getBoundingClientRect)
    throw new TypeError('The zoom target must be inside the camera')
  const { viewport, maxScale = 4.5, heightRatio = .82, duration = 750, signal } = options
  if (viewport && !viewport.getBoundingClientRect) throw new TypeError('The viewport must be an element')
  if (!Number.isFinite(maxScale) || maxScale < 1 || !Number.isFinite(heightRatio) || heightRatio <= 0 || heightRatio > 1)
    throw new RangeError('Use maxScale >= 1 and 0 < heightRatio <= 1')
  const win = camera.ownerDocument.defaultView
  const player = play(motion(camera, options.enabled))
  const restore = []
  function reset() {
    player.reset()
    for (const release of restore.splice(0)) release()
  }
  const finished = player.start(() => {
    if (!time(duration, 'duration') || !camera.animate) return []
    const p = target.getBoundingClientRect()
    const box = camera.getBoundingClientRect()
    const view = viewport?.getBoundingClientRect() ?? { left:0, top:0, width:win.innerWidth, height:win.innerHeight }
    if (!p.width || !p.height || !view.width || !view.height) return []
    const x = p.left + p.width / 2, y = p.top + p.height / 2
    const dx = view.left + view.width / 2 - x, dy = view.top + view.height / 2 - y
    const scale = Math.max(1, Math.min(maxScale, view.width / p.width, view.height * heightRatio / p.height))
    const transformOrigin = (x - box.left) + 'px ' + (y - box.top) + 'px'
    // Ease the pan ahead of the zoom. Geometric scaling keeps a large jump
    // from feeling abrupt at the beginning or end of the path.
    const frames = Array.from({length:33}, (_, i) => {
      const zoom = (1 - Math.cos(Math.PI * i / 32)) / 2
      const pan = zoom * (2 - zoom)
      return { transformOrigin, transform:'translate3d(' + dx*pan + 'px,' + dy*pan + 'px,0) scale(' + Math.pow(scale,zoom) + ')' }
    })
    if (options.holdDrawing) holdDrawing(camera, restore)
    return [camera.animate(frames, { duration, fill: 'forwards' })]
  }, signal)
  finished.then(result => { if (result === 'cancelled') reset() })
  return { finished, finish: player.finish, reset }
}
