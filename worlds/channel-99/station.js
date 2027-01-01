(() => {
  if (!window.Playroom?.worlds || !Playroom.connected || !Playroom.saveSlot || !Playroom.sequence || !Playroom.buttons) return
  const one = selector => document.querySelector(selector)
  const all = selector => [...document.querySelectorAll(selector)]
  const root = one('main')
  const channels = all('[data-pr-room]')
  const stories = all('article')
  const script = one('.script')
  const play = one('.play')
  const guide = one('#listings')
  let station, story
  // Preserve existing flat saves. Keep the last channel and a separate cursor for each show.
  const cursors = channels.map(section => section.id)
  const { data: state, save } = Playroom.saveSlot('playroom:channel-99:v1', {
    channel: '',
    ...Object.fromEntries(cursors.map(id => [id, 0])),
    ...Object.fromEntries(stories.map((_, i) => ['stars' + i, 0])),
  }, {
    latest: ['channel', ...cursors],
    onStatus(status) {
      one('.saved').textContent = status === 'saved' ? 'Your stars are saved in this browser.'
        : status === 'conflict' || status === 'partial' ? 'Another tab changed this episode. Some stars may only last for this visit.'
        : 'Stars last for this visit only.'
    },
  })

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
      key: 'stars' + stories.indexOf(item),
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
  root.classList.add('ready')
  const tuner = Playroom.connected(one('#tuner'), remote, {
    tallWhen: '(max-width: 799px) and (min-height: 661px), (max-width: 679px)',
    activate(key, layer) {
      world.go(layer.destination, { key })
    },
    decorate(button, layer) {
      button.dataset.channel = document.getElementById(layer.key).dataset.channel
    },
  })
  for (const show of programs) {
    const labels = show.episodes.map(episode => show.number + ' • ' + episode.title)
    const entries = Playroom.buttons(one('.episodes'), labels, i => {
      guide.close()
      state[show.id] = i
      world.go(show.id)
      play.focus({ preventScroll: true })
    })
    entries.forEach((item, i) => {
      item.dataset.show = show.id
      show.episodes[i].entry = item
    })
  }

  function update() {
    save()
    let count = 0
    for (const show of programs) {
      for (const episode of show.episodes) {
        const mask = state[episode.key] & 3
        const stars = mask === 3 ? 2 : mask ? 1 : 0
        if (stars) count++
        episode.entry.dataset.stars = ['☆', '★', '★★'][stars]
        episode.entry.setAttribute('aria-label',
          show.title + ' ' + episode.title + ', ' + stars + ' of 2 endings seen')
        if (episode === story) episode.entry.setAttribute('aria-current', 'true')
        else episode.entry.removeAttribute('aria-current')
      }
    }
    one('#count').textContent = count + '/' + stories.length
  }

  const episodes = Playroom.sequence({
    items: () => station.episodes,
    previous: one('#prev'),
    next: one('#next'),
    initial: false,
    end: 'wrap',
    change(episode, i) {
      story = episode
      state[station.id] = i
      one('.led').textContent = 'EP.' + (i + 1) + ' ' + episode.title
      play.setAttribute('aria-label', 'Play episode ' + (i + 1) + ', ' + episode.title)
      script.hidden = true
      play.hidden = false
      root.dataset.scene = 'title'
      update()
    },
  })
  function tune(id) {
    station = programs.find(program => program.id === id)
    state.channel = id
    tuner.select(id)
    one('.osd').textContent = 'CH ' + station.number
    episodes.select(station.episodes[state[id]] ? state[id] : 0)
  }

  function frame(line, labels, choose) {
    script.hidden = false
    play.hidden = true
    const text = script.querySelector('p')
    text.textContent = line
    const actions = one('.actions')
    actions.replaceChildren()
    Playroom.buttons(actions, labels, choose)
    text.focus({ preventScroll: true })
  }

  function start() {
    root.dataset.scene = 'choose'
    const labels = story.endings.map(({ action }, i) =>
      action + (state[story.key] & (1 << i) ? ' ★' : ''))
    frame(story.line, labels, i => {
      state[story.key] |= 1 << i
      root.dataset.scene = 'ending' + i
      update()
      frame(story.endings[i].line, ['Replay', 'Next ▶'], choice => {
        if (!choice) return start()
        episodes.next()
        play.focus({ preventScroll: true })
      })
    })
  }

  // A visit also fires when the viewer picks the channel already playing.
  root.addEventListener('pr:visit', ({ detail: { id, action } }) => {
    if (id !== world.current) return
    tune(id)
    if (action?.opener && guide.contains(action.opener)) {
      guide.close()
      play.focus({ preventScroll: true })
    }
  })
  play.addEventListener('click', start)
  tune(world.current)
})()
