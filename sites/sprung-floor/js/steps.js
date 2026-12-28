;(() => {
  const { $, el, slot } = Floor
  const ids = Object.keys(Floor.dances)
  const asked = new URLSearchParams(location.search).get('dance')
  const id = ids.includes(asked) ? asked : ids.find((d) => !slot.data.learned.includes(d)) || ids[0]
  const dance = Floor.dances[id]
  const key = (i) => `${id}:${i}`
  const walked = () => dance.steps.map((_, i) => i).filter((i) => slot.data.steps.includes(key(i)))

  document.title = `${dance.name} steps · The Sprung Floor`
  $('#dance-name').textContent = dance.name
  $('#figure').textContent = `${dance.figure}, ${dance.time}`
  $('#mood').textContent = dance.mood
  Floor.onPaint(() => $('#pick').replaceChildren(...ids.map((d) => el('a', { href: '?dance=' + d, 'aria-current': d === id ? 'page' : null },
    Floor.dances[d].name, slot.data.learned.includes(d) ? el('span', { cls: 'tick', html: '✓<span class="sr"> learned</span>' }) : null))))

  let role = slot.data.role === 'follow' ? 'follow' : 'lead'
  $(`[name=role][value=${role}]`).checked = true
  let walk = Floor.walk(id, role), timer

  const words = { slow: 'Slow', quick: 'Quick', 'half-beat': 'Small' }
  // The visible numbers are CSS counters, which Playroom's labels leave out, so name each button in full.
  $('#path').replaceChildren(...walk.steps.map((s) => {
    const word = words[s.count] || 'Beat'
    return el('button', { type: 'button', 'aria-label': `${s.n} ${word}` }, word)
  }))
  const path = Playroom.path($('#path'), { done: walked(), progress: $('#progress'), onSelect: (i) => { stop(); go(i) } })
  function draw() {
    const s = walk.steps[path.current]
    $('#floor').innerHTML = Floor.diagram(id, { role, at: path.current })
    $('#say').textContent = `${s.n}. ${s.text}`
    $('#prev').disabled = path.current === 0
    $('#next').textContent = path.current === walk.steps.length - 1 ? 'From the top' : 'Next step'
  }
  function go(i) {
    path.select(i)
    draw()
    if (path.complete(i)) Floor.edit((d) => { if (!d.steps.includes(key(i))) d.steps.push(key(i)) })
  }
  const step = (n) => go((path.current + n + walk.steps.length) % walk.steps.length)
  $('#next').onclick = () => { stop(); step(1) }
  $('#prev').onclick = () => { stop(); step(-1) }

  // Playing keeps time: each step lasts its own number of beats.
  const tempo = $('#tempo')
  tempo.value = Math.round(dance.bpm / 2)
  const label = () => { $('#bpm').textContent = tempo.value + ' beats a minute' }
  tempo.oninput = label
  label()
  function stop() {
    clearTimeout(timer)
    timer = undefined
    $('#play').textContent = 'Play in time'
    $('#say').setAttribute('aria-live', 'polite')
  }
  function tick() {
    timer = setTimeout(() => { step(1); tick() }, walk.steps[path.current].beats * 60000 / tempo.value)
  }
  $('#play').onclick = () => {
    if (timer) return stop()
    $('#play').textContent = 'Stop'
    $('#say').setAttribute('aria-live', 'off')
    go(0)
    tick()
  }

  $('#view').onchange = (event) => {
    role = event.target.value
    walk = Floor.walk(id, role)
    draw()
    Floor.edit((d) => { d.role = role })
  }

  const learn = (d) => { if (!d.learned.includes(id)) d.learned.push(id) }
  Floor.onPaint(() => {
    const known = slot.data.learned.includes(id), n = walked().length, all = n === dance.steps.length
    const next = ids.find((d) => d !== id && !slot.data.learned.includes(d))
    $('#tally').textContent = `${n} of ${dance.steps.length} steps walked`
    $('#finish').hidden = !all && !known
    $('#finish-text').textContent = known ? `The ${dance.name.toLowerCase()} is on your card as learned.` : 'That is the whole figure. Got it?'
    const on = $('#onward')
    on.textContent = (known ? '' : 'Learned it. ') + (next ? `On to the ${Floor.dances[next].name.toLowerCase()}` : 'See your card')
    on.href = next ? 'steps.html?dance=' + next : 'card.html#footwork'
    const floor = $('#take')
    floor.href = 'classes.html?dance=' + id
    floor.textContent = `Dance it at a ${dance.name.toLowerCase()} class`
  })
  // Ordinary links. The save starts in the same click and Playroom waits for it before leaving.
  $('#onward').addEventListener('click', () => { if (!slot.data.learned.includes(id)) Floor.edit(learn) })
  $('#take').addEventListener('click', () => { if (!slot.data.learned.includes(id)) Floor.edit(learn) })
  $('#restart').onclick = async () => {
    stop()
    const old = { steps: slot.data.steps.filter((s) => s.startsWith(id + ':')), learned: slot.data.learned.includes(id) }
    path.reset()
    draw()
    await Floor.edit((d) => {
      d.steps.splice(0, Infinity, ...d.steps.filter((s) => !s.startsWith(id + ':')))
      if (d.learned.includes(id)) d.learned.splice(d.learned.indexOf(id), 1)
    })
    $('#next').focus()
    if (!old.steps.length) return
    Floor.toast(`${dance.name} practice cleared.`, { dismiss: true, action: { label: 'Undo', run() {
      Floor.edit((d) => {
        for (const s of old.steps) if (!d.steps.includes(s)) d.steps.push(s)
        if (old.learned) learn(d)
      })
      for (const s of old.steps) path.complete(Number(s.split(':')[1]))
    } } })
  }
  draw()
})()
