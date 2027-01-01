// All callbacks scheduled through this instance belong to one play session.
export function activity(root, {
  start, play, change, focus, replay = 'Play again', [Symbol.for('playroom.pick')]: pick,
} = {}) {
  let state,
    label = start?.textContent
  const jobs = new Set()
  function cancel() {
    for (const job of jobs) job.stop()
    jobs.clear()
  }
  function schedule(fn, ms) {
    if (state !== 'playing') return
    let id, time
    const job = {
      run() {
        time = performance.now()
        const fire = (t) => {
          jobs.delete(job)
          fn(t)
        }
        id = ms == null ? requestAnimationFrame(fire) : setTimeout(fire, ms)
      },
      stop() {
        if (ms == null) cancelAnimationFrame(id)
        else {
          clearTimeout(id)
          ms = Math.max(0, ms - performance.now() + time)
        }
      },
    }
    jobs.add(job)
    job.run()
  }
  function set(value, detail) {
    if (value === 'paused') {
      if (state !== 'playing') return
      for (const job of jobs) job.stop()
    } else if (value === 'playing' && state === 'paused') {
      for (const job of jobs) job.run()
    } else cancel()
    const from = state
    root.dataset.state = state = value
    for (const panel of root.querySelectorAll('[data-state-view]'))
      panel.hidden = !panel.dataset.stateView.split(' ').includes(value)
    if (start) {
      start.hidden = value === 'playing' || value === 'paused'
      start.textContent = value === 'ready' || value === 'instructions' ? label : replay
    }
    change?.(state, detail)
    if (value === 'playing') {
      if (from !== 'paused') play?.()
      if (state === 'playing')
        (typeof focus === 'function' ? focus() : focus)?.focus({ preventScroll: true })
    } else if (start && !start.hidden && value !== 'ready' && value !== 'instructions')
      start.focus({ preventScroll: true })
  }
  function begin() {
    set('playing')
  }
  // The button is the visitor. start() and resume() are code.
  function press() {
    const from = state
    begin()
    pick?.(from === 'playing' ? 'again' : 'new', 'playing')
  }
  start?.addEventListener('click', press)
  set('ready')
  return {
    get state() {
      return state
    },
    set,
    start: begin,
    reset: () => set('ready'),
    pause: () => set('paused'),
    resume() {
      if (state === 'paused') begin()
    },
    finish: (result) => set('complete', result),
    delay: schedule,
    frame: (fn) => schedule(fn),
    destroy() {
      cancel()
      state = null
      start?.removeEventListener('click', press)
    },
  }
}
