'use strict'

// Radio Club is a Lab example. Only its own exports include this code.
// Actions follow their event names even after a sign is moved, renamed or reordered.
const radioRoles = ['news', 'air', 'quiz', 'am', 'fm', 'dx', 'studio', 'vote', 'mail']

function radioEvents(commands) {
  const events = {}
  for (const [key, cmd] of Object.entries(commands)) {
    if (cmd.action === 'event' && radioRoles.some((role) => cmd.text === 'radio:' + role)) {
      events[key] = cmd
      delete commands[key]
    }
  }
  return events
}

const radioHeader = `
<header class="rc-head">
  <div class="rc-score"><span aria-hidden="true">★</span> <strong>1 / 9</strong> <small>stations</small></div>
  <div><h1><span>Radio</span> Club</h1><span class="rc-hint">Drag the dial to find all 9 stations</span></div>
  <button type="button" data-rc="sound" aria-pressed="false">Sound off</button>
</header>`

const radioConsole = (textToggle) => `
<div class="rc-control">
  <div class="rc-readout">
    <button type="button" data-rc="prev" aria-label="Previous station">◀</button>
    <div class="rc-show" role="status" aria-atomic="true"><small></small><strong></strong></div>
    <button type="button" data-rc="next" aria-label="Next station">▶</button>
  </div>
  <button type="button" data-rc="swap" aria-pressed="false">Switch layout</button>
  ${textToggle}
</div>`

