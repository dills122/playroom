// CSS owns the resting poses and the browser reverses an interrupted transition.
// Observe only the requested property on the declared parts, never ambient effects.
export function coordinateMotion(root, {
  groups, parts, property = 'transform', activeClass = 'open', stagger = 0, onStop, onSkip, signal,
} = {}) {
  if (!root?.querySelectorAll || !groups || !activeClass || /\s/.test(activeClass))
    throw new TypeError('coordinateMotion needs a root, groups selector and one active class')

  const media = root.ownerDocument.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')
  let current, destroyed = false, duration = 0, position = 0

  function settle(result, reason) {
    const run = current
    if (!run) return
    current = undefined
    position = duration
    // Canceling releases the CSS transition. The class already describes its destination.
    for (const a of run.effects) a.cancel()
    run.resolve(result)
    if (reason) for (const item of run.items) {
      if (!item.done && (item.changed || item.effects.length) && !destroyed && !current)
        onSkip?.({ ...item.detail, reason })
    }
  }

  function cancel() { settle('cancelled') }
  function finish() { settle('skipped', 'instant') }
  function preference() {
    if (media.matches) settle('skipped', 'reduced')
  }
  function destroy() {
    destroyed = true
    cancel()
    media?.removeEventListener('change', preference)
    signal?.removeEventListener('abort', destroy)
  }

  function update(choice, options = {}) {
    if (destroyed) return Promise.resolve('cancelled')
    const gap = options.stagger ?? stagger
    if (!Number.isFinite(gap) || gap < 0) throw new TypeError('Use a nonnegative stagger in milliseconds')
    const items = Array.from(root.querySelectorAll(groups), (group, index) => {
      const active = !!(typeof choice === 'function' ? choice(group, index) : choice)
      const nodes = parts ? [...group.querySelectorAll(parts)] : [group]
      return { detail: { group, active }, nodes, changed: active !== group.classList.contains(activeClass) }
    })
    const skip = media?.matches ? 'reduced' : options.instant ? 'instant' : null
    const previous = current
    if (previous && !items.some(item => item.changed) && items.length === previous.items.length &&
        items.every(({ detail }, i) => previous.items[i].detail.group === detail.group)) {
      if (skip) settle('skipped', skip)
      return previous.promise
    }

    // Leave live transitions in place. Removing them now would reset the drawing.
    previous?.resolve('cancelled')
    let resolve, reject
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail })
    const run = current = { items, promise, resolve, effects: [] }
    const trace = result => root.dispatchEvent?.(new root.ownerDocument.defaultView.CustomEvent(
      'pr-motion-state', { bubbles: true, detail: result }))
    promise.then(trace, () => trace('error'))
    duration = position = 0
    // A paused CSS transition can still have a different compositor clock
    // (notably SVG transforms in Firefox). Pin just the changed leaves to
    // their visible pose for one style flush. Leave other groups running.
    const pinned = []
    if (previous?.effects.some(a => a.playState === 'paused')) {
      const changing = new Set(items.flatMap(item => item.changed ? item.nodes : []))
      for (const old of previous.effects) {
        const node = old.effect.target
        if (!changing.has(node) || old.playState !== 'paused') continue
        // Don't manufacture a transition (or latch sound) from a resting
        // identity matrix on a leaf whose stagger hasn't started.
        if (old.currentTime <= old.effect.getTiming().delay) continue
        pinned.push([node, old, getComputedStyle(node).getPropertyValue(property), node.getAttribute('style')])
      }
    }
    for (const [node, old, pose] of pinned) {
      old.cancel()
      node.style.setProperty('transition-property', 'none', 'important')
      node.style.setProperty(property, pose, 'important')
    }
    // Establish the starting style, even when mounting and opening in the same task.
    root.getBoundingClientRect()
    for (const [node, , , style] of pinned)
      if (style === null) node.removeAttribute('style')
      else node.setAttribute('style', style)
    for (const { detail: { group, active } } of items) group.classList.toggle(activeClass, active)

    for (const [index, item] of items.entries()) {
      const { active } = item.detail
      const effects = item.effects = []
      const offset = previous?.effects.length ? 0 : gap * (active ? index : items.length - 1 - index)
      for (const node of item.nodes) {
        for (const a of node.getAnimations?.() ?? []) {
          if (a.transitionProperty !== property || a.effect.target !== node || a.effect.pseudoElement) continue
          if (!item.changed && !previous?.effects.includes(a)) continue
          if (offset) a.effect.updateTiming({ delay: a.effect.getTiming().delay + offset })
          const timing = a.effect.getComputedTiming()
          // A reversal during the stagger can emit a zero or sub-frame transitionend
          // for an unmoved leaf. It must never trigger an impact.
          if (timing.activeDuration < 16) {
            a.cancel()
            continue
          }
          // A new selection resumes unchanged parts retained from a paused preview.
          if (a.playState === 'paused') a.play()
          effects.push(a)
          run.effects.push(a)
          duration = Math.max(duration, timing.endTime)
        }
      }
    }
    for (const a of previous?.effects ?? []) if (!run.effects.includes(a)) a.cancel()

    if (skip) {
      settle('skipped', skip)
      return promise
    }
    // A fresh request can adopt a still-moving group. Only its new owner may signal a stop.
    Promise.all(items.map(async item => {
      const { detail, effects } = item
      await Promise.all(effects.map(a => a.finished))
      if (current !== run) return
      if (!root.isConnected || !root.contains(detail.group) || detail.group.classList.contains(activeClass) !== detail.active) {
        cancel()
        return
      }
      item.done = true
      if (item.scrubbed || !effects.length) {
        if (item.changed || item.scrubbed) onSkip?.({ ...detail, reason: item.scrubbed ? 'seek' : 'stationary' })
      } else onStop?.(detail)
    })).then(() => {
      if (current !== run) return
      position = duration
      current = undefined
      resolve(run.effects.length ? 'finished' : 'skipped')
    }, error => {
      if (current !== run) return
      if (error?.name === 'AbortError') return cancel()
      current = undefined
      for (const a of run.effects) a.cancel()
      reject(error)
    })
    return promise
  }

  function pause() {
    for (const a of current?.effects ?? []) if (a.playState === 'running') a.pause()
  }
  function seek(ms) {
    if (!current || !Number.isFinite(ms)) return
    pause()
    position = Math.min(duration, Math.max(0, ms))
    for (const item of current.items) {
      if (item.done) continue
      item.scrubbed = item.effects.every(a => position >= a.effect.getComputedTiming().endTime)
      for (const a of item.effects) {
        const end = a.effect.getComputedTiming().endTime
        // Keep paused leaves seekable until the visitor resumes the sweep.
        if (a.playState === 'paused') a.currentTime = Math.min(position, end - 0.01)
      }
    }
  }
  function play() {
    for (const a of current?.effects ?? []) if (a.playState === 'paused') a.play()
  }

  if (signal?.aborted) destroy()
  else {
    media?.addEventListener('change', preference)
    signal?.addEventListener('abort', destroy, { once: true })
  }
  return {
    update, pause, seek, play, finish, cancel, destroy,
    get duration() { return duration },
    get currentTime() {
      return current ? Math.min(duration, Math.max(0, ...current.effects.map(a => a.currentTime ?? 0))) : position
    },
  }
}
