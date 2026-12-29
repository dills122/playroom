// Lab 6 uses the same optional package scripts as a static site.
;(() => {
  const el = id => document.getElementById(id)
  const names = { luna: 'Luna', mars: 'Mars', titan: 'Titan' }
  const scene = el('scene')
  // Keep the timeline beside the scene on a monitor and immediately after
  // it in keyboard order on small screens.
  const narrow = matchMedia('(max-width: 58rem)')
  const timeline = el('transportPanel')
  const rail = timeline.parentElement
  function orderTools() {
    const focus = timeline.contains(document.activeElement) && document.activeElement
    if (narrow.matches) el('explanation').before(timeline)
    else rail.prepend(timeline)
    if (focus) focus.focus({ preventScroll: true })
  }
  narrow.addEventListener('change', orderTools)
  orderTools()
  const enter = el('enter')
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
  let selected = 'mars'

  // The same key is shared by the picture, text buttons and two ordinary links.
  function choose(key) {
    selected = key
    for (const link of [enter, el('visit')]) {
      link.textContent = 'Visit ' + names[key]
      const query = '?visit=' + key
      link.href = location.search === query ? query + '&again=1' : query
    }
    el('tripStatus').textContent = 'Try a trip to ' + names[key] + ' or press Escape while waiting.'
  }

  function line(title, text) {
    const li = document.createElement('li')
    const strong = document.createElement('strong')
    strong.textContent = title + ' · '
    li.append(strong, text)
    return li
  }

  const positions = { follow: 'At the hatch', deck: 'Lower deck', pending: 'Waiting for size', detached: 'Text link only' }
  function explain({ name, attempts }) {
    el('placement').textContent = positions[name]
    el('outlines').replaceChildren()
    el('attempts').replaceChildren()
    for (const a of attempts) {
      const blocker = names[a.blocker] || a.blocker
      const reason = {
        clear: 'Fits here.',
        center: 'Covers the center of ' + blocker + '.',
        target: 'Touches the ' + blocker + ' control.',
        outside: 'Too close to the drawing edge.',
        obstacle: 'Touches protected artwork.',
        overlap: 'Overlaps another link.'
      }
      el('attempts').append(line(positions[a.name], reason[a.reason]))
      if (a.reason === 'clear') continue
      const outline = document.createElement('i')
      Object.assign(outline.style, {
        left: a.x + 'px', top: a.y + 'px',
        width: a.width + 'px', height: a.height + 'px'
      })
      el('outlines').append(outline)
    }
    if (name === 'detached') {
      el('attempts').append(line('No safe position', 'Use the Visit link in the trip simulator.'))
    }
  }
  const placement = Playroom.safePlacement({
    alternatives: [{ name: 'deck', x: 0.5, y: 0.8 }],
    gap: 5,
    fallback: el('visit'),
    onChange: explain
  })
  const project = {
    format: 'playroom-connected', version: 1, title: 'Pocket Observatory',
    parameter: 'View', value: 0, selected,
    wide: {
      width: 900, height: 468,
      layers: Object.keys(names).map((key, i) => ({
        key, type: 'control', shape: 'circle', label: 'Select ' + names[key], bare: true,
        caption: '', x: 170 + 280 * i, y: 180, width: 216, height: 216
      }))
    }
  }
  const board = Playroom.connected(el('map'), project, {
    mode: 'presentation',
    directory: { root: el('rooms') },
    attachments: [{ element: enter, offsetY: .30, placement }],
    activate: choose
  })
  function resize() {
    const width = el('width').value
    el('size').textContent = width + ' px max'
    scene.style.setProperty('--drawing', width + 'px')
  }
  new ResizeObserver(() => { el('measured').textContent = scene.clientWidth + ' px' }).observe(scene)
  el('width').oninput = resize
  el('narrow').onclick = () => { el('width').value = 300; resize() }
  el('wide').onclick = () => { el('width').value = 720; resize() }
  el('inspect').onchange = () => {
    el('map').toggleAttribute('data-wire', el('inspect').checked)
    el('outlines').hidden = !el('inspect').checked
  }
  resize()
  el('inspect').onchange()
  const room = new URLSearchParams(location.search).get('visit') || el('rooms').dataset.room
  if (Object.hasOwn(names, room) && (room !== selected || location.search)) {
    choose(room)
    board.select(room)
  }

  // Each run owns its completion and its display clock. Cues are always silent.
  const notes = {
    reduced: 'reduced motion',
    instant: 'motion skipped',
    stationary: 'no travel',
    cancelled: 'interrupted',
    seek: 'skipped past the stop'
  }
  let resetting = false, opening = true, running = false, paused = false, serial = 0
  const cues = el('cues')
  function cue(group, detail) {
    if (resetting) return
    cues.prepend(line(names[group.dataset.room], detail))
    while (cues.children.length > 4) cues.lastChild.remove()
  }
  const motion = Playroom.coordinateMotion(scene, {
    groups: '.port', parts: '.leaf',
    onStop: ({ group, active }) => cue(group, active ? 'Opening latch' : 'Closing latch'),
    onSkip: ({ group, reason }) => cue(group, 'Silent · ' + notes[reason])
  })
  const time = el('time')
  const gap = el('gap')
  const still = () => el('still').checked || motionPreference.matches
  const length = () => 900 + 2 * Number(gap.value)
  function clock(ms, duration) {
    time.max = duration ? Math.round(duration) : length()
    time.value = Math.round(ms)
    const stamp = time.value + ' / ' + time.max + ' ms'
    el('clock').textContent = still() ? 'Instant' : stamp
    time.setAttribute('aria-valuetext', stamp)
  }
  function controls() {
    el('pause').disabled = !running
    el('pause').textContent = paused ? 'Resume' : 'Pause'
    el('reverse').disabled = !running && serial === 0
    el('start').textContent = serial ? 'Replay' : 'Open'
    el('state').textContent = paused ? 'Paused' : running ? (opening ? 'Opening' : 'Closing') :
      opening && serial ? 'Open' : 'Closed'
    time.disabled = gap.disabled = still()
    el('still').disabled = motionPreference.matches
    el('timing').textContent = motionPreference.matches ? 'Your system requests reduced motion.' :
      still() ? 'Hatches jump to their final pose. Latches stay silent.' :
      'Drag to pause. Changing the delay starts a fresh opening sweep.'
  }
  function tick(id) {
    if (id !== serial || !running || paused) return
    clock(motion.currentTime, motion.duration)
    requestAnimationFrame(() => tick(id))
  }
  function sweep(active, restart = false, at = null) {
    const id = ++serial
    if (restart) {
      resetting = true
      motion.update(!active, { instant: true })
      resetting = false
    }
    opening = active
    paused = at !== null
    running = true
    cues.replaceChildren()
    const done = motion.update(active, { stagger: Number(gap.value), instant: still() })
    if (paused) {
      motion.seek(at)
      clock(at, motion.duration)
    } else tick(id)
    controls()
    done.then(() => {
      if (id !== serial) return
      running = paused = false
      clock(motion.duration, motion.duration)
      controls()
    })
  }
  el('start').onclick = () => sweep(true, true)
  el('reverse').onclick = () => sweep(!opening)
  el('pause').onclick = () => {
    paused = !paused
    if (paused) motion.pause()
    else { motion.play(); tick(serial) }
    controls()
  }
  time.oninput = () => {
    const ms = Number(time.value)
    // Reconstruct the opening from a known endpoint so even completed leaves
    // can be inspected again when dragging the playhead backwards.
    const active = running ? opening : true
    sweep(active, true, Math.round(ms / Number(time.max) * length()))
  }
  gap.oninput = () => {
    el('interval').textContent = gap.value + ' ms'
    sweep(true, true)
  }
  function preference() {
    if (still()) motion.finish()
    controls()
    if (!running) clock(0, length())
  }
  motionPreference.addEventListener('change', preference)
  el('still').onchange = preference
  el('interval').textContent = gap.value + ' ms'
  preference()

  // Only the request is simulated. The dialog, Escape and focus restoration
  // all run through the same controller as a full document trip.
  const cover = document.createElement('div')
  cover.className = 'route'
  cover.setAttribute('aria-hidden', 'true')
  let arrived = false
  function transition({ signal }, direction) {
    const effect = cover.animate([{ opacity: .3 }, { opacity: 1 }], { duration: 260, direction })
    signal.addEventListener('abort', () => effect.cancel(), { once: true })
    return effect.finished
  }
  Playroom.travel(document.querySelector('main'), {
    cover, label: 'Traveling to the observatory…', enabled: () => !still(),
    leave: ctx => transition(ctx, 'normal'),
    async arrive(ctx) {
      await transition(ctx, 'reverse')
      if (!ctx.signal.aborted) arrived = true
    },
    navigate({ signal }) {
      const mode = el('delay').value
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          if (mode === 'error') reject(new Error('The simulated request failed.'))
          else resolve()
        }, { fast: 80, slow: 4000, error: 600 }[mode])
        signal.addEventListener('abort', () => { clearTimeout(timer); resolve() }, { once: true })
      })
    },
    onState(state) {
      const name = names[selected]
      if (state === 'leaving') { arrived = false; cover.textContent = 'Leaving for ' + name }
      if (state === 'waiting') cover.textContent = 'Waiting for ' + name
      if (state === 'arriving') { arrived = still(); cover.textContent = 'Arriving at ' + name }
      if (state === 'idle') el('tripStatus').textContent = arrived ?
        'Arrived at ' + name + '. The station is ready for another trip.' : 'Trip canceled. Try a different connection.'
    },
    onError() { el('tripStatus').textContent = 'Trip failed. Select a faster connection and retry.' }
  })

  // Export the example using the same local files and selected settings.
  const download = el('export')
  if (download && location.protocol !== 'file:') {
    download.hidden = false
    download.onclick = async () => {
      const status = el('message')
      status.hidden = false
      status.textContent = 'Preparing the lab…'
      download.disabled = true
      try {
        const assets = ['LICENSE', 'dist/Tailwind-LICENSE.txt',
          ...['playroom.css', 'connected.css', 'composition.css', 'connected.js', 'placement.js', 'motion.js', 'travel.js'].map(f => 'dist/' + f),
          ...['fredoka-700.woff2', 'nunito-400.woff2', 'nunito-700.woff2', 'pixelify-sans-700.woff2',
            'fredoka-OFL.txt', 'nunito-OFL.txt', 'pixelify-sans-OFL.txt'].map(f => 'fonts/' + f)]
        const files = {}
        const local = ['interactions.html', 'interactions.css', 'interactions.js']
        await Promise.all([...assets, ...local].map(async path => {
          const res = await fetch(local.includes(path) ? path : '../../../' + path)
          if (!res.ok) throw new Error(path)
          files[path] = new Uint8Array(await res.arrayBuffer())
        }))
        const doc = new DOMParser().parseFromString(new TextDecoder().decode(files['interactions.html']), 'text/html')
        const siteOnly = '[data-pr-site],.lab-nav,#export,#message,footer,noscript,link[rel=icon],' +
          'script[src="../../site.js"],link[href="../../site.css"],script[src="../../download.js"]'
        doc.querySelectorAll(siteOnly).forEach(node => node.remove())
        doc.getElementById('rooms').dataset.room = selected
        for (const id of ['width', 'gap']) doc.getElementById(id).setAttribute('value', el(id).value)
        for (const id of ['still', 'inspect']) doc.getElementById(id).toggleAttribute('checked', el(id).checked)
        for (const option of doc.querySelectorAll('option')) option.toggleAttribute('selected', option.value === el('delay').value)
        const html = doc.documentElement.outerHTML.replaceAll('../../../dist/', 'dist/')
        files['index.html'] = new TextEncoder().encode('<!doctype html>\n' + html)
        delete files['interactions.html']
        downloadZip(files, 'pocket-observatory.zip')
        status.textContent = 'Open index.html in the extracted folder to try your settings.'
      } catch {
        status.textContent = 'Could not download the lab. Check the connection and try again.'
      } finally {
        download.disabled = false
      }
    }
  }
})()
