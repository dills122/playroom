(() => {
  const $ = (selector) => document.querySelector(selector)
  const main = $('main')
  if (!window.Playroom?.worlds || !Playroom.connected || !Playroom.discoveries) return
  const stops = [
    { id: 'moon', art: 'moon', label: 'Moon Lab', tip: 'Turn the Moon from new to full.' },
    { id: 'poll', art: 'poll', label: 'Space Poll', tip: 'Vote for your favorite stop.' },
    { id: 'stars', art: 'star', label: 'Star Studio', tip: 'Draw your own constellation.' },
    { id: 'comet', art: 'comet', label: 'Comet Cove', tip: 'Make a comet glow.' },
    { id: 'book', art: 'book', label: 'My Stamps', tip: 'See which rooms you’ve visited.' },
    { id: 'rocket', art: 'rocket', label: 'Rocket Port', tip: 'Paint and launch a rocket.' },
  ]
  const rooms = stops.filter(({ id }) => $('#' + id).matches('[data-pr-room]'))
  const world = Playroom.worlds(main, { id: 'planetarium-plaza' })
  main.classList.add('live')

  // Start at ten o’clock. In portrait the two side stops drop below the lettering.
  function frame(tall) {
    const [width, height] = tall ? [410, 640] : [1180, 710]
    const [w, h, turn] = tall ? [271, 535, -4] : [895, 529, -6]
    const shifts = tall
      ? [[-16, -14], [43, 0], [-9, 117], [14, 15], [-43, 6], [9, 94]]
      : [[-34, 0], [43, 17], [0, 18], [28, -3], [-44, -19], [0, -18]]
    return {
      width, height,
      layers: [
        {
          type: 'track', kind: 'orbit', key: 'ring', label: 'Orbit',
          x: width / 2, y: height / 2, width: w, height: h, start: -120, turn, stroke: 19,
        },
        {
          type: 'track', kind: 'orbit', key: 'rail', label: 'Orbit lights',
          x: width / 2, y: height / 2, width: w, height: h, start: -120, turn,
          stroke: 5, dash: '2 17',
        },
        { type: 'joint', key: 'first', label: 'First light', track: 'rail' },
        ...stops.map(({ id, label, tip }, i) => ({
          key: id, label, description: tip, type: 'control', bare: true, caption: '',
          destination: id, track: 'ring', width: tall ? 151 : 227, height: tall ? 127 : 192,
          radius: 42, dx: shifts[i][0], dy: shifts[i][1],
        })),
      ],
    }
  }
  const project = {
    format: 'playroom-connected', version: 1, title: 'Planetarium Plaza',
    parameter: 'Orbit', value: 0, wide: frame(false), tall: frame(true),
  }
  const portrait = matchMedia('(max-aspect-ratio: 9/10)')
  const variant = () => portrait.matches ? 'tall' : 'wide'
  const board = Playroom.connected($('#orbit'), project, {
    variant: variant(),
    activate(key, layer) {
      world.go(layer.destination, { key, opener: $('#orbit [data-key="' + key + '"]') })
    },
    decorate(button, layer) {
      button.removeAttribute('aria-pressed')
      const parent = button.parentElement
      if (!parent.querySelector('.stop')) {
        const { id, label, art } = stops.find((stop) => stop.id === layer.destination)
        if ($('#' + id).matches('dialog')) button.setAttribute('aria-haspopup', 'dialog')
        else parent.dataset.prDiscovery = id
        const stop = document.createElement('span')
        stop.className = 'stop'
        stop.setAttribute('aria-hidden', 'true')
        const picture = document.createElement('img')
        picture.src = art + '.svg'
        picture.alt = ''
        const name = document.createElement('b')
        name.textContent = label
        stop.append(picture, name)
        parent.insertBefore(stop, button)
      }
    },
  })
  portrait.addEventListener('change', () => board.update(project, variant()))

  function choice(stop, kind) {
    const item = document.createElement(kind)
    const icon = document.createElement('img')
    icon.src = stop.art + '.svg'
    icon.alt = ''
    item.append(icon, stop.label)
    return item
  }
  const ballot = 'planetarium-plaza:pick'
  function showPick(id) {
    for (const button of $('#poll .choices').children) {
      button.setAttribute('aria-pressed', String(button.value === id))
    }
    const pick = rooms.find((room) => room.id === id)
    if (pick) $('#poll [role=status]').textContent = 'Your gold star goes to ' + pick.label + '!'
  }
  for (const room of rooms) {
    const slip = choice(room, 'button')
    slip.value = room.id
    slip.addEventListener('click', () => {
      showPick(room.id)
      try { localStorage.setItem(ballot, room.id) } catch {}
    })
    $('#poll .choices').append(slip)
    const stamp = choice(room, 'a')
    stamp.href = '#' + room.id
    stamp.dataset.prGo = room.id
    stamp.dataset.prDiscovery = room.id
    $('#book .choices').append(stamp)
  }
  let vote
  try { vote = localStorage.getItem(ballot) } catch {}
  showPick(vote)

  // Only the four activity rooms count, regardless of how the visitor gets there.
  const stamps = Playroom.discoveries(rooms.map(room => room.id), { root: main, initial: world.visited })
  function refreshRoom() {
    const here = world.current
    document.title = here === 'plaza'
      ? 'Planetarium Plaza'
      : $('#' + here).getAttribute('aria-label') + ' · Planetarium Plaza'
    stamps.mark(here)
    $('#book p').textContent = stamps.count === stamps.total
      ? 'Four out of four! You’ve been everywhere.'
      : stamps.count + ' of ' + stamps.total + ' stamps. Visit any stop to collect its stamp.'
    for (const stamp of $('#book .choices').children) {
      const filled = stamps.has(stamp.dataset.prDiscovery)
      stamp.setAttribute('aria-description', filled ? 'Stamp collected' : 'Not visited yet')
    }
    if (here === 'plaza') board.refresh()
  }
  main.addEventListener('pr:room', refreshRoom)
  refreshRoom()

  // The terminator projects to a half ellipse. Mirror it after the full Moon.
  const phases = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous',
    'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent', 'New moon']
  function moonPhase() {
    const n = $('#phase').valueAsNumber
    const angle = n * Math.PI / 4
    const radius = Math.round(Math.abs(148 * Math.cos(angle)))
    const shadow = $('#shadow')
    shadow.setAttribute('d',
      'M200 22A148 148 0 0 0 200 318A' + radius + ' 148 0 0 ' + (Math.cos(angle) > 0 ? 0 : 1) + ' 200 22')
    shadow.setAttribute('transform', n > 4 ? 'translate(400 0) scale(-1 1)' : '')
    $('#phase').setAttribute('aria-valuetext', phases[n])
    $('#moon svg').setAttribute('aria-label', phases[n])
    $('#moon output').value = phases[n]
  }
  $('#phase').addEventListener('input', moonPhase)
  moonPhase()

  const line = []
  const points = [
    [38, 79], [128, 42], [233, 61], [348, 45],
    [74, 178], [162, 132], [249, 161], [356, 144],
    [35, 263], [131, 243], [226, 259], [323, 240],
  ]
  function draw() {
    $('#sky polyline').setAttribute('points', line.map((i) => points[i].join(',')).join(' '))
    const buttons = $('#sky').querySelectorAll('button')
    buttons.forEach((button, i) => button.classList.toggle('lit', line.includes(i)))
    $('#count').value = line.length + (line.length === 1 ? ' star' : ' stars')
    $('#undo').disabled = $('#clear').disabled = !line.length
  }
  points.forEach(([x, y], i) => {
    const star = document.createElement('button')
    star.setAttribute('aria-label', 'Star ' + (i + 1))
    star.style.left = x / 4 + '%'
    star.style.top = y / 3 + '%'
    star.addEventListener('click', () => {
      if (line.at(-1) !== i) line.push(i)
      draw()
    })
    $('#sky').append(star)
  })
  $('#undo').addEventListener('click', () => { line.pop(); draw() })
  $('#clear').addEventListener('click', () => { line.length = 0; draw() })

  $('#paint').addEventListener('change', (event) => {
    $('#ship img').style.filter = 'hue-rotate(' + event.target.value + 'deg)'
  })
  $('#launch').addEventListener('click', (event) => {
    const away = $('#launchpad').classList.toggle('away')
    event.currentTarget.textContent = away ? 'Land!' : 'Launch!'
  })
  function glow() {
    $('#visitor').style.setProperty('--power', $('#glow').valueAsNumber / 100)
  }
  $('#glow').addEventListener('input', glow)
  glow()
  $('#fly').addEventListener('click', () => {
    $('#cove').classList.toggle('across')
  })
})()
