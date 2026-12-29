;(() => {
  // Keep existing bookmarks and links embedded in exported examples working.
  function workshopLink() {
    if (/^#(?:controls|components|layouts|patterns|tokens|setup|palettes|sampler|axes|demo|preview|swatches|roles|layoutTitle|componentName)$/.test(location.hash)) {
      location.replace('showcase/index.html' + location.search + location.hash)
      return true
    }
    return false
  }
  if (workshopLink()) return
  addEventListener('hashchange', workshopLink)
  const get = id => document.getElementById(id)
  const picker = get('which'), dial = get('dial'), board = get('drawing')
  const compact = matchMedia('(max-width: 540px)')
  let engine, selected
  const states = new Map()
  function sync() {
    const state = {value: Number(dial.value), selected}
    states.set(picker.value, state)
    const params = new URLSearchParams({value: dial.value, variant: compact.matches ? 'tall' : 'wide'})
    if (selected) params.set('selected', selected)
    get('amount').value = dial.value
    get('editSketch').href = 'docs/research/layout-lab/connected.html#' + picker.value + '?' + params
  }
  function draw() {
    const p = PlayroomStarters[picker.value]
    const state = states.get(picker.value) || {value: p.value}
    selected = state.selected
    dial.value = state.value
    get('parameter').textContent = p.parameter
    engine?.destroy()
    engine = Playroom.connected(board, {...p, ...state}, {
      mode: 'presentation',
      variant: compact.matches ? 'tall' : 'wide',
      activate(key, layer) {
        selected = selected === key ? undefined : key
        engine.select(selected)
        get('status').textContent = selected ? layer.label : p.title
        sync()
      }
    })
    sync()
  }
  dial.oninput = () => {
    engine.set(+dial.value)
    sync()
  }
  picker.onchange = draw
  get('reset').onclick = () => {
    states.delete(picker.value)
    draw()
    get('status').textContent = 'Sketch reset'
  }
  compact.addEventListener('change', draw)
  draw()
  new ResizeObserver(() => engine.refresh()).observe(board.parentElement)
})()
