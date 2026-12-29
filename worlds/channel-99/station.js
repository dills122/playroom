(() => {
  if (!window.Playroom?.worlds || !Playroom.connected) return
  const one = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const root = one('main')
  const channels = all('[data-pr-room]')
  const stories = all('article')
  const script = one('.script')
  const play = one('.play')
  const guide = one('#listings')
  const storageKey = 'playroom:channel-99:v1'
  const saved = one('.saved')
  let station, story
  let state = {}
  try {
    const data = JSON.parse(localStorage.getItem(storageKey))
    if (data && typeof data === 'object' && !Array.isArray(data)) state = data
  } catch {
    saved.textContent = 'Stars last for this visit only.'
  }

  const programs = channels.map(section => ({
    id: section.id,
    number: section.dataset.channel,
    title: section.getAttribute('aria-label'),
    episodes: [...section.querySelectorAll('article')].map(item => ({
      title: item.querySelector('h3').textContent,
      line: item.querySelector('p').textContent,
      endings: [...item.querySelectorAll('details')].map(choice => ({
        action: choice.querySelector('summary').textContent,
        line: choice.querySelector('p').textContent,
      })),
      stars: Number(state['stars' + stories.indexOf(item)]) & 3,
    })),
  }))
  const world = Playroom.worlds(root, { id: 'channel-99' })
  if (!location.hash && channels.some(section => section.id === state.channel)) {
    world.go(state.channel)
  }

  // The same three portrait controls sit on a vertical bus or three short rails.
  function remoteFrame(vertical) {
    const rails = []
    const keys = programs.map(({ id, number, title }, i) => {
      const x = vertical ? [119, 142, 119][i] : 59 + i * 110
      const y = vertical ? 61 + i * 119 : i === 1 ? 58 : 70
      rails.push(
        { key: 'pin' + i, type: 'joint', label: 'Rail pin', x: vertical ? 257 : x, y: vertical ? y : 125 },
        {
          key: 'rail' + i, type: 'connector', kind: 'straight', label: 'Channel rail',
          from: 'pin' + i, to: id, stroke: 10,
        },
      )
      return {
        key: id, type: 'control', bare: true, label: 'Channel ' + number + ', ' + title,
        destination: id, x, y, width: vertical ? 212 : 102,
        height: vertical ? 104 : 108, radius: vertical ? 52 : 36,
      }
    })
    return { width: vertical ? 266 : 338, height: vertical ? 360 : 130, layers: [...rails, ...keys] }
  }

  const remote = {
    format: 'playroom-connected', version: 1, title: 'Channel selector',
    parameter: 'Channel', value: 0, selected: world.current,
    wide: remoteFrame(true), tall: remoteFrame(false),
  }
  const wide = matchMedia('(min-width: 800px), (min-width: 680px) and (max-height: 660px)')
  const variant = () => wide.matches ? 'wide' : 'tall'
  root.classList.add('ready')
  const tuner = Playroom.connected(one('#tuner'), remote, {
    variant: variant(),
    activate(key, layer) {
      if (world.current === key) tune(key)
      else world.go(layer.destination)
    },
    decorate(button, layer) {
      button.dataset.channel = document.getElementById(layer.key).dataset.channel
    },
  })
  wide.addEventListener('change', () => {
    remote.selected = world.current
    tuner.update(remote, variant())
  })

  function action(label, onClick) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'pr-button'
    button.textContent = label
    button.addEventListener('click', onClick)
    return button
  }

  for (const show of programs) {
    for (const [i, episode] of show.episodes.entries()) {
      const item = action(show.number + ' • ' + episode.title, () => {
        guide.close()
        state[show.id] = i
        if (world.current === show.id) tune(show.id)
        else world.go(show.id)
        play.focus({ preventScroll: true })
      })
      item.dataset.show = show.id
      episode.entry = item
      one('.episodes').append(item)
    }
  }

  function update() {
    let count = 0
    for (const show of programs) {
      for (const episode of show.episodes) {
        const stars = episode.stars === 3 ? 2 : episode.stars ? 1 : 0
        if (stars) count++
        episode.entry.dataset.stars = ['☆', '★', '★★'][stars]
        episode.entry.setAttribute('aria-label',
          show.title + ' ' + episode.title + ', ' + stars + ' of 2 endings seen')
        if (episode === story) episode.entry.setAttribute('aria-current', 'true')
        else episode.entry.removeAttribute('aria-current')
      }
    }
    one('#count').textContent = count + '/' + stories.length
    const number = station.episodes.indexOf(story) + 1
    one('.led').textContent = 'EP.' + number + ' ' + story.title
    play.setAttribute('aria-label', 'Play episode ' + number + ', ' + story.title)
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
      saved.textContent = 'Your stars are saved in this browser.'
    } catch {
      saved.textContent = 'Stars last for this visit only.'
    }
  }

  function tune(id) {
    station = programs.find(program => program.id === id)
    state.channel = id
    story = station.episodes.find((_, i) => i === state[id]) || station.episodes[0]
    tuner.select(id)
    one('.osd').textContent = 'CH ' + station.number
    script.hidden = true
    play.hidden = false
    root.dataset.scene = 'title'
    update()
  }

  function frame(line, buttons) {
    script.hidden = false
    play.hidden = true
    const text = script.querySelector('p')
    text.textContent = line
    one('.actions').replaceChildren(...buttons)
    text.focus({ preventScroll: true })
  }

  function start() {
    root.dataset.scene = 'choose'
    frame(story.line, story.endings.map(({ action: label, line }, i) => {
      const visited = story.stars & (1 << i)
      return action(label + (visited ? ' ★' : ''), () => {
        story.stars |= 1 << i
        const index = programs.flatMap(show => show.episodes).indexOf(story)
        state['stars' + index] = story.stars
        root.dataset.scene = 'ending' + i
        update()
        frame(line, [
          action('Replay', start),
          action('Next ▶', () => {
            advance(1)
            play.focus({ preventScroll: true })
          }),
        ])
      })
    }))
  }

  function advance(step) {
    const shows = station.episodes
    state[station.id] = (shows.indexOf(story) + step + shows.length) % shows.length
    tune(station.id)
  }

  // A directory link for the current show also returns to its title card.
  one('[data-pr-directory]').addEventListener('click', event => {
    if (event.target.dataset.prGo === world.current) {
      guide.close()
      tune(world.current)
      play.focus({ preventScroll: true })
    }
  })
  play.addEventListener('click', start)
  one('#prev').addEventListener('click', () => advance(-1))
  one('#next').addEventListener('click', () => advance(1))
  root.addEventListener('pr:room', event => tune(event.detail.id))
  tune(world.current)
})()
