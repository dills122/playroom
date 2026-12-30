// One optional native player and one interruptible channel for short cues.
// The page owns all media URLs, stills, captions and visible labels.
export function sound(root, options = {}) {
  const { effects = {}, media, preference, onChange, onMotionChange, signal } = options
  const doc = root?.ownerDocument
  const win = doc?.defaultView
  if (!win || !root.querySelectorAll) throw new TypeError('Provide a mounted sound root')
  if (media && (!(media instanceof win.HTMLMediaElement) || !root.contains(media)))
    throw new TypeError('Provide an audio or video inside the sound root')

  const life = new win.AbortController()
  const events = { signal: life.signal }
  const motion = win.matchMedia('(prefers-reduced-motion: reduce)')
  let enabled, effect, volume = media?.volume || 1
  let mediaRun = 0, effectRun = 0

  function stop() {
    effectRun++
    effect?.pause()
  }
  function pauseMedia() {
    mediaRun++
    media?.pause()
  }
  function pause() {
    if (life.signal.aborted) return
    stop()
    pauseMedia()
  }
  function update(on) {
    if (enabled === on) return
    const initial = enabled === undefined
    enabled = on
    if (!on) stop()
    for (const button of root.querySelectorAll('[data-pr-sound]'))
      button.setAttribute('aria-pressed', String(on))
    if (!initial && preference) {
      try { win.localStorage.setItem(preference, on ? 'on' : 'off') } catch {}
    }
    onChange?.(on)
  }
  function setEnabled(on) {
    if (life.signal.aborted) return
    if (media) {
      if (on && !media.volume) media.volume = volume
      media.muted = !on
    }
    update(on)
  }
  function nativeVolume() {
    if (media.volume > 0) {
      volume = media.volume
      if (effect) effect.volume = volume
    }
    update(!media.muted && media.volume > 0)
  }
  async function cue(key) {
    if (life.signal.aborted || !enabled || doc.hidden || !Object.hasOwn(effects, key) || !effects[key])
      return false
    stop()
    const run = effectRun
    try {
      effect ??= new win.Audio()
      effect.volume = volume
      effect.src = effects[key]
      await effect.play()
      return run === effectRun
    } catch {
      // Missing sounds and blocked playback must leave the command usable.
      return false
    }
  }
  async function playMedia({ force = false } = {}) {
    if (life.signal.aborted || doc.hidden) return 'cancelled'
    if (!media) return 'unavailable'
    if (media.localName === 'video' && motion.matches && !force) return 'stills'
    const run = ++mediaRun
    try {
      await media.play()
      return run === mediaRun ? 'playing' : 'cancelled'
    } catch (error) {
      if (run !== mediaRun || error?.name === 'AbortError') return 'cancelled'
      return error?.name === 'NotAllowedError' ? 'blocked' : 'unavailable'
    }
  }
  function destroy() {
    if (life.signal.aborted) return
    pause()
    life.abort()
    signal?.removeEventListener('abort', destroy)
  }

  const api = {
    get enabled() { return enabled },
    get reducedMotion() { return motion.matches },
    cue, stop, pause, playMedia, setEnabled, destroy,
  }
  if (signal?.aborted) {
    enabled = false
    life.abort()
    return api
  }
  signal?.addEventListener('abort', destroy, { once: true })
  media?.addEventListener('volumechange', nativeVolume, events)
  root.addEventListener('click', event => {
    const button = event.target.closest?.('[data-pr-sound],[data-pr-cue]')
    if (!button || !root.contains(button) || button.matches(':disabled,[aria-disabled="true"]')) return
    if (button.hasAttribute('data-pr-sound')) setEnabled(!enabled)
    if (button.hasAttribute('data-pr-cue')) cue(button.dataset.prCue)
  }, events)
  root.addEventListener('close', ({ target }) => {
    // Native close is queued. A reopened dialog may already be playing again.
    if (target.localName !== 'dialog' || target.open) return
    if (media && target.contains(media)) pauseMedia()
    if (!root.querySelector('dialog[open]')) stop()
  }, { ...events, capture: true })
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) pause()
  }, events)
  win.addEventListener('pagehide', pause, events)
  motion.addEventListener('change', () => {
    if (motion.matches && media?.localName === 'video') pauseMedia()
    onMotionChange?.(motion.matches)
  }, events)

  let initial = options.enabled
  if (preference) {
    try {
      const stored = win.localStorage.getItem(preference)
      if (stored === 'on' || stored === 'off') initial = stored === 'on'
    } catch {}
  }
  if (initial !== undefined) setEnabled(initial)
  else if (media) nativeVolume()
  else update(true)
  return api
}