// Standalone by design. The very same function runs in both Compare panes,
// copied HTML and the offline ZIP. No remote services or microphone required.
function radioClub(stage, director, settings, events, standalone = false) {
  const host = stage.parentElement
  const find = (selector) => host.querySelector(selector)
  const all = (selector) => [...host.querySelectorAll(selector)]
  const life = new AbortController()
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: life.signal })
  const make = (type, cls, text) => {
    const el = document.createElement(type)
    el.className = cls
    if (text != null) el.textContent = text
    return el
  }
  const button = (label, action, cls = '') => {
    const el = make('button', 'pr-button ' + cls, label)
    el.type = 'button'
    el.onclick = action
    return el
  }
  const stations = [
    [
      '620',
      'Storm Watch',
      'Thunder',
      'A summer storm has knocked out the weather vane. Which way is the wind blowing?',
      'Fly a kite',
      'The kite tugs east. You send the forecast to the treehouse.',
      'Watch the flags',
      'They point east! The picnic crew takes cover in time.',
    ],
    [
      '880',
      'Frog Pond',
      'Croak',
      'A frog has hopped onto the microphone just before the evening news.',
      'Interview it',
      'Three croaks for sunny weather. The pond approves.',
      'Offer a lily pad',
      'Our guest settles in for a live report from the reeds.',
    ],
    [
      '1210',
      'Night Train',
      'Chuff',
      'The last train is leaving Star Junction. Pick a passenger for the window seat.',
      'A sleepy owl',
      'The owl spots a shortcut through the silver birches.',
      'A tiny dragon',
      'One sneeze lights up the entire tunnel!',
    ],
    [
      '91.3',
      'Bubble Bay',
      'Bubbles',
      'A message in a bottle is bobbing just out of reach.',
      'Send a crab',
      'Two quick snips and the crab opens a treasure map.',
      'Cast a net',
      'You reel in the bottle and a very surprised starfish.',
    ],
    [
      '98.7',
      'Rocket Run',
      'Launch',
      'Mission Control calling! A moon buggy needs a delivery before sundown.',
      'Send snacks',
      'The crew shares a bag of weightless popcorn.',
      'Send tools',
      'One quick repair and the buggy beats the sunset.',
    ],
    [
      '105.5',
      'Robot Shop',
      'Clank',
      'Our little delivery bot keeps turning left. Can you give it a new job?',
      'Spin records',
      'The turntable spins perfectly. Our first robot DJ!',
      'Stir the soup',
      'The soup wins a ribbon at the county fair.',
    ],
    [
      '4.8',
      'Moon Base',
      'Blip',
      'A dot on the radar is getting closer. How should we say hello?',
      'Flash the lights',
      'A fleet of tiny saucers flashes back in bright green.',
      'Wave a flag',
      'A silver shuttle flies past and dips its wings.',
    ],
    [
      '7.2',
      'Ghost Ship',
      'Wind',
      'A lantern is floating above the fog. Who is steering that ship?',
      'Ring the bell',
      'A ghost captain waves a see-through hat.',
      'Raise the sail',
      'The fog parts to reveal a crew of friendly pelicans.',
    ],
    [
      '15.4',
      'Deep Dive',
      'Sonar',
      'A bright shape just appeared on the submarine screen.',
      'Follow the ping',
      'A lost dolphin follows your signal back to its pod.',
      'Switch on lights',
      'A giant squid turns pink and signs off with a wink.',
    ],
  ]
  const bands = ['AM', 'FM', 'DX']
  const band = (i) => bands[Math.floor(i / 3)]
  const label = (i) => band(i) + ' ' + stations[i][0] + (i < 3 ? ' kHz' : ' MHz')
  const icons = ['ϟ', '♣', '▰', '◉', '★', '⚙', '☾', '⚓', '≈']
  const storageKey = 'playroom.radio-club.1'
  let saved = {}
  if (standalone)
    try {
      saved = JSON.parse(localStorage.getItem(storageKey)) || {}
    } catch {}
  const valid = (i) => Number.isInteger(i) && i >= 0 && i < 9
  const found = new Set(Array.isArray(saved.found) ? saved.found.filter(valid) : [])
  let current = valid(saved.current) ? saved.current : 4
  let vote = [1, 4, 8].includes(saved.vote) ? saved.vote : null
  let reply = [0, 1, 2].includes(saved.reply) ? saved.reply : null
  let high = [1, 2, 3].includes(saved.high) ? saved.high : 0
  const tape = Array.isArray(saved.tape) ? saved.tape.filter(valid).slice(0, 8) : []
  function save() {
    if (standalone)
      try {
        localStorage.setItem(
          storageKey,
          JSON.stringify({ current, found: [...found], vote, reply, high, tape })
        )
      } catch {}
  }

  const controls = {}
  for (const el of all('[data-rc]')) controls[el.dataset.rc] = el
  const signs = new Map()
  for (const el of stage.querySelectorAll(':scope > .pr-anchor')) {
    const role = events[el.dataset.key]?.text.slice(6)
    if (!role) continue
    el.dataset.stationRole = role
    signs.set(role, el)
  }
  const modal = make('dialog', 'rc-window')
  const title = make('h2', '')
  title.tabIndex = -1
  const body = make('div', 'rc-content')
  const close = button('Close', () => modal.close(), 'rc-close')
  modal.append(title, body, close)
  host.append(modal)
  const note = (text) => body.append(make('p', '', text))
  const answer = () => {
    const el = make('p', 'rc-result')
    el.setAttribute('role', 'status')
    body.append(el)
    return el
  }
  function panel(name) {
    stopTape()
    body.replaceChildren()
    title.textContent = name
    modal.setAttribute('aria-label', name)
    if (!modal.open) modal.showModal()
    modal.scrollTop = 0
    title.focus({ preventScroll: true })
  }
  on(modal, 'close', () => {
    if (playing) stopTape()
  })

  // One short sound effect at a time. The visual activities also work silently.
  let audio,
    voice,
    sound = false,
    playTimer,
    playing = false
  const soundText = () => {
    for (const el of all('[data-rc="sound"]')) {
      el.textContent = sound ? 'Sound on' : 'Sound off'
      el.setAttribute('aria-pressed', String(sound))
    }
  }
  function stopEffect() {
    if (voice) {
      voice.disconnect()
      voice = null
    }
  }
  function toggleSound() {
    if (!sound) {
      try {
        audio ??= new AudioContext()
        audio.resume().catch(() => {
          sound = false
          soundText()
        })
      } catch {
        for (const el of all('[data-rc="sound"]')) el.textContent = 'No audio'
        return
      }
    }
    sound = !sound
    soundText()
    if (sound) effect(current)
    else stopEffect()
  }
  function effect(i) {
    if (!sound || !audio) return
    stopEffect()
    voice = audio.createGain()
    voice.gain.value = 0.18
    voice.connect(audio.destination)
    const start = audio.currentTime
    function burst(delay, duration, from, to, type = 'sine', level = 0.38) {
      const at = start + delay
      const envelope = audio.createGain()
      envelope.gain.setValueAtTime(0.0001, at)
      envelope.gain.linearRampToValueAtTime(level, at + Math.min(0.045, duration / 4))
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration)
      envelope.connect(voice)
      let source, pitch
      if (type === 'noise') {
        source = audio.createBufferSource()
        const buffer = audio.createBuffer(
          1,
          Math.ceil(audio.sampleRate * duration),
          audio.sampleRate
        )
        const samples = buffer.getChannelData(0)
        for (let j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1
        source.buffer = buffer
        const filter = audio.createBiquadFilter()
        filter.type = 'lowpass'
        pitch = filter.frequency
        source.connect(filter).connect(envelope)
      } else {
        source = audio.createOscillator()
        source.type = type
        pitch = source.frequency
        source.connect(envelope)
      }
      pitch.setValueAtTime(from, at)
      pitch.exponentialRampToValueAtTime(to, at + duration)
      source.start(at)
      source.stop(at + duration)
    }
    switch (i) {
      case 0:
        burst(0, 1.35, 1400, 80, 'noise', 0.96)
        burst(0.15, 0.95, 95, 39)
        break
      case 1:
        for (const d of [0, 0.22]) burst(d, 0.21, 310, 95, 'sawtooth', 0.23)
        break
      case 2:
        for (const d of [0, 0.18, 0.36, 0.54]) burst(d, 0.18, 2100, 350, 'noise', 0.95)
        break
      case 3:
        for (let j = 0; j < 5; j++) burst(j * 0.105, 0.12, 240 + Math.random() * 380, 1260)
        break
      case 4:
        burst(0, 1.08, 5200, 180, 'noise', 0.8)
        burst(0, 0.88, 75, 760, 'triangle', 0.47)
        break
      case 5:
        burst(0, 0.1, 110, 38, 'square', 0.25)
        burst(0.032, 0.25, 3300, 950, 'noise', 0.88)
        break
      case 6:
        burst(0, 0.42, 1600, 100, 'triangle')
        break
      case 7:
        burst(0, 1.35, 350, 2100, 'noise', 0.95)
        burst(0.07, 0.8, 340, 170, 'sine', 0.2)
        break
      case 8:
        burst(0, 0.9, 770, 755)
        burst(0.26, 0.66, 770, 755, 'sine', 0.16)
        break
    }
  }
  on(controls.sound, 'click', toggleSound)
  function soundSwitch() {
    const b = button('Sound off', toggleSound, 'rc-audio')
    b.dataset.rc = 'sound'
    body.append(b)
    soundText()
  }

  // The tuner is part of the picture. Its placement follows the uncropped art,
  // including when the engine pans inside a portrait frame or changes boards.
  const glass = make('div', 'rc-glass')
  const display = make('b', '')
  const slider = make('input', 'rc-tuner')
  slider.type = 'range'
  slider.min = 0
  slider.max = 8
  slider.step = 1
  slider.setAttribute('aria-label', 'Tune the radio')
  glass.append(display, slider)
  const waves = make('div', 'rc-waves')
  waves.setAttribute('aria-hidden', 'true')
  if (!stage.querySelector('[data-radio-image]')) {
    glass.classList.add('rc-loose')
    find('.rc-control').prepend(glass)
  } else stage.append(waves, glass)
  function align(report) {
    if (glass.classList.contains('rc-loose')) return
    const a = report.art
    const visible = a?.visible
    const clear =
      a &&
      !report.reason &&
      Math.abs(a.x - visible.x) + a.width * 0.19 <= visible.width / 2 + 1 &&
      Math.abs(a.y - a.height * 0.12 - visible.y) + a.height * 0.127 <= visible.height / 2 + 1
    glass.hidden = waves.hidden = !clear
    if (!clear) return
    for (const el of [glass, waves]) {
      el.style.left = a.x + 'px'
      el.style.top = a.y - a.height * 0.12 + 'px'
    }
    glass.style.width = a.width * 0.388 + 'px'
    glass.style.height = a.height * 0.245 + 'px'
    waves.style.width = a.width * 0.795 + 'px'
    waves.style.height = a.height * 0.23 + 'px'
  }
  on(stage, 'pr:layout', (e) => align(e.detail))
  align(director.report)
  function tune(index, play = true) {
    current = (index + 9) % 9
    const chosen = band(current)
    const station = stations[current]
    found.add(current)
    save()
    host.dataset.band = chosen
    display.textContent = station[0] + ' ' + chosen
    slider.value = current
    slider.setAttribute('aria-valuetext', label(current) + ' • ' + station[1])
    find('.rc-show small').textContent = label(current)
    find('.rc-show strong').textContent = station[1]
    find('.rc-score strong').textContent = found.size + ' / 9'
    find('.rc-score small').textContent = found.size === 9 ? 'complete!' : 'stations'
    for (const b of bands)
      signs.get(b.toLowerCase())?.setAttribute('aria-pressed', String(chosen === b))
    if (play) {
      for (const b of bands) {
        const el = signs.get(b.toLowerCase())
        if (el && chosen !== b) el.removeAttribute('aria-current')
      }
      effect(current)
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        waves.getAnimations().forEach((a) => a.cancel())
        waves.animate(
          [
            { opacity: 1, scale: '.96' },
            { opacity: 0, scale: '1.28' },
          ],
          { duration: 580, iterations: 2 }
        )
      }
    }
  }
  on(slider, 'input', () => tune(+slider.value))
  on(controls.prev, 'click', () => tune(current - 1))
  on(controls.next, 'click', () => tune(current + 1))
  tune(current, false)

  // Show the original composition and a second arrangement without replacing
  // a control or losing its focus, game progress or tuned station.
  const initial = structuredClone([settings.wide, settings.phone])
  let flipped = false
  on(controls.swap, 'click', () => {
    flipped = !flipped
    controls.swap.setAttribute('aria-pressed', String(flipped))
    controls.swap.textContent = flipped ? 'Restore layout' : 'Switch layout'
    for (const [index, board] of [settings.wide, settings.phone].entries()) {
      if (!board) continue
      for (const key of Object.keys(board)) delete board[key]
      Object.assign(board, structuredClone(initial[index]))
      if (!flipped) continue
      const layout = index
        ? [
            { kind: 'row', x: 1, y: 1, width: 98, height: 18 },
            { kind: 'row', x: 1, y: 81, width: 98, height: 18 },
          ]
        : [
            { kind: 'column', x: 2, y: 5, width: 20, height: 90 },
            { kind: 'column', x: 78, y: 5, width: 20, height: 90 },
          ]
      const start = (board.panels ??= []).length
      board.panels.push(...layout)
      for (const [i, role] of ['studio', 'vote', 'mail', 'news', 'air', 'quiz'].entries()) {
        const el = signs.get(role)
        if (el) board.links[el.dataset.key] = { panel: start + (i < 3 ? 1 : 2) }
      }
    }
    director.refresh()
  })

  // Original station stamps double as illustrations for the nine radio plays.
  function stamp(i) {
    const art = [
      '<path fill="#b0dcff" d="M18 43C-3 37 11 12 27 18C39 -2 69 6 71 21C92 13 101 44 79 44Z"/><path fill="#ffdd54" d="M48 28 33 52H49L45 69 68 40H54L62 28Z"/>',
      '<path fill="#81e594" d="M15 36C8 8 33 1 42 20H58C64 1 93 10 86 36C108 72-7 72 15 36Z"/><g fill="#fff"><circle cx="31" cy="24" r="10"/><circle cx="69" cy="24" r="10"/></g><path d="M31 24v3M69 24v3M29 42Q50 59 71 42" fill="none"/>',
      '<path fill="#9fd8f7" d="M30 40V24H22V13H43V24H37V40Z"/><path fill="#ff8669" d="M13 33H51V13H82V55H13Z"/><path fill="#ffe384" d="M59 22H74V36H59Z"/><circle cx="28" cy="55" r="10"/><circle cx="65" cy="53" r="13"/>',
      '<circle cx="36" cy="42" r="24" fill="#89e7ff"/><circle cx="68" cy="23" r="17" fill="#eca7ff"/><circle cx="74" cy="55" r="9" fill="#ffce60"/><path stroke="white" d="M22 39Q23 32 32 29M60 21Q61 16 67 15"/>',
      '<g transform="rotate(38 50 37)"><path fill="#ff9029" d="M39 43Q37 56 50 70Q63 56 61 43Z"/><path fill="#ef5c82" d="M37 28Q16 34 22 59L39 48M63 28Q84 34 78 59L61 48"/><path fill="#fff5c2" d="M36 47Q29 18 50 4Q71 18 64 47Z"/><circle cx="50" cy="26" r="8" fill="#5bd1ff"/></g>',
      '<path d="M50 20V9M12 36H88" stroke-width="9"/><circle cx="50" cy="9" r="6" fill="#ff795e"/><rect x="16" y="20" width="68" height="44" rx="12" fill="#9de0ea"/><path d="M32 34V39M67 34V39M38 51H62"/>',
      '<path fill="#ffde68" d="M53 5A32 32 0 1 0 80 51Q31 55 53 5Z"/><path fill="#ffc2ea" d="M74 7 78 19 90 23 78 27 74 39 70 27 58 23 70 19Z"/>',
      '<path fill="#fff4bd" d="M47 5V45H16Q30 36 47 5ZM55 16V45H82Z"/><path fill="#f97c5a" d="M9 45Q18 70 73 61L92 45Z"/><path fill="none" stroke="#1c8dce" d="M10 62q10-6 20 0t20 0t20 0t20 0"/>',
      '<path fill="#ff7865" d="M39 32V10H59V19H49V32ZM72 42 92 28V58Z"/><rect x="9" y="26" width="70" height="36" rx="18" fill="#ffcd4c"/><g fill="#7cdfff"><circle cx="28" cy="43" r="8"/><circle cx="54" cy="43" r="8"/></g>',
    ]
    const mark = make('span', 'rc-mark')
    mark.setAttribute('aria-hidden', 'true')
    mark.innerHTML =
      '<svg viewBox="0 0 100 76" fill="#5b4a9d" stroke="#261749" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">' +
      art[i] +
      '</svg>'
    return mark
  }

  function logbook() {
    panel('Club news')
    note(
      found.size === 9
        ? 'All nine signals found! You’ve earned the Golden Antenna.'
        : 'Drag the red needle or use the arrows to find all nine stations. Pick any signal below to tune in.'
    )
    const grid = make('div', 'rc-grid rc-stamps')
    stations.forEach((s, i) => {
      const card = button(
        '',
        () => {
          modal.close()
          tune(i)
        },
        'rc-stamp'
      )
      card.append(
        found.has(i) ? stamp(i) : make('span', '', '?'),
        make('b', '', found.has(i) ? s[1] : label(i))
      )
      if (found.has(i)) card.dataset.found = ''
      card.setAttribute(
        'aria-label',
        label(i) + (found.has(i) ? ', ' + s[1] + ', found' : ', undiscovered')
      )
      grid.append(card)
    })
    body.append(grid)
    note(
      'Signals ' +
        found.size +
        '/9   •   Best quiz ' +
        high +
        '/3   •   Studio clips ' +
        tape.length +
        '/8'
    )
    if (found.size === 9) {
      body.append(make('strong', 'rc-award', '★ Golden Antenna Club ★'))
      body.append(
        button('Play the mystery signal', () => {
          if (!sound) toggleSound()
          effect(6)
          answerLine.textContent =
            'Dispatch from Pluto • Your signal just reached the edge of the solar system!'
        })
      )
    }
    const answerLine = answer()
  }
  function broadcast() {
    const index = current,
      s = stations[index]
    panel(s[1])
    body.append(stamp(index))
    body.append(make('strong', 'rc-tag', '● ON AIR  ·  ' + label(index)))
    note(s[3])
    const choices = make('div', 'rc-choices')
    body.append(choices)
    const result = answer()
    for (const offset of [4, 6]) {
      const b = button(s[offset], () => {
        for (const option of choices.children)
          option.setAttribute('aria-pressed', String(option === b))
        result.textContent = s[offset + 1]
        effect(index)
      })
      choices.append(b)
    }
    body.append(
      button(
        'Next story →',
        () => {
          tune(current + 1)
          broadcast()
        },
        'rc-next'
      )
    )
    soundSwitch()
  }
  function quiz() {
    const questions = [
      [
        'Which button is for faraway signals?',
        ['AM', 'FM', 'DX'],
        2,
        'DX is radio shorthand for distance.',
      ],
      [
        'What makes the sound in a radio?',
        ['The antenna', 'The speaker', 'The dial'],
        1,
        'The speaker vibrates to move the air.',
      ],
      [
        'Which station is tuned to 98.7 FM?',
        ['Rocket Run', 'Frog Pond', 'Deep Dive'],
        0,
        'Rocket Run broadcasts from the launch pad.',
      ],
    ]
    let score = 0
    function ask(n) {
      panel('Radio quiz')
      if (n === questions.length) {
        high = Math.max(high, score)
        save()
        body.append(
          make(
            'strong',
            'rc-award',
            score === 3 ? '★ Signal genius!' : 'You scored ' + score + ' / 3'
          )
        )
        note('This round ' + score + '/3   •   Your best ' + high + '/3')
        body.append(button('Play again', quiz))
        return
      }
      const [prompt, labels, right, why] = questions[n]
      body.append(make('b', 'rc-tag', 'QUESTION ' + (n + 1) + ' / 3'))
      note(prompt)
      const choices = make('div', 'rc-choices')
      body.append(choices)
      const result = answer()
      labels.forEach((label, i) => {
        const b = button(label, () => {
          const good = i === right
          if (good) score++
          for (const el of choices.children) el.disabled = true
          choices.children[right].dataset.correct = ''
          result.textContent = (good ? 'Correct! ' : 'The answer is ' + labels[right] + '. ') + why
          effect(good ? 3 : 1)
          const next = button(n === 2 ? 'See my score' : 'Next question', () => ask(n + 1))
          body.append(next)
          next.focus()
        })
        choices.append(b)
      })
    }
    ask(0)
  }
  function ballot() {
    panel('Pick tonight’s show')
    note('Choose the next broadcast on your radio. Your vote stays on this device.')
    const options = make('div', 'rc-choices')
    body.append(options)
    const result = answer()
    const play = button('Tune to my pick', () => {
      modal.close()
      tune(vote)
    })
    body.append(play)
    const shows = [1, 4, 8]
    function update() {
      for (const [i, el] of [...options.children].entries())
        el.setAttribute('aria-pressed', String(vote === shows[i]))
      play.disabled = vote === null
      result.textContent =
        vote === null
          ? 'Your ballot is open.'
          : 'Your pick • ' + stations[vote][1] + ' on ' + label(vote)
    }
    for (const i of shows)
      options.append(
        button(stations[i][1], () => {
          vote = i
          save()
          update()
        })
      )
    update()
  }
  function mail() {
    panel('Club mail')
    body.append(
      make(
        'p',
        'rc-letter',
        'Dear Radio Club, is there a station on the moon? Can I hear it from my treehouse?  — Pip'
      )
    )
    note('Pick a sticker for your postcard to Pip.')
    const stickers = make('div', 'rc-choices')
    body.append(stickers)
    const result = answer()
    const go = button('Tune to Moon Base', () => {
      modal.close()
      tune(6)
    })
    body.append(go)
    function show() {
      for (const [i, el] of [...stickers.children].entries())
        el.setAttribute('aria-pressed', String(reply === i))
      result.textContent =
        reply === null
          ? ''
          : [
              'Pip stuck your star on the antenna!',
              'Pip put the moon on the treehouse door!',
              'Pip is building a cardboard rocket!',
            ][reply] + ' Try 4.8 MHz on DX.'
      go.hidden = reply === null
    }
    ;['★ Star', '☾ Moon', '➶ Rocket'].forEach((label, i) =>
      stickers.append(
        button(label, () => {
          reply = i
          save()
          effect(6)
          show()
        })
      )
    )
    show()
  }
  function stopTape() {
    clearTimeout(playTimer)
    playing = false
    stopEffect()
  }
  function studio() {
    panel('Sound studio')
    note('Build a cartoon sound effect. Tap up to eight pads, then play your tape.')
    const pads = make('div', 'rc-grid rc-pads')
    const track = make('div', 'rc-track')
    const tools = make('div', 'rc-choices')
    body.append(pads, track, tools)
    const report = answer()
    const undo = button('Undo', () => {
      tape.pop()
      save()
      paint()
    })
    const clear = button('Clear', () => {
      tape.length = 0
      save()
      paint()
    })
    const play = button('Play', () => {
      if (playing) {
        stopTape()
        paint()
        return
      }
      if (!sound) toggleSound()
      let j = 0
      playing = true
      function step() {
        if (j === tape.length) {
          playing = false
          paint()
          report.textContent = 'That’s a wrap!'
          return
        }
        paint(j)
        effect(tape[j++])
        playTimer = setTimeout(step, 750)
      }
      step()
    })
    tools.append(play, undo, clear)
    soundSwitch()
    function paint(active = -1) {
      track.replaceChildren()
      for (let k = 0; k < 8; k++) {
        const clip = make('span', '', icons[tape[k]] || '·')
        if (k === active) clip.dataset.active = ''
        if (k < tape.length) clip.title = stations[tape[k]][2]
        track.append(clip)
      }
      for (const [k, b] of [...pads.children].entries()) {
        b.disabled = playing || tape.length === 8
        b.toggleAttribute('data-active', k === tape[active])
      }
      play.textContent = playing ? 'Stop' : 'Play tape'
      play.disabled = !tape.length
      undo.disabled = clear.disabled = playing || !tape.length
      report.textContent = playing
        ? 'Playing ' + stations[tape[active]][2]
        : tape.length + ' of 8 clips' + (tape.length === 8 ? ' • Tape full' : '')
    }
    stations.forEach((s, i) =>
      pads.append(
        button(icons[i] + ' ' + s[2], () => {
          tape.push(i)
          effect(i)
          save()
          paint()
        })
      )
    )
    paint()
  }
  const open = { news: logbook, air: broadcast, studio, quiz, vote: ballot, mail }
  const wiring = Playroom.actions(stage, events)
  on(stage, 'pr:action', (e) => {
    const command = events[e.detail.key]
    if (!command) return
    const name = command.text.slice(6)
    if (open[name]) open[name]()
    else {
      const group = bands.indexOf(name.toUpperCase())
      if (group >= 0) tune(3 * group + (Math.floor(current / 3) === group ? (current + 1) % 3 : 1))
    }
  })
  on(document, 'visibilitychange', () => {
    if (document.hidden) {
      if (playing) studio()
      stopEffect()
    }
  })
  return {
    destroy() {
      life.abort()
      wiring.destroy()
      stopTape()
      if (modal.open) modal.close()
      modal.remove()
      audio?.close().catch(() => {})
      glass.remove()
      waves.remove()
    },
  }
}

// Additional styling travels only with the Radio Club example.
const radioStyles = /* CSS */ `
.drawing-example .pr-anchor[data-key]{--pr-brown:#251b4e;--pr-on-primary:#251b4e;--pr-primary:#ffdf62}
.drawing-example .pr-anchor:nth-of-type(6n+2){--pr-primary:#b9ef9f}
.drawing-example .pr-anchor:nth-of-type(6n+3){--pr-primary:#ffb5cb}
.drawing-example .pr-anchor:nth-of-type(6n+4){--pr-primary:#a4f3ff}
.drawing-example .pr-anchor:nth-of-type(6n+5){--pr-primary:#d5beff}
.drawing-example .pr-anchor:nth-of-type(6n+6){--pr-primary:#ffac5c}
.drawing-example>.pr-anchor[aria-current=page]{box-shadow:0 0 0 4px #fff,0 0 18px 7px var(--pr-gold)}
.drawing-page dialog{font:800 1.25rem/1.4 var(--pr-body);background:var(--pr-paper);color:var(--pr-navy);border:4px solid var(--pr-navy)}
.drawing-page dialog button{margin-top:1rem}

.drawing-page:has(>.rc-head){
  --rc-sky:#24539b;--rc-outer:#191543;--rc-cyan:#86fbff;--rc-ink:#1f1749;
  margin:0;color:var(--pr-paper);container-type:inline-size;
  font:800 16px/1.25 var(--pr-body);text-align:center;
  background-color:var(--rc-outer);
  background-image:radial-gradient(circle at 9px 7px,#fff8c5 1px,transparent 1.65px),radial-gradient(circle at 17px 29px,#a4d3ff 1px,transparent 1.6px),radial-gradient(ellipse at center,var(--rc-sky),var(--rc-outer) 76%);
  background-size:89px 101px,143px 57px,100% 100%;
}
body.drawing-page:has(>.rc-head){min-height:100svh;display:flex;flex-direction:column;justify-content:safe center}
.drawing-page[data-band=AM]{--rc-sky:#a44a57;--rc-outer:#331744;--rc-cyan:#fff1a5}
.drawing-page[data-band=DX]{--rc-sky:#246c86;--rc-outer:#0f1d44;--rc-cyan:#adffb8}
.drawing-page .rc-head{background:none;border:0;padding:10px 12px 0;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;width:min(100%,980px);margin:0 auto;box-shadow:none;gap:8px}
.drawing-page .rc-head h1{margin:0;rotate:-3deg;font:700 clamp(1.8rem,6cqw,3.8rem)/1.07 var(--pr-display);letter-spacing:-.035em;paint-order:stroke fill;color:var(--rc-cyan);-webkit-text-stroke:.13em var(--rc-ink);text-shadow:0 .12em var(--rc-ink),0 .165em #936ac6}
.rc-head h1 span{color:var(--pr-gold)}
.rc-head .rc-hint{display:block;font:800 clamp(.8rem,1.7cqw,1rem)/1.1 var(--pr-body);margin-top:.72rem;color:#e0f3ff}
.drawing-page:has(>.rc-head) button[hidden]{display:none}
.drawing-page:has(>.rc-head) .drawing-example>.pr-anchor[data-key][aria-pressed=true]{color:var(--rc-ink)}
.rc-head button[aria-pressed=true],.rc-control>button[aria-pressed=true]{color:var(--rc-ink)}
.rc-score{justify-self:start;font:700 clamp(.94rem,2.7cqw,1.4rem)/1 var(--pr-display)}
.rc-score span{color:#ffd44b}
.rc-score small{display:block;color:var(--rc-cyan);font:800 .85rem/1.1 var(--pr-body)}
.rc-head button{justify-self:end}
.rc-head button,.rc-control>button,.drawing-page:has(>.rc-head) [data-text-only]{
  padding:6px 14px;border:2px solid #adccff;border-radius:25px;box-shadow:0 3px #0b1036;
  color:#fff9de;background:#252452;font:700 1.04rem/1.12 var(--pr-display);min-height:44px;cursor:pointer;
}
.rc-head button[aria-pressed=true],.rc-control>button[aria-pressed=true],.drawing-page:has(>.rc-head) [data-text-only][aria-pressed=true]{color:var(--rc-ink);background:#98f6ce;border-color:#fff;filter:none}
.drawing-page:has(>.rc-head) button:focus-visible,.rc-glass:focus-within{outline:3px solid #fff;outline-offset:3px;box-shadow:0 0 0 7px #2b184b}
.drawing-page .rc-window button:focus-visible{outline-color:#342378;box-shadow:none}
.drawing-page:has(>.rc-head) .drawing-example[data-playroom]{background:none;flex:none;width:100%;margin:0 auto}
body.drawing-page:has(>.rc-head) .drawing-example[data-playroom]{width:min(100%,max(615px,calc((100svh - 251px)*1.55)))}
.drawing-page:has(>.rc-head) .drawing-example[data-arranged]::before{
  content:"";position:absolute;pointer-events:none;inset:11% 11% 10%;border:3px dashed #ccfaff49;border-radius:50%;
  box-shadow:0 0 0 17px #9fb8ff08,0 0 0 33px #9fb8ff08,inset 0 0 45px #71cfff25;z-index:-1
}
.drawing-page:has(>.rc-head) .drawing-example[data-arranged]::after{
  content:"✦";color:var(--pr-gold);position:absolute;inset:17% auto auto 13%;font-size:clamp(1.25rem,4cqw,2.75rem);line-height:1;
  text-shadow:1.1em -.8em .01em var(--rc-cyan),.4em 1.1em .01em #ffe0f1;z-index:-1;pointer-events:none;rotate:15deg
}
.drawing-page:has(>.rc-head) .pr-anchor[data-station-role=air]::before{content:"";display:inline-block;width:.52em;aspect-ratio:1;background:#e42a45;border-radius:50%;box-shadow:0 0 0 2px #701340}
.drawing-page:has(>.rc-head) .drawing-example>.pr-anchor:is([aria-current=page],[aria-pressed=true]){box-shadow:inset 0 -3px #391c5125,0 4px var(--rc-ink)}
.drawing-page:has(>.rc-head) .drawing-example>.pr-anchor[aria-pressed=true]{background:#fff8c9;box-shadow:inset 0 4px #d59e7a,0 0 0 4px white,0 0 20px 8px #ffdb40}
.drawing-page:has(>.rc-head) .drawing-example>.pr-anchor:hover{filter:brightness(1.1)}
.rc-glass,.rc-waves{position:absolute;translate:-50% -50%;border-radius:18%/33%}
.rc-waves{pointer-events:none;opacity:0;border-inline:6px double var(--rc-cyan);border-radius:40%;filter:drop-shadow(0 0 5px white)}
.rc-glass{container-type:inline-size;overflow:hidden;background:linear-gradient(#102146,#26516b);color:#f7f6ad;box-shadow:inset 0 2px 5px #070f37}
.rc-glass b{display:block;position:absolute;left:0;right:0;top:7%;pointer-events:none;font:700 13.1cqw/1.12 var(--pr-display);letter-spacing:.025em;text-shadow:0 0 9px #9cfcb6a1}
.rc-glass::before{content:"";position:absolute;inset:57% 8% 14%;background:repeating-linear-gradient(to right,#9adade 0 1.2%,transparent 1.2% 6.17%)}
.drawing-page .rc-glass input.rc-tuner{position:absolute;inset:0;appearance:none;display:block;margin:auto;cursor:ew-resize;width:87%;height:100%;min-height:0;border:0;padding:0;background:transparent;box-shadow:none;outline:none;accent-color:#ff5f73;touch-action:pan-y}
.rc-tuner::-webkit-slider-thumb{appearance:none;background:#ff606e;border:1px solid #fffbad;border-radius:6px;width:5cqw;height:15cqw;transform:translateY(9cqw);box-shadow:0 1px 4px #181236}
.rc-tuner::-moz-range-thumb{background:#ff606e;border:1px solid #fffbad;border-radius:6px;width:5cqw;height:15cqw;transform:translateY(9cqw);box-shadow:0 1px 4px #181236}
.rc-loose{width:130px;height:54px;position:relative;translate:none}
.rc-control,.rc-readout{display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap}
.rc-control{padding:4px 8px 6px;display:grid;grid-template-columns:1fr auto 1fr}
.rc-control .rc-readout{grid-column:2;grid-row:1}
.rc-control [data-rc=swap]{grid-column:1;grid-row:1;justify-self:end}
.rc-control [data-text-only]{grid-column:3;grid-row:1;justify-self:start}
.rc-control .rc-loose{grid-column:1/-1;grid-row:2;justify-self:center}
.drawing-page:has(>.rc-head) .rc-control [data-text-only][aria-pressed=true]{color:var(--rc-ink);background:#98f6ce}
.drawing-page:has(>.rc-head)>footer{justify-content:center}
.rc-readout{gap:0;background:#17133d;border:3px solid #8aaaf5;border-radius:42px;box-shadow:0 4px #100d31,inset 0 3px 5px #0005;padding:5px}
.rc-readout button{border-radius:50%;background:linear-gradient(#fff1a1,#ffad38);color:#311947;font-size:1.1rem;width:44px;height:44px;cursor:pointer;box-shadow:inset 0 -4px #c46228}
.rc-readout button:active{box-shadow:inset 0 3px #d47932}
.rc-readout button:hover,.rc-head button:hover,.rc-control>button:hover{filter:brightness(1.18)}
.rc-show{width:clamp(164px,32cqw,252px);line-height:1.05}
.rc-show small{color:var(--rc-cyan);font:800 .82rem/1.1 var(--pr-body);letter-spacing:.045em;display:block}
.rc-show strong{font:700 clamp(1.2rem,3.8cqw,1.65rem)/1.1 var(--pr-display)}
.drawing-page:has(>.rc-head)>footer{padding:12px 5px 16px;gap:10px}
.drawing-page:has(>.rc-head) .pr-directory{gap:3px}
.drawing-page:has(>.rc-head) .pr-directory button{color:#eaeaff;border:0;background:#13153f85;text-decoration:underline;text-underline-offset:3px;padding-inline:.65em;font-size:1rem;min-width:44px}
.drawing-page:has(>.rc-head) .pr-directory button:is([aria-current=page],[aria-pressed=true]){color:var(--pr-gold)}
.drawing-page:has(>.rc-head) [data-status]:empty{display:none}
.drawing-page:has(>.rc-head) .rc-window{padding:1.05rem clamp(.7rem,4vw,1.45rem);width:min(490px,94vw);overflow:auto;overscroll-behavior:contain;max-height:92dvh;border:4px solid var(--rc-ink);border-radius:28px;box-shadow:0 0 0 4px #e2ac45,0 14px 50px #05083395;color:#241945;background:var(--pr-paper);text-align:center;line-height:1.28}
.rc-window h2{margin:0 0 .65rem;color:var(--pr-navy);outline:0;font:700 2rem/1 var(--pr-display)}
.rc-window .rc-content{font:800 1.07rem/1.36 var(--pr-body)}
.rc-window p{margin:10px auto}
.rc-window button{--pr-button-size:1.05rem;--pr-control-size:44px;--pr-control-pad:7px 13px;min-height:44px;margin-bottom:5px}
.rc-window button[aria-pressed=true],.rc-window [data-correct],.rc-window [data-active],.rc-window [data-found]{--pr-primary:#9befcc;opacity:1}
.rc-window .rc-close,.rc-window .rc-audio{margin:10px 4px 3px;--pr-primary:#a4deff}
.rc-window .rc-result:not(:empty),.rc-window .rc-letter{padding:.65rem .9rem;background:#fff0bb;border-radius:12px}
.rc-window .rc-letter{rotate:-1deg;border:2px dashed var(--pr-brown);text-align:left}
.rc-choices,.rc-track{display:flex;justify-content:center;gap:9px;flex-wrap:wrap;margin:14px auto 8px}
.rc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:9px auto}
.rc-grid .pr-button{font-size:clamp(.85rem,3vw,1rem);padding:.4rem .16rem;white-space:normal;overflow-wrap:anywhere;line-height:1.08}
.rc-grid .rc-stamp{display:grid;justify-items:center;gap:3px;border-radius:15px;min-height:66px;background:#e1dbf5}
.rc-grid .rc-stamp[data-found]{background:#b6f4cd}
.rc-stamp span{font-size:1.4rem}
.rc-mark{display:block;width:108px;margin:4px auto 14px;filter:drop-shadow(0 3px #44234235)}
.rc-mark svg{display:block;width:100%}
.rc-stamp .rc-mark{width:39px;margin:0}
.rc-stamp span:not(.rc-mark){line-height:30px}
@media(prefers-reduced-motion:no-preference){
 .rc-content>.rc-mark{animation:rc-pop .32s ease-out}
 @keyframes rc-pop{from{opacity:.3;transform:rotate(-14deg) scale(.6)}70%{transform:rotate(6deg) scale(1.08)}}
}
.rc-tag,.rc-award{background:#282064;color:#ffe178;border-radius:12px;padding:6px 13px;display:inline-block;font:700 1.1rem var(--pr-display)}
.rc-award{margin:.6rem auto}
.rc-track{background:#191946;padding:9px 5px;gap:4px;border-radius:14px;color:white}
.rc-track span{flex:1;border-radius:5px;font-size:1.35rem;line-height:1.5;background:#473482}
.rc-track span[data-active]{background:#97efca;color:var(--rc-ink)}
@container(max-width:680px){
 .rc-control{grid-template-columns:1fr 1fr;gap:9px}
 .rc-control .rc-readout{grid-column:1/-1;justify-self:center}
 .rc-control [data-rc=swap]{grid-row:2}
 .rc-control [data-text-only]{grid-column:2;grid-row:2}
 .rc-control .rc-loose{grid-row:3}
 .drawing-page:has(.rc-control [data-text-only][aria-pressed=false]) .pr-directory{display:none}
 .drawing-page:has(>.rc-head)>footer{padding:0}
 .drawing-page:has(.rc-control [data-text-only][aria-pressed=true])>footer{padding-block:10px}
}
@container(max-width:560px){
 .drawing-page .rc-head{padding:8px 5px;gap:4px}
 .rc-head button,.rc-control>button{padding:5px 8px;font-size:.9rem}
 .drawing-page .rc-head h1{font-size:8cqw}
 .rc-head .rc-hint{display:none}
 .rc-score small{font-size:.75rem}
 .drawing-page:has(>.rc-head) .pr-anchor[data-station-role=air]::before{display:none}
 .drawing-page:has(>.rc-head) .drawing-example[data-arranged]::after{display:none}
 .rc-control{gap:9px}
 .drawing-page:has(>.rc-head) .pr-directory button{font-size:.94rem;padding-inline:8px}
}
@media(max-height:515px) and (min-width:820px){
 body.drawing-page:has(>.rc-head){display:grid;grid-template-columns:610px minmax(0,1fr);align-items:center;grid-template-rows:auto auto auto;max-width:1100px;margin:auto}
 body.drawing-page:has(>.rc-head) .drawing-example[data-playroom]{grid-column:1;grid-row:1/4;width:610px;--pr-fit-ratio:1.6}
 body.drawing-page .rc-head{display:flex;justify-content:center;flex-wrap:wrap;gap:10px}
 body.drawing-page .rc-head div:has(h1){order:-1;width:100%}
 body.drawing-page .rc-head h1{font-size:2rem}
 body.drawing-page .rc-head .rc-hint{display:none}
 body.drawing-page .rc-control{gap:9px;display:flex;flex-direction:column}
 body.drawing-page:has(>.rc-head)>footer{padding:0}
 body.drawing-page .rc-show{width:clamp(86px,calc(100vw - 736px),140px)}
 body.drawing-page .rc-show strong{font-size:1.05rem}
 body.drawing-page:has(>.rc-head) .pr-directory{display:none}
 body.drawing-page:has(>.rc-head):has([data-text-only][aria-pressed=true]) .pr-directory{display:flex}
 body.drawing-page:has(>.rc-head):has([data-text-only][aria-pressed=true]){display:flex}
}
`
