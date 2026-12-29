'use strict'
;(() => {
  const $ = (id) => document.getElementById(id)
  const G = LayoutGeometry
  const board = $('board'),
    wrap = $('wrap'),
    links = $('links'),
    art = $('art'),
    planet = art.firstElementChild
  const presets = {
    orbit: [50, 50, 38, 44, 0, 360],
    arc: [50, 68, 38, 54, 180, 180],
    wings: [50, 50, 38, 33, 0, 360],
    trail: [50, 50, 38, 44, 0, 360],
    free: [50, 50, 38, 44, 0, 360],
  }
  const shapes = {
    orbit: [
      'Orbit',
      'M8 18a27 13 0 1 0 54 0a27 13 0 1 0 -54 0',
      'The last space closes the ring. Rotate it with the start angle.',
    ],
    arc: [
      'Arc',
      'M6 29Q35 -16 64 29',
      'An open curve puts a link at each end. Move the artwork separately on the Art tab.',
    ],
    wings: [
      'Wings',
      'M19 5Q1 18 19 31M51 5Q69 18 51 31',
      'Two side rails frame an illustration. Adjust the bow to make them hug the art.',
    ],
    trail: [
      'Trail',
      'M4 25C23 -22 45 58 66 10',
      'The signs follow the length of your curve. Move either end or bend.',
    ],
    free: [
      'Free',
      'M8 7L24 23L42 6L59 29',
      'Start with the current positions. Drag signs wherever you want or enter their coordinates.',
    ],
  }
  const experiments = {
    drawn: [
      'Drawn',
      'M2 25L17 8L28 28L56 8L68 15',
      'Use Studio to draw, import or edit a custom route.',
    ],
    spiral: [
      'Spiral',
      'M3 20C22 -16 69 1 64 21S14 37 24 17Q36 4 47 19',
      'Wind signs out from the center. Try a small picture.',
    ],
    fan: ['Fan', 'M5 27L35 5L65 27M35 5V31', 'Change the sweep to open or close the fan.'],
    constellation: [
      'Stars',
      'M4 8L24 28L35 5L55 25L67 12',
      'A staggered route with reproducible heights.',
    ],
    scatter: [
      'Scatter',
      'M8 8h5M45 22h5M32 6h5M23 26h5M62 10h5',
      'A fixed scatter pattern keeps the same order while you adjust it.',
    ],
    contour: [
      'Contour',
      'M7 18L38 4L62 20L26 32Z',
      'Drag four corners to trace a silhouette. Signs follow its perimeter.',
    ],
    clusters: [
      'Clusters',
      'M3 18a12 12 0 1 0 24 0a12 12 0 1 0 -24 0M43 18a12 12 0 1 0 24 0a12 12 0 1 0 -24 0',
      'Two small constellations share a center.',
    ],
    perspective: [
      'Perspective',
      'M4 31L21 4H49L66 31ZM13 17H57',
      'Rows spread as they approach the foreground.',
    ],
    ribbon: [
      'Ribbon',
      'M4 15Q20 -6 35 15T66 15',
      'A rolling path. Change the start angle to shift its wave.',
    ],
  }
  Object.assign(shapes, experiments)
  for (const k of Object.keys(experiments))
    presets[k] = k === 'fan' ? [50, 52, 38, 40, -85, 170] : [50, 50, 38, 38, 0, 360]
  const scenes = {
    radio: radioStarter,
    planet: [
      'orbit',
      'shelf',
      [50, 50, 39],
      ['Gallery', 'Colors', 'Workshop', 'Layouts', 'Controls', 'Studies'],
      null,
      'Smiling ringed planet',
    ],
    machine: [
      'wings',
      'garden',
      [50, 50, 51],
      ['Free play', 'Bell bot', 'Light', 'Windmill', 'Hints', 'Reset'],
      '../../../adventures/workshop/art.webp',
      'Professor Pickle beside a little robot',
    ],
    moon: [
      'arc',
      'cosmic',
      [50, 62, 28],
      ['Shelf', 'Bookmark', 'Words', 'Restart'],
      '../../../adventures/moonbeam/art.webp',
      'A mouse on a crescent moon',
    ],
    harbor: [
      'trail',
      'electric',
      [50, 32, 31],
      ['Dock', 'Boats', 'Lighthouse', 'Keeper', 'Map'],
      '../../../examples/art/tug.webp',
      'A tugboat in the harbor',
    ],
  }
  const layoutKeys = ['cx', 'cy', 'rx', 'ry', 'start', 'span']
  const how = (s, kind) => {
    delete s.reserve
    s.kind = kind
    if (kind === 'drawn')
      s.nodes ??= [
        [13, 30],
        [41, 72],
        [71, 33],
        [87, 54],
      ]
    layoutKeys.forEach((key, i) => (s[key] = presets[kind][i]))
    s.turn = 0
    s.bend = 13
    s.uniform = false
  }
  const newLink = (name, i) => ({
    name,
    url:
      [
        '../../../gallery/index.html',
        '../../../index.html#tokens',
        '../../../index.html#components',
        '../../../index.html#layouts',
        '../../../index.html#controls',
        '../kids-web-atlas/index.html',
      ][i] || '#',
  })
  const newPosition = (i) => ({
    pin: null,
    dx: 0,
    dy: 0,
    free: [12 + 15 * (i % 6), i < 6 ? 15 : 85],
    tilt: i % 2 ? 5 : -6,
  })
  function fresh(scene) {
    const [kind, palette, [ax, ay, artSize], names, , alt] = scenes[scene]
    const wide = {
      wrapEarly: false,
      ax,
      ay,
      artSize,
      boundary: scene === 'planet' ? 'oval' : 'box',
      protect: 100,
      curve: [
        [12, 79],
        [22, 34],
        [76, 98],
        [88, 65],
      ],
      links: names.map((_, i) => newPosition(i)),
      ratio: 165,
    }
    how(wide, kind)
    if (kind === 'wings') wide.bend = 6
    if (kind === 'arc') {
      wide.cy = 65
      wide.ry = 51
    }
    if (scene === 'radio') return radioProject(wide, names, alt)
    return {
      scene,
      version: 1,
      smart: true,
      minTarget: 44,
      palette,
      alt,
      image: '',
      links: names.map((name, i) =>
        scene === 'planet'
          ? newLink(name, i)
          : { name, url: '#' + name.toLowerCase().replaceAll(' ', '-') }
      ),
      gap: 8,
      budget: 32,
      threshold: 480,
      snap: true,
      wide,
      phone: null,
    }
  }
  function makePhone() {
    const phone = {
      wrapEarly: true,
      ax: 50,
      ay: 21,
      artSize: 36,
      boundary: state.wide.boundary,
      protect: 100,
      curve: [
        [21, 48],
        [89, 41],
        [10, 89],
        [78, 88],
      ],
      links: state.links.map((_, i) => newPosition(i)),
      ratio: 65,
    }
    how(phone, 'wings')
    return Object.assign(phone, { cx: 50, cy: 67, rx: 25, ry: 21, bend: 0 })
  }
  let state = fresh('planet'),
    tab = 'shape',
    index = 0,
    knot = 0,
    visit = false,
    narrow = false,
    viewWidth = 800,
    policy = 'local'
  let activeName = null,
    portrait = false,
    zoom = false,
    peek = false
  let prior = [],
    future = [],
    drag,
    last,
    source,
    frame = 0,
    asset
  // Text and order are shared. Each artboard owns its geometry and pins.
  const current = () => state.links[index]
  const usingPhone = () => !!state.phone && (visit ? narrow : portrait)
  const namedBoard = () => !visit && state.variants?.find((v) => v.name === activeName)
  const layout = () => namedBoard()?.layout || (usingPhone() ? state.phone : state.wide)
  const selectedPosition = () => layout().links[index]
  const target = (k) => (['snap', 'gap', 'budget', 'threshold'].includes(k) ? state : layout())
  const layouts = () =>
    [state.wide, state.phone, ...(state.variants || []).map((v) => v.layout)].filter(Boolean)
  const snapshot = () => ({ state, portrait, index, tab, knot, activeName })
  const message = (text = '', error = false) => {
    $('message').textContent = text
    $('message').toggleAttribute('data-error', error)
  }
  const press = (b, on) => b.setAttribute('aria-pressed', on)
  const remember = () => {
    peek = false
    prior.push(structuredClone(snapshot()))
    if (prior.length > 40) prior.shift()
    future = []
    message()
    historyButtons()
  }
  function historyButtons() {
    $('undo').disabled = !prior.length || visit
    $('redo').disabled = !future.length || visit
  }
  function travel(from, to) {
    if (!from.length) return
    to.push(snapshot())
    ;({ state, portrait, index, tab, knot, activeName } = from.pop())
    message()
    sync()
  }
  $('undo').onclick = () => travel(prior, future)
  $('redo').onclick = () => travel(future, prior)
  function allowed(v) {
    if (!v.trim() || v.startsWith('//') || /[\\\x00-\x1f]/.test(v)) return false
    try {
      return new URL(v, 'https://example.org/').protocol === 'https:'
    } catch {
      return false
    }
  }
  const fields = {
    geometry: [
      ['rx', 'Horizontal radius', 4, 53],
      ['ry', 'Vertical radius', 4, 86],
      ['start', 'Start angle', -180, 180, '°'],
      ['span', 'Sweep', 10, 360, '°'],
      ['turn', 'Rotate path', -180, 180, '°'],
      ['bend', 'Bow', -40, 72],
      ['cx', 'Center across', 10, 90],
      ['cy', 'Center down', 10, 90],
    ],
    handleFields: [
      ['hx', 'Handle across', -60, 160],
      ['hy', 'Handle down', -60, 160],
    ],
    individual: [
      ['x', 'Across', 0, 100],
      ['y', 'Down', 0, 100],
      ['tilt', 'Tilt', -60, 60, '°'],
    ],
    artFields: [
      ['artSize', 'Picture width', 8, 95],
      ['ax', 'Picture across', 5, 95],
      ['ay', 'Picture down', 5, 95],
      ['protect', 'Protected area', 0, 100],
    ],
    safety: [
      ['gap', 'Clearance', 0, 36, 'px'],
      ['budget', 'Max adjustment', 0, 80, 'px'],
      ['threshold', 'Switch below', 320, 760, 'px'],
      ['ratio', 'Width ÷ height', 48, 240],
    ],
    previewFields: [['viewWidth', 'Preview width', 320, 1100, 'px']],
  }
  function coord(p) {
    return [(p.x * 100) / last.w, (p.y * 100) / last.h]
  }
  function position(i, x, y) {
    const b = layout().links[i],
      base = coord(last.plot.points[i])
    if (b.socket) {
      const a = last.art
      b.socket = [
        G.clamp(50 + (x * last.w - 100 * a.x) / a.width, 0, 100),
        G.clamp(50 + (y * last.h - 100 * a.y) / a.height, 0, 100),
      ]
    } else if (b.pin) b.pin = [x, y]
    else {
      if (b.relative) {
        delete b.relative
        if (index === i) updateAttachment()
      }
      const panel = layout().panels?.[b.panel - 1]
      b.dx = G.clamp(((x - base[0]) * 100) / (panel?.width || 100), -400, 400)
      b.dy = G.clamp(((y - base[1]) * 100) / (panel?.height || 100), -400, 400)
    }
  }
  function get(k) {
    if (k === 'viewWidth') return viewWidth
    if (k === 'hx' || k === 'hy') return layout().curve[knot][k === 'hx' ? 0 : 1]
    if (k === 'tilt') return selectedPosition().tilt
    if (k === 'x' || k === 'y') return coord(last.plot.positions[index])[k === 'x' ? 0 : 1]
    return target(k)[k]
  }
  function write(k, v) {
    peek = false
    if (k === 'viewWidth') viewWidth = v
    else if (k === 'hx' || k === 'hy') layout().curve[knot][k === 'hx' ? 0 : 1] = v
    else if (k === 'tilt') selectedPosition().tilt = v
    else if (k === 'x' || k === 'y')
      position(index, k === 'x' ? v : get('x'), k === 'y' ? v : get('y'))
    else target(k)[k] = v
    render()
  }
  function refreshFields() {
    for (const [key] of Object.values(fields).flat()) {
      const v = Math.round(get(key))
      $(key).value = v
      if (document.activeElement !== $(key + 'Value')) $(key + 'Value').value = v
    }
  }
  function buildFields() {
    for (const [group, list] of Object.entries(fields)) {
      for (const [key, title, min, max, unit = '%'] of list) {
        const el = document.createElement('div')
        el.className = 'field'
        el.id = key + 'Row'
        el.innerHTML =
          '<div><label for="' +
          key +
          '">' +
          title +
          '</label><input aria-label="' +
          title +
          ' numeric value" type="number" min="' +
          min +
          '" max="' +
          max +
          '" id="' +
          key +
          'Value"><span>' +
          unit +
          '</span></div><input id="' +
          key +
          '" type="range" min="' +
          min +
          '" max="' +
          max +
          '">'
        $(group).append(el)
        const range = $(key),
          num = $(key + 'Value')
        let changing = false
        range.oninput = () => {
          if (!changing && !visit) remember()
          changing = true
          write(key, +range.value)
        }
        range.onchange = () => (changing = false)
        num.onchange = () => {
          if (!visit) remember()
          const v = G.clamp(Math.round(+num.value), min, max)
          num.value = v
          write(key, v)
        }
      }
    }
    for (const [kind, [name, path]] of Object.entries(shapes)) {
      const b = document.createElement('button')
      b.dataset.kind = kind
      b.innerHTML =
        '<svg viewBox="0 0 70 36" aria-hidden="true"><path d="' +
        path +
        '" stroke="currentColor" stroke-width="3" stroke-linecap="round" fill="none"/></svg>' +
        name
      b.onclick = () => {
        if (kind === layout().kind) return
        remember()
        if (kind === 'free')
          layout().links.forEach((b, i) => {
            b.free = coord(last.plot.positions[i])
            b.dx = b.dy = 0
          })
        how(layout(), kind)
        sync()
      }
      $(experiments[kind] ? 'experimental' : 'shapes').append(b)
    }
  }
  function picture() {
    const url = state.image || scenes[state.scene][4]
    if (url !== source) {
      source = url
      if (url) {
        const img = new Image()
        img.onload = queue
        img.onerror = () =>
          message(
            'Could not load that picture. Restore the scene art or choose another file.',
            true
          )
        img.src = url
        asset = img
        art.replaceChildren(img)
      } else {
        asset = null
        art.replaceChildren(planet)
      }
    }
    if (asset) asset.alt = state.alt
    else planet.setAttribute('aria-label', state.alt || 'Planet')
  }
  function button(parent, text, cls) {
    const b = document.createElement('button')
    b.className = cls
    b.textContent = text
    parent.append(b)
    return b
  }
  function buttons() {
    const selected = $('choose'),
      chooser = $('chooser')
    if (links.children.length !== state.links.length) {
      links.replaceChildren()
      selected.replaceChildren()
      chooser.replaceChildren()
      state.links.forEach((b, i) => {
        const el = button(links, b.name, 'pr-button sign')
        bindMove(el, i, false)
        selected.add(new Option(b.name, i))
        button(chooser, b.name, '').onclick = () => {
          index = i
          tab = 'link'
          sync()
        }
      })
    }
    state.links.forEach((b, i) => {
      const name = b.name || 'Untitled'
      const el = links.children[i]
      el.classList.toggle('pr-orb', !!state.orbSize)
      symbols.paint(el, b, name)
      el.style.rotate = layout().links[i].tilt + 'deg'
      el.toggleAttribute('data-pinned', !!layout().links[i].pin && !visit)
      if (i === index && !visit) el.setAttribute('aria-current', 'true')
      else el.removeAttribute('aria-current')
      const label = i + 1 + ' · ' + name
      selected.options[i].textContent = label
      chooser.children[i].textContent = label
      press(chooser.children[i], i === index)
    })
    selected.selectedIndex = index
  }
  function sync() {
    assignIds()
    inheritBoards()
    showLayers()
    peek = false
    const s = layout(),
      trail = ['trail', 'contour'].includes(s.kind),
      free = s.kind === 'free',
      arc = ['orbit', 'arc', 'spiral', 'fan', 'ribbon'].includes(s.kind)
    $('variants').hidden = visit
    $('phone').hidden = !state.phone
    $('blend').hidden = !state.phone
    $('fluid').checked = !!state.fluid
    $('blendRange').hidden = !state.fluid
    $('fluidFrom').value = state.fluid?.from ?? 400
    $('fluidTo').value = state.fluid?.to ?? 900
    const canDistribute = [s, ...(s.groups || [])].some(({ kind }) =>
      ['drawn', 'trail', 'contour', 'arc', 'orbit', 'spiral', 'ribbon', 'fan'].includes(kind)
    )
    $('labelSpacing').disabled = !canDistribute
    $('labelSpacing').checked = canDistribute && s.spacing === 'labels'
    $('spacingTip').textContent = canDistribute
      ? 'Leave room for longer names along the path.'
      : 'Choose a continuous path such as Orbit, Arc or Trail to space by label size.'
    updateAttachment()
    $('variant').textContent = state.phone ? 'Remove phone layout' : 'Design phone layout'
    press($('wide'), !portrait && !namedBoard())
    press($('phone'), portrait && !namedBoard())
    PlayroomTheme.apply(board, state.palette, state.colors)
    board.toggleAttribute('data-custom-colors', !!state.colors)
    $('removeColors').hidden = !state.colors
    $('colorsNote').hidden = !!state.colors
    board.style.setProperty('--pr-orb-size', (state.orbSize || 48) + 'px')
    art.hidden = !!state.orbSize && !state.image
    for (const b of $('tabs').children) {
      press(b, b.dataset.tab === tab)
      $(b.dataset.tab).hidden = visit || b.dataset.tab !== tab
    }
    $('tabs').hidden = visit
    $('visitor').hidden = !visit
    $('scene').options[0].textContent = state.orbSize ? 'Orbit buttons' : 'Planet club'
    $('scene').value = state.scene
    for (const key of ['scene', 'reset', 'load', 'grid', 'guides']) $(key).disabled = visit
    $('chooser').hidden = visit
    $('peek').hidden = visit
    $('tidy').hidden = visit
    for (const key of ['uniform', 'snap', 'wrapEarly']) $(key).checked = target(key)[key]
    $('boundary').value = s.boundary
    $('palette').value = state.palette
    $('alt').value = state.alt
    $('name').value = current().name
    $('url').value = current().url
    urlNote()
    $('pin').checked = !!selectedPosition().pin
    for (const key of ['pin', 'x', 'xValue', 'y', 'yValue', 'tilt', 'tiltValue', 'restore'])
      $(key).disabled = !!selectedPosition().locked
    $('handle').selectedIndex = knot
    $('restore').textContent = free ? 'Clear offset' : 'Rejoin path'
    $('earlier').disabled = !index
    $('later').disabled = index === s.links.length - 1
    $('remove').disabled = s.links.length === 1
    $('add').disabled = s.links.length >= 12
    $('handles').hidden = !trail
    $('equal').hidden = !['orbit', 'arc'].includes(s.kind)
    $('geometry').hidden = trail || free
    $('bendRow').hidden = s.kind !== 'wings'
    $('spanRow').hidden = $('startRow').hidden = !arc
    $('explain').textContent = shapes[s.kind][2]
    for (const b of document.querySelectorAll('[data-kind]')) press(b, b.dataset.kind === s.kind)
    press($('edit'), !visit)
    press($('preview'), visit)
    $('tip').textContent = visit
      ? 'Preview uses the same draft at a different size. Edits stay on the canvas.'
      : trail
        ? 'Drag a numbered bend or use its numeric coordinates. Select a sign to edit its label.'
        : 'Drag a sign or select it and use the arrow keys. Hold Shift for a larger step.'
    historyButtons()
    picture()
    buttons()
    symbols.update()
    studioSync()
    illustration.update()
    render()
  }
  function queue() {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        render()
      })
  }
  function put(el, p) {
    el.style.left = p.x + 'px'
    el.style.top = p.y + 'px'
  }
  function dimensions(el, w, h) {
    el.style.width = w + 'px'
    el.style.height = h + 'px'
  }
  function room() {
    const outer = $('easel')
    return outer.clientWidth - parseFloat(getComputedStyle(outer).paddingLeft) * 2
  }
  const frameFor = (s, w, h, sizes) =>
    G.artwork(
      s,
      w,
      h,
      asset?.naturalWidth ? asset.naturalWidth / asset.naturalHeight : 360 / 295,
      sizes,
      state.gap
    )
  function render() {
    if (visit) narrow = G.fitMode(viewWidth, state.threshold, narrow)
    inheritBoards()
    const v = namedBoard()
    const s = layout(),
      w = visit ? viewWidth : boardWidth(v, portrait),
      h = (w * 100) / s.ratio
    const pinned = document.querySelector('.bench').classList.contains('pinned')
    const scale = zoom ? 1 : Math.min(1, room() / w, pinned ? innerHeight * .32 / h : 1)
    if (scale <= 0) return
    dimensions(board, w, h)
    board.classList.toggle('early', s.wrapEarly)
    board.classList.remove('flow')
    board.classList.toggle('visit', visit)
    board.classList.toggle('gridOn', $('grid').checked && !visit)
    board.style.transform = 'scale(' + scale + ')'
    const els = [...links.children]
    const measure = () =>
      els.map((el) => {
        const r = el.getBoundingClientRect()
        return { width: r.width / scale, height: r.height / scale }
      })
    if (s.crop) els.forEach((el, i) => (el.style.rotate = s.links[i].tilt + 'deg'))
    const frame = frameFor(s, w, h, s.crop ? measure() : undefined)
    let plot = G.plot(s, w, h, $('curve'), undefined, state.gap, undefined, frame)
    const { x: cx, y: cy, width: aw, height: ah } = frame.visible
    put(art, frame)
    dimensions(art, frame.width, frame.height)
    art.classList.toggle('framed', !!s.crop)
    art.style.clipPath = s.crop ? frame.clip : ''
    let boxes = s.protect
      ? [G.box('art', cx, cy, (aw * s.protect) / 100, (ah * s.protect) / 100, 0, true)]
      : []
    if (s.protect) boxes[0].oval = s.boundary === 'oval'
    els.forEach((el, i) => {
      el.style.rotate = s.links[i].tilt + (plot.angles[i] || 0) + 'deg'
      el.toggleAttribute('data-chosen', !visit && chosen.has(state.links[i]))
    })
    if (s.spacing === 'labels' || s.reserve || s.links.some((l) => l.relative)) {
      const sizes = measure()
      plot = G.plot(
        s,
        w,
        h,
        $('curve'),
        sizes,
        state.gap,
        state.links.map((b) => b.id),
        frame
      )
      els.forEach((el, i) => (el.style.rotate = s.links[i].tilt + (plot.angles[i] || 0) + 'deg'))
    }
    const measures = els.map((el, i) => {
      const r = el.getBoundingClientRect(),
        p = plot.positions[i]
      return {
        id: i,
        x: p.x,
        y: p.y,
        w: r.width / scale / 2,
        h: r.height / scale / 2,
        socket: !!s.links[i].socket,
        locked: !!s.links[i].pin || !!plot.attached?.has(i),
      }
    })
    const zones = G.obstacles(decorate(s), w, h)
    if (boxes.length) boxes[0].zone = true
    boxes.push(...zones, ...measures)
    const raw = G.inspect(boxes, w, h, state.gap)
    const repair = G.settle(boxes, w, h, state.gap, state.budget)
    const fixed = repair.boxes.slice(-els.length)
    const marked = new Set(raw.flat())
    const ready = !!raw.length && !repair.conflicts.length && !plot.diagnostics?.length
    last = { w, h, scale, plot, fixed, raw, repair, art: frame }
    illustration.guides(last)
    if (!ready || visit) peek = false
    $('peek').disabled = !ready
    $('peek').textContent = peek ? 'See draft' : 'See fix'
    press($('peek'), peek)
    let fallback = false,
      positions = peek ? fixed : measures
    if (visit) {
      $('viewName').textContent = usingPhone()
        ? 'Phone layout'
        : narrow
          ? 'No phone layout yet'
          : 'Wide layout'
      if (policy === 'edges')
        positions = measures.map((b) =>
          b.locked
            ? b
            : {
                ...b,
                x: G.clamp(b.x, b.w + state.gap + 0.25, w - b.w - state.gap - 0.25),
                y: G.clamp(b.y, b.h + state.gap + 0.25, h - b.h - state.gap - 0.25),
              }
        )
      if (policy === 'local') positions = fixed
      fallback =
        !!plot.diagnostics.length ||
        (narrow && !state.phone) ||
        !!G.inspect([...boxes.filter((b) => b.zone), ...positions], w, h, state.gap).length ||
        !!(asset && !asset.naturalWidth)
    }
    board.classList.toggle('flow', fallback)
    if (fallback && s.crop) {
      const width = (w * s.artSize) / 100
      dimensions(art, width, (width * frame.height) / frame.width)
    }
    const showGuides = $('guides').checked && !visit
    $('guidelines').style.display = showGuides ? '' : 'none'
    $('relations').setAttribute(
      'd',
      s.links
        .map((b, i) => {
          if (!b.relative || b.pin) return ''
          const target = positions[state.links.findIndex((j) => j.id === b.relative.to)]
          const origin = positions[i]
          return target ? 'M' + origin.x + ' ' + origin.y + ' L' + target.x + ' ' + target.y : ''
        })
        .join(' ')
    )
    $('zone').hidden = !showGuides || !s.protect
    put($('zone'), { x: cx, y: cy })
    dimensions($('zone'), (aw * s.protect) / 100, (ah * s.protect) / 100)
    $('zone').classList.toggle('oval', s.boundary === 'oval')
    $('zone').classList.toggle('problem', marked.has('art') && !peek)
    const pts = s.kind === 'drawn' ? [] : plot.handles
    $('nodes').hidden = !showGuides || !pts.length || tab !== 'shape'
    $('tangent').setAttribute(
      'd',
      pts.length && tab === 'shape'
        ? 'M' +
            pts[0].x +
            ' ' +
            pts[0].y +
            ' L' +
            pts[1].x +
            ' ' +
            pts[1].y +
            ' M' +
            pts[2].x +
            ' ' +
            pts[2].y +
            ' L' +
            pts[3].x +
            ' ' +
            pts[3].y
        : ''
    )
    pts.forEach((p, i) =>
      put($('nodes').children[i], { x: G.clamp(p.x, 20, w - 20), y: G.clamp(p.y, 20, h - 20) })
    )
    els.forEach((el, i) => {
      const b = positions[i]
      el.classList.toggle('problem', marked.has(i) && !visit && !peek)
      // Retain a visible grip even for a deliberately off-board position.
      put(el, visit ? b : { x: G.clamp(b.x, 16, w - 16), y: G.clamp(b.y, 16, h - 16) })
    })
    board.toggleAttribute('data-arranged', !fallback)
    connector?.refresh()
    saveSoon()
    if (fallback) {
      board.style.height = 'auto'
      dimensions(art, Math.min(aw, w - 50), Math.min(ah, h * 0.7))
    }
    dimensions(wrap, w * scale, (fallback ? board.offsetHeight : h) * scale)
    const distance = Math.max(...repair.moves)
    $('tidy').disabled = !ready
    $('size').textContent = w + ' × ' + Math.round(h)
    $('result').classList.toggle('warning', visit ? fallback : raw.length > 0)
    if (visit) {
      $('result').textContent = fallback ? 'List view' : 'Spatial menu'
      $('details').textContent = fallback
        ? narrow && !state.phone
          ? 'Below the return threshold.'
          : 'The arrangement needs more space.'
        : raw.length && policy === 'local'
          ? 'The largest adjustment is ' + distance.toFixed(1) + ' px.'
          : 'The draft is unchanged.'
    } else {
      const name = (id) =>
        String(id).startsWith('zone')
          ? 'Protected area'
          : id === 'art'
            ? 'Picture'
            : id === 'edge'
              ? 'edge'
              : state.links[id].name || 'Untitled'
      if (peek) {
        $('result').textContent = 'Proposed positions'
        $('details').textContent =
          'Largest move is ' + distance.toFixed(1) + ' px. Fit links keeps these edits.'
      } else {
        $('result').textContent = raw.length
          ? raw.length + (raw.length === 1 ? ' spacing conflict' : ' spacing conflicts')
          : 'Everything fits'
        $('details').textContent = raw.length
          ? raw
              .slice(0, 2)
              .map(([a, b]) => name(a) + ' / ' + name(b))
              .join(' · ') +
            (ready
              ? ' · Move up to ' + distance.toFixed(1) + ' px.'
              : ' · Adjust the path, pins or picture.')
          : 'Your signs clear the picture, one another and the edges.'
      }
    }
    if (plot.diagnostics.some((d) => d.code === 'no-path-space')) {
      $('result').textContent = 'The path has no room left'
      $('details').textContent = 'Reduce the reserved stretch or make the path longer.'
    } else if (plot.diagnostics?.length) {
      $('result').textContent = 'Check sign relationships'
      $('details').textContent = 'A sign cannot follow itself, a missing sign or a loop of signs.'
    }
    drawBoards()
    refreshFields()
  }
  function snap(x, y, i) {
    const vs = [last.w / 2],
      hs = [last.h / 2]
    last.plot.positions.forEach((p, j) => {
      if (j !== i) {
        vs.push(p.x)
        hs.push(p.y)
      }
    })
    const near = (a, n) =>
      a.reduce((best, v) => (Math.abs(v - n) < Math.abs(best - n) ? v : best), Infinity)
    const X = near(vs, x),
      Y = near(hs, y),
      tol = 5 / last.scale
    let path = ''
    if (Math.abs(x - X) < tol) {
      x = X
      path += 'M' + X + ' 0V' + last.h
    }
    if (Math.abs(y - Y) < tol) {
      y = Y
      path += 'M0 ' + Y + 'H' + last.w
    }
    $('axis').setAttribute('d', path)
    return [x, y]
  }
  function bindMove(el, i, handle) {
    const pick = () => {
      if (handle) {
        knot = i
        tab = 'shape'
      } else {
        index = i
        tab = 'link'
      }
      sync()
    }
    const change = (x, y, magnet) => {
      if (handle)
        layout().curve[i] = [
          G.clamp((x / last.w) * 100, 0, 100),
          G.clamp((y / last.h) * 100, 0, 100),
        ]
      else {
        if (magnet && state.snap) [x, y] = snap(x, y, i)
        position(i, G.clamp((x / last.w) * 100, 0, 100), G.clamp((y / last.h) * 100, 0, 100))
      }
      render()
    }
    const location = () => (handle ? last.plot.handles[i] : last.plot.positions[i])
    el.onpointerdown = (e) => {
      if (visit || (!handle && layout().links[i].locked) || e.button !== 0 || !e.isPrimary) return
      if (peek) {
        peek = false
        render()
        return
      }
      pick()
      el.setPointerCapture(e.pointerId)
      drag = { el, id: e.pointerId, x: e.clientX, y: e.clientY, p: location(), scale: last.scale }
    }
    el.onpointermove = (e) => {
      if (drag?.el !== el || drag.id !== e.pointerId) return
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      if (!drag.changed) {
        if (Math.hypot(dx, dy) < 3) return
        remember()
        drag.changed = true
      }
      change(drag.p.x + dx / drag.scale, drag.p.y + dy / drag.scale, !e.altKey)
    }
    const release = () => {
      if (drag?.el === el) {
        drag = null
        $('axis').setAttribute('d', '')
      }
    }
    el.onpointercancel = el.onlostpointercapture = el.onpointerup = release
    el.onclick = () => {
      if (visit) {
        const b = state.links[i]
        $('destination').textContent =
          b.name + ' → ' + (allowed(b.url) ? b.url : 'Invalid destination')
        return
      }
      pick()
    }
    el.onkeydown = (e) => {
      const dir = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0] }[
        e.key
      ]
      if (visit || (!handle && layout().links[i].locked) || !dir) return
      e.preventDefault()
      pick()
      if (!e.repeat) remember()
      const p = location(),
        step = e.shiftKey ? 10 : 1
      change(p.x + dir[0] * step, p.y + dir[1] * step, false)
    }
  }
  function urlNote() {
    const ok = allowed(current().url)
    $('urlNote').toggleAttribute('data-error', !ok)
    $('urlNote').textContent = ok
      ? 'Use HTTPS or a relative page path.'
      : 'Enter a valid HTTPS URL or page path to save.'
  }
  for (const b of $('tabs').children)
    b.onclick = () => {
      tab = b.dataset.tab
      sync()
    }
  for (let i = 0; i < 4; i++) {
    const el = button($('nodes'), i + 1, 'knot')
    el.setAttribute('aria-label', 'Curve handle ' + (i + 1))
    bindMove(el, i, true)
  }
  $('edit').onclick = () => {
    visit = false
    sync()
  }
  $('preview').onclick = () => {
    if (visit) return
    viewWidth = portrait ? 375 : G.clamp(Math.floor(room()), 320, 800)
    $('destination').textContent =
      'Choose a link to inspect its destination without leaving this draft.'
    visit = true
    narrow = false
    sync()
  }
  $('zoom').onclick = () => {
    zoom = !zoom
    press($('zoom'), zoom)
    $('easel').classList.toggle('zoom', zoom)
    render()
    if (zoom) {
      const el = $('easel')
      el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
    }
  }
  $('peek').onclick = () => {
    peek = !peek
    render()
  }
  $('boundary').onchange = (e) => {
    remember()
    layout().boundary = e.target.value
    render()
  }
  $('policy').onchange = (e) => {
    policy = e.target.value
    render()
  }
  document.querySelectorAll('[data-width]').forEach(
    (el) =>
      (el.onclick = () => {
        viewWidth = +el.dataset.width
        render()
      })
  )
  $('grid').onchange = $('guides').onchange = render
  $('handle').onchange = (e) => {
    knot = e.target.selectedIndex
    refreshFields()
  }
  $('choose').onchange = (e) => {
    index = e.target.selectedIndex
    sync()
  }
  $('variant').onclick = () => {
    remember()
    activeName = null
    state.phone = state.phone ? null : makePhone()
    if (!state.phone) {
      delete state.fluid
      for (const v of state.variants || [])
        if (v.inherit === 'phone') {
          v.inherit = 'wide'
          delete v.linked
        }
    }
    portrait = !!state.phone
    tab = 'shape'
    sync()
  }
  $('wide').onclick = () => {
    portrait = false
    activeName = null
    sync()
  }
  $('phone').onclick = () => {
    portrait = true
    activeName = null
    sync()
  }
  function changeScene() {
    remember()
    portrait = false
    activeName = null
    state = fresh($('scene').value)
    tab = 'shape'
    index = knot = 0
    sync()
  }
  $('scene').onchange = $('reset').onclick = changeScene
  $('palette').onchange = (e) => {
    remember()
    state.palette = e.target.value
    delete state.colors
    sync()
  }
  for (const key of ['snap', 'uniform', 'wrapEarly'])
    $(key).onchange = (e) => {
      remember()
      target(key)[key] = e.target.checked
      render()
    }
  $('pin').onchange = (e) => {
    remember()
    const [x, y] = coord(last.plot.positions[index])
    selectedPosition().pin = e.target.checked ? [x, y] : null
    position(index, x, y)
    sync()
  }
  $('tidy').onclick = () => {
    if (last.repair.conflicts.length) return
    remember()
    last.fixed.forEach((b, i) => {
      if (!b.locked) position(i, ...coord(b))
    })
    render()
  }
  $('restore').onclick = () => {
    remember()
    Object.assign(selectedPosition(), { dx: 0, dy: 0, pin: null })
    illustration.release(selectedPosition())
    sync()
  }
  $('add').onclick = () => {
    remember()
    index = state.links.length
    state.links.push({ name: 'Link ' + (index + 1), url: '#' })
    for (const l of layouts()) l.links.push(newPosition(index))
    sync()
  }
  $('remove').onclick = () => {
    remember()
    const removed = current().id
    for (const l of [state, ...layouts()]) {
      l.links.splice(index, 1)
      for (const b of l.links) if (b.relative?.to === removed) delete b.relative
    }
    index = Math.max(0, index - 1)
    sync()
  }
  function reorder(delta) {
    remember()
    for (const l of [state, ...layouts()]) {
      const [b] = l.links.splice(index, 1)
      l.links.splice(index + delta, 0, b)
    }
    index += delta
    sync()
  }
  $('earlier').onclick = () => reorder(-1)
  $('later').onclick = () => reorder(1)
  for (const key of ['name', 'url', 'alt']) {
    let started = false
    $(key).oninput = (e) => {
      if (!started) {
        remember()
        started = true
      }
      if (key === 'alt') {
        state.alt = e.target.value
        picture()
      } else {
        current()[key] = e.target.value
        urlNote()
        buttons()
        if (!state.orbSize && !$('symbolControls').hidden) symbols.preview()
        render()
      }
    }
    $(key).onblur = () => (started = false)
  }
  $('original').onclick = () => {
    remember()
    state.image = ''
    state.alt = scenes[state.scene][5]
    sync()
  }
  function readImage(file) {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2000000)
      throw Error('Choose a PNG, JPEG or WebP under 2 MB.')
    return new Promise((ok, fail) => {
      const reader = new FileReader()
      reader.onload = () => ok(reader.result)
      reader.onerror = () => fail(Error('The image could not be read.'))
      reader.readAsDataURL(file)
    })
  }
  async function verifyImage(src) {
    if (!/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(src) || src.length > 2670000)
      throw Error('Unsupported picture data.')
    const img = new Image()
    img.src = src
    await img.decode()
    if (img.naturalWidth * img.naturalHeight > 24000000) throw Error('Choose a smaller image.')
  }
  $('upload').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      const image = await readImage(file)
      await verifyImage(image)
      remember()
      state.image = image
      state.alt = file.name.slice(0, 160)
      sync()
    } catch (error) {
      message(error.message, true)
    }
    e.target.value = ''
  }
  const symbols = signSymbols({
    scene: () => state,
    current,
    remember,
    sync,
    message,
    readImage,
    verifyImage,
  })
  const colorKeys = new Set([...PlayroomTheme.colors, ...PlayroomTheme.roles])
  const validColors = (values) =>
    values &&
    typeof values === 'object' &&
    Object.keys(values).length > 0 &&
    Object.entries(values).every(
      ([key, value]) =>
        colorKeys.has(key) && typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value)
    )
  $('themeFile').onchange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 3000000) throw Error()
      const theme = JSON.parse(await file.text())
      if (
        theme.format !== 'playroom.theme' ||
        theme.revision !== 1 ||
        !PlayroomTheme.presets.includes(theme.preset)
      )
        throw Error()
      const colors = Object.fromEntries(
        Object.entries(theme.tokens).filter(([k]) => colorKeys.has(k))
      )
      if (!validColors(colors)) throw Error()
      remember()
      state.colors = colors
      state.palette = theme.preset
      sync()
      message(
        'Imported ' +
          Object.keys(colors).length +
          ' theme colors. Your layout, fonts and spacing are unchanged.'
      )
    } catch {
      message('Choose a Theme Studio JSON file with six-digit hex colors.', true)
    }
  }
  $('removeColors').onclick = () => {
    remember()
    delete state.colors
    sync()
  }
  function validate(s) {
    const check = (value) => {
      if (!value) throw Error('This is not a valid layout lab draft.')
    }
    const num = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi
    const pair = (p) => Array.isArray(p) && p.length === 2 && p.every((t) => num(t, -250, 250))
    const short = (v, n) => typeof v === 'string' && v.length <= n
    check(s?.revision === undefined || [1, 2, 3].includes(s.revision))
    check(s?.colors === undefined || validColors(s.colors))
    check(s?.directory === undefined || typeof s.directory === 'boolean')
    check(s?.smart === undefined || typeof s.smart === 'boolean')
    check(s?.minTarget === undefined || num(s.minTarget, 24, 72))
    check(s?.projectName === undefined || short(s.projectName, 48))
    check(
      s?.fluid === undefined ||
        (s.phone &&
          num(s.fluid?.from, 1, 8191) &&
          num(s.fluid?.to, 2, 8192) &&
          s.fluid.from < s.fluid.to)
    )
    check(s && s.version === 1 && typeof s.scene === 'string' && Object.hasOwn(scenes, s.scene))
    check(Array.from($('palette').options).some((o) => o.value === s.palette))
    check(s.orbSize === undefined || [48, 56, 64, 72].includes(s.orbSize))
    check(short(s.alt, 160) && short(s.image, 2670000) && typeof s.snap === 'boolean')
    check(Array.isArray(s.links) && s.links.length > 0 && s.links.length <= 12)
    symbols.validate(s, check)
    check(
      s.links.every((b) => b && (!b.id || (typeof b.id === 'string' && /^sign[0-9]+$/.test(b.id))))
    )
    check(
      new Set(s.links.filter((b) => b.id).map((b) => b.id)).size ===
        s.links.filter((b) => b.id).length
    )
    for (const b of s.links)
      check(b && short(b.name, 50) && b.name.trim() && short(b.url, 400) && allowed(b.url))
    for (const [key, , lo, hi] of fields.safety) if (key !== 'ratio') check(num(s[key], lo, hi))
    const valid = (id, value) =>
      value === undefined || Array.from($(id).options).some((o) => o.value === value)
    check(valid('material', s.material) && valid('fitMode', s.fitMode) && valid('effect', s.effect))
    for (const b of s.links)
      check(valid('action', b.action) && (b.text === undefined || short(b.text, 160)))
    check(!s.variants || (Array.isArray(s.variants) && s.variants.length <= 8))
    check(new Set((s.variants || []).map((v) => v.name)).size === (s.variants || []).length)
    for (const v of s.variants || [])
      check(
        (v.linked === undefined ||
          (v.linked &&
            typeof v.linked === 'object' &&
            ['art', 'path'].every(
              (k) => v.linked[k] === undefined || typeof v.linked[k] === 'boolean'
            ))) &&
          short(v.name, 30) &&
          v.layout &&
          ['phone', 'wide'].includes(v.inherit) &&
          sizeKeys.every((k) => v[k] === undefined || num(v[k], 0, 8192))
      )
    for (const l of [
      s.wide,
      ...(s.phone === null ? [] : [s.phone]),
      ...(s.variants || []).map((v) => v.layout),
    ]) {
      check(l.spacing === undefined || l.spacing === 'labels')
      if (l.kind === 'drawn' || l.nodes)
        check(
          Array.isArray(l.nodes) &&
            l.nodes.length >= 2 &&
            l.nodes.length <= 128 &&
            l.nodes.every(pair)
        )
      if (l.offset !== undefined) check(num(l.offset, -100, 100))
      check(
        l &&
          ['box', 'oval'].includes(l.boundary) &&
          typeof l.kind === 'string' &&
          Object.hasOwn(shapes, l.kind) &&
          typeof l.uniform === 'boolean' &&
          typeof l.wrapEarly === 'boolean' &&
          num(l.ratio, 48, 240)
      )
      for (const [key, , lo, hi] of [...fields.geometry, ...fields.artFields])
        check(num(l[key], lo, hi))
      check(
        Array.isArray(l.curve) &&
          l.curve.length === 4 &&
          l.curve.every((p) => pair(p) && p.every((v) => num(v, -60, 160)))
      )
      if (l.groups !== undefined) {
        check(Array.isArray(l.groups) && l.groups.length === 2)
        for (const g of l.groups)
          check(
            g &&
              subShapes.includes(g.kind) &&
              ['cx', 'cy', 'rx', 'ry', 'span', 'start'].every((k) => num(g[k], -180, 360)) &&
              Object.keys(g).every((k) =>
                ['cx', 'cy', 'rx', 'ry', 'span', 'start', 'kind'].includes(k)
              )
          )
      }
      if (l.layers !== undefined) {
        check(Array.isArray(l.layers) && l.layers.length <= 8)
        for (const layer of l.layers)
          check(
            layer &&
              (layer.points === undefined ||
                (!layer.image &&
                  Array.isArray(layer.points) &&
                  layer.points.length >= 3 &&
                  layer.points.length <= 128 &&
                  layer.points.every((pt) => pair(pt) && pt.every((p) => num(p, 0, 100))))) &&
              num(layer.x, 0, 100) &&
              num(layer.y, 0, 100) &&
              num(layer.width, 1, 100) &&
              num(layer.height, 1, 100) &&
              (layer.image === undefined || short(layer.image, 2670000))
          )
      }
      check(Array.isArray(l.links) && l.links.length === s.links.length)
      validateIllustration(l, check, num)
      for (const [i, b] of l.links.entries()) {
        const seen = new Set([i])
        let follower = b
        while (follower?.relative) {
          const rel = follower.relative
          const next = s.links.findIndex((item) => item.id === rel.to)
          check(
            typeof rel.to === 'string' &&
              next >= 0 &&
              !seen.has(next) &&
              ['above', 'below', 'left', 'right'].includes(rel.side) &&
              num(rel.gap, 0, 240)
          )
          seen.add(next)
          follower = l.links[next]
        }
        check(
          b &&
            (b.group === undefined ||
              (Number.isInteger(b.group) && b.group >= 0 && b.group <= (l.groups?.length || 0))) &&
            num(b.dx, -400, 400) &&
            num(b.dy, -400, 400) &&
            num(b.tilt, -60, 60) &&
            pair(b.free) &&
            (b.pin === null || pair(b.pin))
        )
      }
    }
  }
  $('load').onclick = () => $('file').click()
  $('file').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    try {
      if (file.size > 48000000) throw Error('Choose a smaller draft.')
      await openScene(await file.text())
    } catch {
      message('Unable to open this file. Choose a saved layout lab JSON draft.', true)
    }
    e.target.value = ''
  }
  async function openScene(text) {
    const data = JSON.parse(text)
    validate(data)
    if (data.image) await verifyImage(data.image)
    await symbols.verify(data)
    for (const l of [data.wide, data.phone, ...(data.variants || []).map((v) => v.layout)].filter(
      Boolean
    ))
      for (const item of l.layers || []) if (item.image) await verifyImage(item.image)
    remember()
    portrait = false
    activeName = null
    state = data
    index = knot = 0
    tab = 'shape'
    sync()
    message('Draft opened.')
  }
  $('save').onclick = () => {
    try {
      validate(state)
    } catch {
      message('Check each sign has a label and a valid destination before saving.', true)
      return
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ ...state, format: 'playroom.scene', revision: 3 }, null, 2)], {
        type: 'application/json',
      })
    )
    a.download = 'playroom.scene.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
    message('Draft saved. Use Open draft to continue editing the JSON file.')
  }
  function compare() {
    const value = +$('probe').value
    $('pval').textContent = value + '%'
    const w = 549,
      h = 332.71875
    // The 961px sample measured by test/layout-lab.cjs, including rotations.
    const boxes = [
      [109.797, 89.969],
      [54.597, 27.376],
      [49.875, 26.112],
      [64.24, 28.39],
      [56.755, 26.714],
      [58.91, 27.829],
      [53.369, 26.418],
    ].map(([x, y], id) => {
      const a = ((id - 1) * Math.PI) / 3
      return {
        id,
        x: w / 2 + (id ? ((w * value) / 100) * Math.cos(a) : 0),
        y: h / 2 + (id ? h * 0.45 * Math.sin(a) : 0),
        w: x,
        h: y,
        locked: !id,
      }
    })
    const raw = G.inspect(boxes, w, h, 8)
    const fit = G.settle(boxes, w, h, 8, 32)
    const draw = (el, list, stack) => {
      el.innerHTML =
        '<circle cx="274.5" cy="' +
        (stack ? 89 : h / 2) +
        '" r="76" fill="var(--ice)"/><path d="M249 ' +
        (stack ? 96 : 175) +
        ' q25 33 51 0" stroke="var(--plum)" stroke-width="6" fill="none"/>' +
        list
          .slice(1)
          .map((b, i) => {
            const x = stack ? 120 + (i % 3) * 155 : b.x,
              y = stack ? 216 + Math.floor(i / 3) * 65 : b.y
            return (
              '<rect x="' +
              (x - b.w) +
              '" y="' +
              (y - b.h) +
              '" width="' +
              b.w * 2 +
              '" height="' +
              b.h * 2 +
              '" rx="24" fill="var(--lemon)"/><text text-anchor="middle" x="' +
              x +
              '" y="' +
              (y + 8) +
              '" font-size="24" fill="var(--plum)">' +
              (i + 1) +
              '</text>'
            )
          })
          .join('')
    }
    draw($('before'), boxes, raw.length > 0)
    draw($('after'), fit.boxes, fit.conflicts.length > 0)
    $('old').textContent = raw.length ? 'All six links switch to rows.' : 'All six links fit.'
    const n = fit.moves.filter((d) => d > 0.01).length
    $('modern').textContent = fit.conflicts.length
      ? 'Use rows in visitor preview.'
      : n
        ? n +
          (n === 1 ? ' link moves ' : ' links move by at most ') +
          Math.max(...fit.moves).toFixed(1) +
          ' px.'
        : 'All six links fit.'
  }
  $('probe').oninput = compare
  document.querySelectorAll('[data-probe]').forEach(
    (b) =>
      (b.onclick = () => {
        $('probe').value = b.dataset.probe
        compare()
      })
  )
  function assignIds() {
    const taken = new Set(state.links.map((b) => b.id))
    for (const link of state.links)
      if (!link.id) {
        let i = 1
        while (taken.has('sign' + i)) i++
        link.id = 'sign' + i
        taken.add(link.id)
      }
    for (const b of chosen) if (!state.links.includes(b)) chosen.delete(b)
  }
  let layerIndex = 0
  const chosen = new Set()
  const list = () => layout().layers || []
  const active = () => list()[layerIndex]
  const group = () => (layout().groups || [])[$('pathSelect').selectedIndex - 1]
  const groups = () => {
    const l = layout()
    if (!l.groups)
      l.groups = [
        { kind: 'arc', cx: 50, cy: 50, rx: 36, ry: 39, start: 180, span: 180 },
        { kind: 'wings', cx: 50, cy: 50, rx: 39, ry: 38, start: 0, span: 360 },
      ]
    return l.groups
  }
  const subShapes = [
    'orbit',
    'arc',
    'wings',
    'ribbon',
    'spiral',
    'fan',
    'scatter',
    'constellation',
    'perspective',
    'clusters',
  ]
  for (const k of subShapes) $('subkind').add(new Option(shapes[k][0], k))
  function setFields(id, keys, current) {
    for (const [key, title, min, max] of keys) {
      const node = document.createElement('label')
      node.textContent = title
      const value = document.createElement('output'),
        range = document.createElement('input')
      range.type = 'range'
      range.min = min
      range.max = max
      range.id = id + key
      range.addEventListener('input', () => {
        if (!range.dirty) remember()
        range.dirty = true
        const pick = current()
        if (pick && !pick.locked) {
          pick[key] = +range.value
          value.textContent = ' ' + range.value
          render()
        }
      })
      range.onchange = () => (range.dirty = false)
      node.append(value, range)
      $(id).append(node)
    }
    return () => {
      const pick = current()
      $(id).hidden = !pick
      if (pick)
        for (const [key] of keys) {
          const input = $(id + key)
          input.disabled = !!pick.locked
          input.value = pick[key]
          input.previousElementSibling.textContent = ' ' + pick[key]
        }
    }
  }
  const subFields = setFields(
    'subFields',
    [
      ['cx', 'Across', 0, 100],
      ['cy', 'Down', 0, 100],
      ['rx', 'Radius X', 1, 60],
      ['ry', 'Radius Y', 1, 70],
      ['start', 'Start', -180, 180],
      ['span', 'Sweep', 1, 360],
    ],
    group
  )
  const zoneFields = setFields(
    'zoneFields',
    [
      ['x', 'Across', 0, 100],
      ['y', 'Down', 0, 100],
      ['width', 'Width', 1, 100],
      ['height', 'Height', 1, 100],
    ],
    active
  )
  const selected = () => state.links.map((b, i) => (chosen.has(b) ? i : -1)).filter((i) => i !== -1)
  function showLayers() {
    $('multi').replaceChildren()
    state.links.forEach((link, i) => {
      const label = document.createElement('label'),
        box = document.createElement('input')
      box.type = 'checkbox'
      box.checked = chosen.has(link)
      box.onchange = () => (box.checked ? chosen.add(link) : chosen.delete(link))
      label.append(
        box,
        ' ' +
          link.name +
          ' · ' +
          (layout().links[i].socket
            ? 'picture'
            : layout().links[i].panel
              ? 'frame ' + layout().links[i].panel
              : (layout().links[i].group || 0) + 1) +
          (layout().links[i].locked ? ' (locked)' : '')
      )
      $('multi').append(label)
    })
    $('pathSetup').hidden = !group()
    if (group()) $('subkind').value = group().kind
    subFields()
    layerIndex = Math.max(0, Math.min(layerIndex, list().length - 1))
    $('layerTools').hidden = !active()
    $('layerList').replaceChildren(
      ...list().map(
        (l, i) =>
          new Option(
            i + 1 + ' · ' + (l.image ? 'Picture' : l.points ? 'Polygon' : l.oval ? 'Oval' : 'Box'),
            i
          )
      )
    )
    $('layerList').selectedIndex = layerIndex
    if (active()) {
      $('hideLayer').textContent = active().hidden ? 'Show' : 'Hide'
      $('lockLayer').textContent = active().locked ? 'Unlock' : 'Lock'
      $('raise').disabled = active().locked || layerIndex === list().length - 1
      $('dropLayer').disabled = active().locked
    }
    zoneFields()
    $('corners').hidden = !active()?.points
    if (active()?.points) {
      $('zoneFields').hidden = true
      const pick = $('corner')
      const index = pick.selectedIndex
      pick.replaceChildren(...active().points.map((_, i) => new Option(i + 1, i)))
      pick.selectedIndex = Math.max(0, Math.min(index, pick.length - 1))
      pick.onchange()
    }
  }
  $('triangle').onclick = () =>
    addLayer({
      points: [
        [20, 75],
        [50, 25],
        [80, 75],
      ],
    })
  $('corner').onchange = () => {
    const [x, y] = active().points[$('corner').selectedIndex]
    $('cornerX').value = x
    $('cornerY').value = y
    $('cornerX').disabled = $('cornerY').disabled = !!active().locked
  }
  for (const [k, id] of ['cornerX', 'cornerY'].entries())
    $(id).onchange = () => {
      if (active().locked || !$(id).checkValidity() || !$(id).value) return $('corner').onchange()
      remember()
      active().points[$('corner').selectedIndex][k] = +$(id).value
      render()
    }
  function pickMany(fn) {
    const indices = selected()
    if (!indices.length) {
      message('Choose one or more signs under Layers.', true)
      return
    }
    remember()
    const first = coord(last.plot.positions[indices[0]])
    for (const i of indices) fn(layout().links[i], i, first)
    sync()
  }
  $('assign').onclick = () =>
    pickMany((b) => {
      if (!b.locked) {
        groups()
        illustration.release(b)
        b.group = $('pathSelect').selectedIndex
        b.dx = b.dy = 0
        b.pin = null
      }
    })
  $('pathSelect').onchange = () => {
    groups()
    showLayers()
  }
  $('subkind').onchange = (e) => {
    remember()
    group().kind = e.target.value
    sync()
  }
  for (const a of ['X', 'Y'])
    $('align' + a).onclick = () =>
      pickMany((b, i, p) => {
        if (b.locked) return
        const xy = coord(last.plot.positions[i])
        position(i, a === 'X' ? p[0] : xy[0], a === 'Y' ? p[1] : xy[1])
      })
  $('lock').onclick = () =>
    pickMany((b, i) => {
      illustration.release(b)
      b.pin = coord(last.plot.positions[i])
      b.locked = true
    })
  $('unlock').onclick = () =>
    pickMany((b) => {
      b.locked = false
    })
  function addLayer(attrs) {
    if (list().length >= 8) return message('Up to eight extra layers per layout.', true)
    remember()
    const items = (layout().layers ||= [])
    layerIndex = items.push({ x: 50, y: 50, width: 26, height: 24, ...attrs }) - 1
    sync()
  }
  $('rect').onclick = () => addLayer({ oval: false })
  $('oval').onclick = () => addLayer({ oval: true })
  $('layerFile').onchange = async (e) => {
    try {
      if (e.target.files[0]) {
        const image = await readImage(e.target.files[0])
        await verifyImage(image)
        addLayer({ image })
      }
    } catch (error) {
      message(error.message, true)
    }
    e.target.value = ''
  }
  $('layerList').onchange = (e) => {
    layerIndex = e.target.selectedIndex
    showLayers()
  }
  for (const [key, op] of Object.entries({
    hideLayer: (l) => (l.hidden = !l.hidden),
    lockLayer: (l) => (l.locked = !l.locked),
    raise: (l) => {
      list().splice(layerIndex, 1)
      list().push(l)
      layerIndex = list().length - 1
    },
    dropLayer: () => list().splice(layerIndex, 1),
  }))
    $(key).onclick = () => {
      remember()
      op(active())
      sync()
    }
  function decorate(s) {
    const visible = (s.layers || []).filter((l) => !l.hidden)
    $('extras').replaceChildren(
      ...visible
        .filter((l) => l.image || (!visit && $('guides').checked))
        .map((l) => {
          if (l.points) {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
            svg.setAttribute('viewBox', '0 0 100 100')
            svg.setAttribute('preserveAspectRatio', 'none')
            const outline = document.createElementNS(svg.namespaceURI, 'polygon')
            outline.setAttribute('points', l.points.join(' '))
            svg.append(outline)
            return svg
          }
          const el = document.createElement(l.image ? 'img' : 'div')
          if (l.image) {
            el.alt = ''
            el.src = l.image
          }
          Object.assign(el.style, {
            left: l.x + '%',
            top: l.y + '%',
            width: l.width + '%',
            height: l.height + '%',
            borderRadius: l.oval ? '50%' : '0',
          })
          return el
        })
    )
    return visible.filter((l) => !l.image)
  }
  $('divisions').oninput = () => {
    board.style.setProperty('--step', 100 / +$('divisions').value + '%')
    $('grid').checked = true
    render()
  }

  // Use the actual packaged runtime at two widths before producing portable markup.
  const safe = (v) =>
    String(v)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  // Copied into standalone exports as well as used in both comparison views.
  function wireRoute(root, host, connection) {
    return Playroom.route(root, {
      connection,
      reset: host.querySelector('[data-retry]'),
      change(n, button) {
        host.querySelector('[data-route-status]').textContent = button
          ? 'Pick ' + button.textContent
          : 'All connected!'
      },
    })
  }
  const getProject = () => state
  const illustration = illustrationTools({
    project: getProject,
    layout,
    link: selectedPosition,
    selected,
    remember,
    sync,
    message,
  })
  const advanced = () =>
    state.scene === 'radio' ||
    state.directory ||
    layouts().some((l) => l.crop || l.reserve || l.panels?.length || l.links.some((b) => b.socket))
  function output(local, state = getProject()) {
    const radio = state.scene === 'radio'
    const base = local ? '../../../dist/' : sceneCdn
    const keys = state.links.map((b, i) => b.id || 'item' + i)
    function variant(l) {
      if (!l) return null
      const { layers = [], links, ...spec } = l
      return {
        ...spec,
        zones: layers.filter((z) => !z.image && !z.hidden),
        links: Object.fromEntries(links.map((b, i) => [keys[i], b])),
      }
    }
    const settings = {
      partial: !!state.partial,
      fluid: state.fluid,
      variants: (state.variants || []).map(({ linked, ...v }) => ({
        ...v,
        layout: variant(v.layout),
      })),
      wide: variant(state.wide),
      phone: variant(state.phone),
      budget: state.budget,
      gap: state.gap,
      threshold: state.threshold,
    }
    const json = JSON.stringify(settings, null, 2).replaceAll('<', '\\u003c')
    const artRatio = asset?.naturalWidth ? asset.naturalWidth / asset.naturalHeight : 360 / 295
    const placeholder =
      '<svg viewBox="0 0 360 ' +
      360 / artRatio +
      '" role="img" aria-label="Place your artwork here"><ellipse cx="50%" cy="50%" rx="49%" ry="49%" fill="var(--pr-gold)"/><text x="50%" y="54%" font-size="30" text-anchor="middle" fill="var(--pr-navy)">Your artwork</text></svg>'
    const picture =
      !state.image && state.scene === 'radio'
        ? '<img data-radio-image src="' + radioPicture + '" alt="' + safe(state.alt) + '">'
        : state.image
          ? '<img src="' + state.image + '" alt="' + safe(state.alt) + '">'
          : local
            ? art.innerHTML
            : placeholder
    const decor = (l, variant) =>
      (l?.layers || [])
        .filter((el) => el.image && !el.hidden)
        .map(
          (el) =>
            '<img class="pr-overlay ' +
            variant +
            '" style="--pr-x:' +
            el.x +
            '%;--pr-y:' +
            el.y +
            '%;width:' +
            el.width +
            '%;height:' +
            el.height +
            '%;object-fit:contain;pointer-events:none;--pr-layer:0" src="' +
            el.image +
            '" alt="">'
        )
        .join('')
    const numbered = state.orbSize && state.links.every((link) => !link.action && link.url === '#')
    const fitted = state.fitScreen === true
    const commands = Object.fromEntries(
      state.links.flatMap((b, i) =>
        b.action ? [[keys[i], { action: b.action, text: b.text || b.name }]] : []
      )
    )
    const events = radio ? radioEvents(commands) : {}
    const commandData = JSON.stringify(commands).replaceAll('<', '\\u003c')
    const interactive = Object.keys(commands).length
    const feedback = interactive
      ? '<output data-status role="status"></output><dialog aria-label="Message"><p data-content></p><form method="dialog"><button class="pr-button">Close</button></form></dialog>'
      : ''
    const textToggle = state.directory
      ? '<button type="button" class="pr-button" data-text-only hidden aria-pressed="false">Text only</button>'
      : ''
    const extras =
      (radio ? '' : textToggle) +
      (state.directory ? '<nav class="pr-directory" aria-label="Directory"></nav>' : '') +
      (numbered
        ? '<button class="pr-button" data-retry>Reset</button><output data-route-status></output>'
        : '') +
      feedback +
      (state.effect
        ? '<button data-stop class="pr-button" aria-pressed="false">Pause motion</button>'
        : '')
    const variants = state.variants || []
    const rules =
      '.drawing-example[data-variant]>.pr-overlay{display:none}' +
      variants
        .map(
          (_, i) =>
            '.drawing-example[data-arranged][data-variant="' +
            i +
            '"]>.size' +
            i +
            '{display:block}'
        )
        .join('')

    const theme = state.colors
      ? '.drawing-page[data-playroom],.drawing-example[data-playroom]{' +
        Object.entries(state.colors)
          .map(([k, v]) => '--pr-' + k + ':' + v)
          .join(';') +
        '}'
      : ''
    const css =
      theme +
      rules +
      (state.directory
        ? '.drawing-page>footer{padding:1rem .5rem}.drawing-page [data-text-only][aria-pressed=true]{filter:hue-rotate(90deg)}.drawing-page [data-status]:not(:empty){order:-1;flex-basis:100%;font-weight:900}.pr-directory:empty,[data-text-only][hidden]{display:none}'
        : '') +
      (state.orbSize
        ? '.drawing-example>.pr-anchor.pr-orb{width:' +
          state.orbSize +
          'px;height:' +
          state.orbSize +
          'px;padding:0;--pr-orb-size:' +
          state.orbSize +
          'px}.drawing-example{--pr-route:#ffb23d;--pr-track:#624269}'
        : '') +
      '.drawing-page>footer{text-align:center;display:flex;gap:.6em;flex-wrap:wrap;justify-content:center;align-items:center}.drawing-page dialog{margin:auto;padding:1.25em;border-radius:1rem;max-width:90vw}.drawing-page dialog::backdrop{background:#191634aa}.drawing-page [data-stop][aria-pressed=true]{filter:grayscale(1)}' +
      (fitted
        ? LayoutScreen.css +
          '.drawing-page{padding:.75rem}.drawing-page footer{text-align:center}.drawing-page [data-fit-toggle]{font:700 1rem var(--pr-body);color:var(--pr-text);background:none;border:none;box-shadow:none}'
        : '') +
      '.drawing-example{background:radial-gradient(ellipse,var(--pr-blue),var(--pr-navy));color:var(--pr-paper);max-width:64rem;margin:auto;border-radius:1rem}.drawing-example>.pr-center:not([data-cropped])>*{display:block;width:100%;height:auto}.drawing-example:not([data-arranged])>.pr-overlay,.drawing-example[data-compact]>.wide,.drawing-example:not([data-compact])>.phone{display:none}.drawing-example>.pr-anchor{--pr-button-size:20px;--pr-control-pad:9px 21px;--pr-control-size:48px;line-height:1.12;border-width:3px;--pr-anchor-max:240px;z-index:1}.drawing-example[data-wrap-early]>.pr-anchor{--pr-compact-pad:12px}.drawing-example>.pr-anchor:focus-visible{outline:3px solid white}' +
      (radio ? radioStyles : '')
    const markup =
      (radio ? radioHeader : '') +
      '<nav id="artboard" class="pr-composition drawing-example" aria-label="Explore" data-playroom="' +
      state.palette +
      '"><div class="pr-center">' +
      (state.orbSize && !state.image
        ? ''
        : state.effect
          ? picture.replace(/^<(img|svg)/, '<$1 data-motion="' + state.effect + '"')
          : picture) +
      '</div>' +
      decor(state.wide, 'wide') +
      decor(state.phone, 'phone') +
      variants.map((v, i) => decor(v.layout, 'size' + i)).join('') +
      state.links
        .map((b, i) => {
          if (numbered)
            return (
              '<button class="pr-button pr-anchor pr-orb" data-key="' +
              keys[i] +
              '">' +
              safe(b.name) +
              '</button>'
            )
          const symbol = symbols.exported(b, state)
          if (b.action)
            return (
              '<button class="pr-button pr-anchor" data-key="' +
              keys[i] +
              '"' +
              symbol.attrs +
              '>' +
              symbol.picture +
              safe(b.name) +
              '</button>'
            )
          const href =
            b.url.includes('../') && b.url === newLink(b.name, i).url
              ? new URL(b.url, 'https://dills122.github.io/playroom/docs/research/layout-lab/').href
              : b.url
          return (
            '<a class="pr-button pr-anchor" data-key="' +
            keys[i] +
            '" href="' +
            safe(href) +
            '"' +
            symbol.attrs +
            '>' +
            symbol.picture +
            safe(b.name) +
            '</a>'
          )
        })
        .join('\n') +
      '</nav>' +
      (radio ? radioConsole(textToggle) : '') +
      (fitted || extras
        ? '<footer>' +
          extras +
          (fitted ? '<button type="button" data-fit-toggle hidden>Fit screen</button>' : '') +
          '</footer>'
        : '')
    const js =
      "const stage=document.getElementById('artboard');" +
      (radio
        ? 'const settings=' + json + ';const director=Playroom.direction(stage,settings);'
        : 'Playroom.direction(stage,' + json + ');') +
      (state.material
        ? 'const line=Playroom.connect(stage,{material:' +
          JSON.stringify(state.material) +
          ',closed:' +
          JSON.stringify('layout') +
          '});'
        : '') +
      (numbered
        ? '(' +
          wireRoute.toString() +
          ')(stage,document,' +
          (state.material ? 'line' : 'null') +
          ');'
        : '') +
      (interactive
        ? 'Playroom.actions(stage,' +
          commandData +
          ",{status:document.querySelector('[data-status]'),dialog:document.querySelector('dialog')});"
        : '') +
      (state.directory
        ? "Playroom.directory(stage,document.querySelector('.pr-directory'),document.querySelector('[data-text-only]'));"
        : '') +
      (radio
        ? '(' +
          radioClub.toString() +
          ')(stage,director,settings,' +
          JSON.stringify(events) +
          ',true);'
        : '') +
      (state.effect ? "Playroom.motion(stage,document.querySelector('[data-stop]'));" : '') +
      (fitted
        ? '\n' +
          LayoutScreen.js +
          'PlayroomScreen.fitScreen(document.body,{canvas:stage,mode:' +
          JSON.stringify(state.fitMode || 'contain') +
          (state.smart ? ',smart:true,minTarget:' + (state.minTarget || 44) : '') +
          '})'
        : '')
    const html =
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      (state.scene === 'radio' ? 'Radio Club · Playroom' : 'Explore') +
      '</title>' +
      ['playroom', 'composition', 'direction', 'world', 'motion']
        .map((f) => '<link rel="stylesheet" href="' + base + f + '.css">')
        .join('\n') +
      '<style>' +
      css +
      '</style></head><body class="drawing-page" data-playroom="' +
      state.palette +
      '">' +
      markup +
      '<script src="' +
      base +
      'direction.js"></script><script src="' +
      base +
      'world.js"></script><script>' +
      js +
      '</script></body></html>'
    const project = JSON.stringify({ ...state, format: 'playroom.scene', revision: 3 }, null, 2)
    const tailwind = [
      '@import "tailwindcss";',
      '@import "playroom-theme";',
      '@import "playroom-theme/composition.css";',
      '@import "playroom-theme/direction.css";',
      '@import "playroom-theme/world.css";',
      '@import "playroom-theme/motion.css";',
      css,
    ].join('\n')
    return { css, js, json, html, settings, markup, project, tailwind, commands, events }
  }
  let previewers = []
  function livePairs() {
    previewers.forEach((p) => p.destroy())
    previewers = []
    const scene = inspector.trial || state
    const { settings, markup, css, commands, events } = output(true, scene)
    const widths = [375, +$('simulate').value]
    $('atWidth').textContent = widths[1]
    $('atHeight').textContent = $('simulateHeight').value
    $('fitScreen').checked = state.fitScreen === true
    $('fitHelp').hidden = $('smartLabel').hidden = !state.fitScreen
    $('smartFit').checked = !!state.smart
    $('minTarget').value = state.minTarget || 44
    $('targetLabel').hidden = !state.smart || !state.fitScreen
    $('heightField').hidden = false
    const boxes = [...document.querySelectorAll('.sample')]
    const feedback = []
    boxes.forEach((wrap, i) => {
      const height = i ? +$('simulateHeight').value : 667
      wrap.innerHTML =
        '<style>' +
        css +
        '</style><div class="drawing-page" data-playroom="' +
        state.palette +
        '">' +
        markup.replace('id="artboard"', 'id="test' + i + '"') +
        '</div><p></p>'
      const host = wrap.querySelector('.drawing-page')
      const root = host.querySelector('nav'),
        text = wrap.querySelector(':scope > p')
      root.onclick = (e) => {
        if (e.target.closest('a')) e.preventDefault()
      }
      previewers.push(
        Playroom.actions(root, commands, {
          status: host.querySelector('[data-status]'),
          dialog: host.querySelector('dialog'),
        })
      )
      if (state.directory)
        previewers.push(
          Playroom.directory(
            root,
            host.querySelector('.pr-directory'),
            host.querySelector('[data-text-only]')
          )
        )
      if (state.effect) previewers.push(Playroom.motion(root, host.querySelector('[data-stop]')))
      const line = state.material
        ? Playroom.connect(root, { material: state.material, closed: 'layout' })
        : null
      if (line) previewers.push(line)
      if (host.querySelector('[data-retry]')) previewers.push(wireRoute(root, host, line))
      stress(root)
      host.style.width = widths[i] + 'px'
      host.style.setProperty('--pr-screen-height', height + 'px')
      // Apply preview zoom outside the layout itself.
      const resize = () => {
        host.style.zoom = Math.min(1, wrap.clientWidth / widths[i])
      }
      resize()
      let fit, status
      const report = () => {
        if (!status) return
        const scale = fit?.scale ?? 1
        feedback[i] =
          widths[i] +
          ' px · ' +
          status.variant +
          (status.variant === 'fluid' ? ' ' + Math.round(100 * status.fluid) + '%' : '') +
          ' · ' +
          (status.docked.length ? status.docked.length + ' docked · ' : '') +
          (status.reason
            ? 'List (' + status.reason + ')'
            : 'Spatial · largest move ' + Math.max(0, ...status.moves).toFixed(1) + ' px') +
          (fit?.enabled ? (fit.fits ? ' · ' + Math.round(scale * 100) + '%' : ' · Scroll') : '')
        const links = [...root.querySelectorAll('.pr-anchor')]
        const tight = links
          .filter((a) => Math.min(a.offsetWidth, a.offsetHeight) * scale < 44)
          .map((a) => a.textContent)
        text.textContent =
          (tight.length ? 'Under 44 px: ' + tight.join(', ') : 'All targets at least 44 × 44 px') +
          ' · Tab order: ' +
          links.map((a) => a.textContent).join(' → ')
        $('advice').textContent = feedback.join('   /   ')
      }
      const localSettings = structuredClone(settings)
      const control = Playroom.direction(root, {
        ...localSettings,
        viewport: { width: widths[i], height },
        change(r) {
          status = r
          report()
        },
      })
      if (scene.scene === 'radio') previewers.push(radioClub(root, control, localSettings, events))
      const screen =
        scene.fitScreen === true
          ? Playroom.fitScreen(host, {
              canvas: root,
              ...fitOptions(scene),
              change(r) {
                fit = r
                report()
              },
            })
          : null
      const watch = new ResizeObserver(resize)
      watch.observe(wrap)
      previewers.push({
        destroy() {
          watch.disconnect()
          screen?.destroy()
          control.destroy()
        },
      })
    })
  }
  $('export').onclick = () => {
    try {
      validate(state)
    } catch {
      return message('Check the labels and destinations first.', true)
    }
    invalidate()
    $('confirm').textContent = ''
    $('publish').showModal()
    $('format').value = 'html'
    $('format').onchange()
    livePairs()
  }
  $('publish').onclose = () => {
    invalidate()
    saveSoon()
    previewers.forEach((p) => p.destroy())
    previewers = []
  }
  $('simulate').oninput = $('simulateHeight').oninput = () => {
    invalidate()
    livePairs()
  }
  $('fitScreen').onchange = () => {
    remember()
    invalidate()
    state.fitScreen = $('fitScreen').checked
    saveSoon()
    $('format').onchange()
    livePairs()
  }
  const ordinaryNote = $('exportNote').textContent
  $('format').onchange = () => {
    const rich = advanced()
    $('format').options[0].textContent = rich ? 'Complete HTML · offline' : 'Complete HTML · CDN'
    $('exportNote').textContent = rich
      ? 'Copy the self-contained HTML or download the offline ZIP with an editable scene. Both include the Playroom runtime.'
      : ordinaryNote
    const source = output(false)[$('format').value]
    $('source').value = rich && $('format').value === 'html' ? offlineScene(source) : source
    const format = $('format').value
    $('source').dataset.snippet = ({ tailwind: 'css', project: 'json', js: 'javascript' })[format] || format
    $('source').dispatchEvent(new Event('input'))
  }
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('source').value)
      $('confirm').textContent = 'Copied.'
    } catch {
      $('source').select()
      $('confirm').textContent = 'Selected. Use your keyboard to copy.'
    }
  }
  $('download').onclick = () => {
    const a = document.createElement('a')
    try {
      const html = offlineScene(output(false).html)
      a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
    } catch {
      $('confirm').textContent = 'Could not embed every asset. Reload the Lab and try again.'
      return
    }
    $('confirm').textContent =
      'Saved an offline page. Use Save draft or Offline ZIP for the editable scene.'
    a.download = state.scene + '.html'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  // Studio tools edit the same state and undo stack as the four original scenes.
  const sizeKeys = ['minWidth', 'maxWidth', 'minHeight', 'maxHeight']
  const pad = tracePad({
    layout,
    last: () => last,
    remember,
    sync,
    render,
    message,
    protect: (points) => addLayer({ points }),
    select(ids) {
      chosen.clear()
      ids.forEach((i) => chosen.add(state.links[i]))
    },
  })
  const starters = [
    ['Planet club', 'planet', 'orbit', 'beads', 'float'],
    ['Village signs', 'harbor', 'wings', 'wire', 'bob'],
    ['Arcade console', 'machine', 'arc', 'wire', 'pulse'],
    ['Treasure trail', 'harbor', 'drawn', 'dots', 'float'],
    ['Ticket fan', 'moon', 'fan', '', 'twinkle'],
    ['Bubble trail', 'planet', 'spiral', 'beads', 'drift'],
    ['Sticker desk', 'machine', 'scatter', '', 'wobble'],
    ['Star chart', 'moon', 'constellation', 'dots', 'twinkle'],
    ['Puppet theater', 'machine', 'ribbon', 'beads', 'swing'],
    ['Desktop icons', 'harbor', 'free', '', ''],
  ]
  starters.forEach(([name], i) => $('starter').add(new Option(name, i)))
  $('plant').onclick = () => {
    remember()
    const [name, scene, kind, material, effect] = starters[$('starter').selectedIndex]
    state = fresh(scene)
    activeName = null
    portrait = false
    index = knot = 0
    how(state.wide, kind)
    if (kind === 'drawn')
      Object.assign(state.wide, {
        nodes: [
          [10, 73],
          [25, 16],
          [52, 60],
          [75, 76],
          [88, 28],
        ],
        pen: true,
      })
    Object.assign(state, { material, effect, partial: true, fitScreen: true })
    if (!['orbit', 'wings'].includes(kind)) Object.assign(state.wide, { artSize: 29, protect: 44 })
    state.phone = makePhone()
    sync()
    message(name + ' loaded. Undo returns to your last canvas.')
  }
  let connector
  Playroom.motion(board, $('hold'))
  function studioSync() {
    pad.tool()
    connector?.destroy()
    connector = state.material
      ? Playroom.connect(board, {
          items: links.children,
          material: state.material,
          closed: layout().closed,
        })
      : null
    const pic = art.querySelector('img,svg')
    if (pic) {
      if (state.effect) pic.dataset.motion = state.effect
      else delete pic.dataset.motion
    }
    for (const key of ['material', 'effect']) $(key).value = state[key] || ''
    for (const [id, key] of Object.entries({
      closed: 'closed',
      reverse: 'reverse',
      tangentPath: 'tangent',
    }))
      $(id).checked = !!layout()[key]
    $('partial').checked = !!state.partial
    $('dockSign').checked = !!selectedPosition().dock
    $('offset').disabled = !!layout().reserve
    $('offset').value = layout().offset || 0
    $('pct').textContent = $('offset').value + '%'
    $('action').value = current().action || ''
    $('actionText').value = current().text || ''
    $('fitMode').value = state.fitMode || 'contain'
    showBoards()
  }
  // Named boards share labels, actions and art. Their path and picture placement can
  // continue to follow a base canvas until the designer edits that group locally.
  const boardGroups = {
    path: [
      'kind',
      ...layoutKeys,
      'turn',
      'bend',
      'curve',
      'uniform',
      'spacing',
      'nodes',
      'pen',
      'closed',
      'tangent',
      'reverse',
      'offset',
      'reserve',
    ],
    art: ['ax', 'ay', 'artSize', 'protect', 'boundary', 'crop'],
  }
  const inherited = new WeakMap()
  function inheritBoards() {
    for (const v of state.variants || []) {
      const source = state[v.inherit]
      if (!source || !v.linked) continue
      if (!inherited.has(v)) inherited.set(v, {})
      const memo = inherited.get(v)
      for (const [group, keys] of Object.entries(boardGroups)) {
        if (!v.linked[group]) {
          delete memo[group]
          continue
        }
        const values = (l) => JSON.stringify(keys.map((k) => l[k]))
        if (memo[group] && memo[group] !== values(v.layout)) {
          v.linked[group] = false
          delete memo[group]
          $(group === 'path' ? 'linkPath' : 'linkArt').checked = false
          continue
        }
        const base = values(source)
        if (memo[group] === base) continue
        for (const key of keys) {
          if (source[key] === undefined) delete v.layout[key]
          else v.layout[key] = structuredClone(source[key])
        }
        memo[group] = base
      }
    }
  }
  for (const [id, key] of [
    ['linkPath', 'path'],
    ['linkArt', 'art'],
  ]) {
    $(id).onchange = () => {
      const v = namedBoard()
      if (!v) return
      remember()
      v.linked ||= {}
      v.linked[key] = $(id).checked
      sync()
    }
  }
  $('newBoard').onclick = () => {
    tab = 'studio'
    sync()
    const section = $('sizeName').closest('details')
    section.open = true
    if (state.variants?.some((v) => v.name === $('sizeName').value)) {
      let num = 2
      while (state.variants.some((v) => v.name === 'Artboard ' + num)) num++
      $('sizeName').value = 'Artboard ' + num
    }
    $('sizeName').focus()
    $('sizeName').select()
    section.scrollIntoView({ block: 'nearest' })
  }
  // Compact diagrams avoid creating live, duplicated links and focus targets.
  // The sweep uses measured positions. Artboard buttons show the authored path.
  function diagram({ width, height, dots, artBox }) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height)
    svg.setAttribute('aria-hidden', 'true')
    function draw(name, attributes) {
      const element = document.createElementNS(svg.namespaceURI, name)
      for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
      svg.append(element)
    }
    draw('rect', { width, height, fill: 'var(--deep)', rx: width * 0.04 })
    if (artBox && !art.hidden) {
      const { x, y, w, h } = artBox
      if (asset) draw('image', { href: asset.src, x, y, width: w, height: h })
      else {
        const cx = x + w / 2,
          cy = y + h / 2
        draw('circle', { cx, cy, r: w * 0.35, fill: 'var(--ice)' })
        draw('ellipse', {
          cx,
          cy,
          rx: w * 0.47,
          ry: w * 0.1,
          fill: 'none',
          stroke: 'var(--lemon)',
          'stroke-width': w * 0.055,
          transform: 'rotate(-18 ' + cx + ' ' + cy + ')',
        })
      }
    }
    for (const [i, { x, y, w, h, dock }] of dots.entries())
      draw('rect', {
        x,
        y,
        width: w,
        height: h,
        rx: h / 2,
        stroke: 'var(--night)',
        'stroke-width': 2,
        fill: dock ? 'var(--punch)' : ['var(--lemon)', 'var(--lime)', 'var(--bubble)'][i % 3],
      })
    return svg
  }
  function boardWidth(v, small) {
    const base = small ? 375 : 800
    return v
      ? G.clamp(base, Math.max(v.minWidth || 0, 120), Math.max(v.maxWidth || 1280, 120))
      : base
  }
  function drawBoards() {
    const tray = $('boardShelf')
    const boards = [
      { name: 'Wide', layout: state.wide, button: $('wide') },
      ...(state.phone ? [{ name: 'Phone', layout: state.phone, button: $('phone') }] : []),
      ...(state.variants || []).map((v, i) => ({ ...v, button: $('namedBoards').children[i], v })),
    ]
    $('compareBoards').hidden = boards.length < 2
    tray.hidden =
      visit || boards.length < 2 || $('compareBoards').getAttribute('aria-pressed') !== 'true'
    if (tray.hidden) return
    if (tray.children.length !== boards.length) {
      tray.replaceChildren()
      for (const [i] of boards.entries())
        button(tray, '', '').onclick = () => {
          const target =
            i === 0
              ? $('wide')
              : state.phone && i === 1
                ? $('phone')
                : $('namedBoards').children[i - (state.phone ? 2 : 1)]
          target.click()
        }
    }
    const sizes = [...links.children].map((el) => ({
      width: el.offsetWidth,
      height: el.offsetHeight,
    }))
    for (const [i, b] of boards.entries()) {
      const s = b.layout
      const width = boardWidth(b.v, s === state.phone || b.inherit === 'phone')
      const height = (width * 100) / s.ratio
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      const frame = frameFor(s, width, height, sizes)
      const data = G.plot(
        s,
        width,
        height,
        path,
        sizes,
        state.gap,
        state.links.map((l) => l.id),
        frame
      )
      const { x, y, width: w, height: h } = frame.visible
      const artBox = { x: x - w / 2, y: y - h / 2, w, h }
      const dots = data.positions.map((p, j) => ({
        x: p.x - sizes[j].width / 2,
        y: p.y - sizes[j].height / 2,
        w: sizes[j].width,
        h: sizes[j].height,
        dock: s.links[j].dock,
      }))
      const item = tray.children[i]
      press(item, s === layout())
      item.replaceChildren(diagram({ width, height, dots, artBox }), b.name)
    }
  }
  $('compareBoards').onclick = () => {
    press($('compareBoards'), $('boardShelf').hidden)
    drawBoards()
    $('compareBoards').textContent = $('boardShelf').hidden ? 'Show boards' : 'Hide boards'
  }
  function switchBoard(v) {
    activeName = v.name
    portrait = v.inherit === 'phone'
    for (const k of sizeKeys) $(k).value = v[k] ?? ''
    $('sizeName').value = v.name
    sync()
    message('Editing ' + v.name + '. Wide and phone keep their own positions.')
  }
  function showBoards() {
    const active = namedBoard()
    $('linked').hidden = !active
    $('updateSize').hidden = !active
    if (active) {
      $('fromBoard').textContent = 'Link to ' + active.inherit
      $('linkPath').checked = !!active.linked?.path
      $('linkArt').checked = !!active.linked?.art
    }
    $('sizes').replaceChildren()
    const holder = $('namedBoards')
    const list = state.variants || []
    if (holder.children.length !== list.length) {
      holder.replaceChildren()
      for (const [i] of list.entries())
        button(holder, '', '').onclick = () => switchBoard(state.variants[i])
    }
    for (const [i, v] of list.entries()) {
      const label =
        v.name +
        ' · ' +
        (v.minWidth || 0) +
        '–' +
        (v.maxWidth ?? '∞') +
        ' × ' +
        (v.minHeight || 0) +
        '–' +
        (v.maxHeight ?? '∞')
      const item = holder.children[i]
      item.textContent = v.name
      item.title = label
      press(item, active === v)
      const row = document.createElement('div')
      row.className = 'row'
      const edit = button(row, label, '')
      edit.onclick = () => switchBoard(v)
      press(edit, active === v)
      const remove = button(row, 'Remove', '')
      remove.setAttribute('aria-label', 'Remove ' + v.name)
      remove.onclick = () => {
        remember()
        if (active === v) activeName = null
        state.variants.splice(i, 1)
        sync()
      }
      if (i > 0) {
        const up = button(row, '↑ Earlier', '')
        up.setAttribute('aria-label', 'Move ' + v.name + ' earlier')
        up.onclick = () => {
          remember()
          list.splice(i, 1)
          list.splice(i - 1, 0, v)
          sync()
        }
      }
      $('sizes').append(row)
    }
  }
  function saveBoard(update) {
    const name = $('sizeName').value.trim()
    if (!name) return message('Give this artboard a name.', true)
    const list = state.variants || []
    const active = namedBoard()
    if (list.some((v) => v.name === name && (!update || v !== active)))
      return message(
        'This name is already in use. Pick a new name or edit the existing artboard.',
        true
      )
    if (!update && list.length >= 8) return message('Use up to eight custom artboards.', true)
    const v = {
      name,
      layout: structuredClone(layout()),
      inherit: portrait ? 'phone' : 'wide',
      linked: update ? active.linked : undefined,
    }
    for (const k of sizeKeys)
      if ($(k).value !== '') {
        if (!$(k).checkValidity()) return message('Check the limits for this size.', true)
        v[k] = +$(k).value
      }
    if (v.minWidth > v.maxWidth || v.minHeight > v.maxHeight)
      return message('The maximum must be at least the minimum.', true)
    remember()
    if (update) {
      list[list.indexOf(active)] = v
      activeName = name
    } else list.push(v)
    state.variants = list
    sync()
    message(
      update ? 'Updated ' + name + '.' : 'Select ' + name + ' above the canvas to start editing.'
    )
  }
  $('captureSize').onclick = () => saveBoard(false)
  $('updateSize').onclick = () => saveBoard(true)
  $('labelSpacing').onchange = () => {
    remember()
    if ($('labelSpacing').checked) layout().spacing = 'labels'
    else delete layout().spacing
    sync()
  }
  for (const id of ['fluid', 'fluidFrom', 'fluidTo'])
    $(id).onchange = () => {
      const from = +$('fluidFrom').value,
        to = +$('fluidTo').value
      if (
        $('fluid').checked &&
        (!from || from >= to || to > 8192 || !Number.isInteger(from) || !Number.isInteger(to))
      ) {
        message('Choose two increasing widths between 1 and 8192 px.', true)
        return sync()
      }
      remember()
      if ($('fluid').checked) state.fluid = { from, to }
      else delete state.fluid
      sync()
    }
  function updateAttachment() {
    const link = selectedPosition()
    $('relation').hidden = !!(link.socket || link.panel)
    const rel = link.relative
    const pick = $('anchorTo')
    pick.replaceChildren(new Option('Follow the path', ''))
    for (const b of state.links) if (b !== current()) pick.add(new Option(b.name, b.id))
    pick.value = rel?.to || ''
    $('attachment').hidden = !rel
    $('anchorSide').value = rel?.side || 'above'
    $('anchorGap').value = rel?.gap ?? 12
    for (const id of ['anchorTo', 'anchorSide', 'anchorGap'])
      $(id).disabled = !!link.pin || !!link.locked
    $('anchorHelp').textContent = link.pin
      ? 'Unpin this sign to move it relative to another.'
      : rel
        ? 'Drag to detach this sign. Follow another sign again to reset its offset.'
        : 'Follow another sign as it moves, or follow the path.'
  }
  for (const id of ['anchorTo', 'anchorSide', 'anchorGap'])
    $(id).onchange = () => {
      const to = $('anchorTo').value
      const gap = +$('anchorGap').value
      const path = new Set([current().id])
      let next = to
      while (next) {
        if (path.has(next)) {
          message('These signs would follow each other in a loop. Choose another sign.', true)
          return updateAttachment()
        }
        path.add(next)
        next = layout().links[state.links.findIndex((b) => b.id === next)]?.relative?.to
      }
      if (!$('anchorGap').checkValidity() || !$('anchorGap').value) return updateAttachment()
      remember()
      const link = selectedPosition()
      if (to) {
        link.relative = { to, side: $('anchorSide').value, gap }
        link.dx = link.dy = 0
      } else delete link.relative
      sync()
    }
  for (const key of ['material', 'effect', 'partial'])
    $(key).onchange = () => {
      remember()
      state[key] = key === 'partial' ? $(key).checked : $(key).value
      sync()
    }
  for (const [id, key] of Object.entries({
    closed: 'closed',
    reverse: 'reverse',
    tangentPath: 'tangent',
    offset: 'offset',
  })) {
    $(id).onchange = () => {
      remember()
      layout()[key] = id === 'offset' ? +$(id).value : $(id).checked
      const s = layout()
      if (
        id === 'closed' &&
        s.kind === 'drawn' &&
        !s.closed &&
        s.reserve &&
        s.reserve[0] > s.reserve[1]
      )
        delete s.reserve
      sync()
    }
  }
  $('offset').oninput = () => {
    $('pct').textContent = $('offset').value + '%'
  }
  $('action').onchange = () => {
    remember()
    current().action = $('action').value
    sync()
  }
  $('actionText').onchange = () => {
    remember()
    current().text = $('actionText').value
    saveSoon()
  }
  $('dockSign').onchange = () => {
    remember()
    selectedPosition().dock = $('dockSign').checked
    sync()
  }
  $('duplicate').onclick = () => {
    const ids = selected().length ? selected() : [index]
    if (ids.length + state.links.length > 12) return message('Up to twelve signs per scene.', true)
    remember()
    chosen.clear()
    for (const i of ids) {
      const link = structuredClone(state.links[i])
      delete link.id
      state.links.push(link)
      chosen.add(link)
      for (const l of layouts()) {
        const b = structuredClone(l.links[i])
        if (b.socket) b.socket = b.socket.map((x) => Math.min(100, x + 5))
        else if (b.pin) b.pin = b.pin.map((x) => Math.min(100, x + 5))
        else {
          b.dx += 5
          b.dy += 5
        }
        l.links.push(b)
      }
    }
    index = state.links.length - 1
    sync()
  }
  for (const [id, k] of [
    ['spreadX', 0],
    ['spreadY', 1],
  ])
    $(id).onclick = () => {
      const points = last.plot.positions.map(coord)
      const ids = selected().sort((a, b) => points[a][k] - points[b][k])
      if (ids.length < 3) return message('Select at least three signs.', true)
      remember()
      const a = points[ids[0]][k],
        b = points[ids.at(-1)][k]
      ids.forEach((i, j) => {
        if (!layout().links[i].locked) {
          points[i][k] = a + ((b - a) * j) / (ids.length - 1)
          position(i, ...points[i])
        }
      })
      sync()
    }
  projectShelf({ project: getProject, openScene, validate, saveSoon, button })
  const draftKey =
    'playroom.layout-lab.autosave.3' +
    (location.hash.startsWith('#orb?') ? '.orb' : location.hash === '#radio' ? '.radio' : '')
  let saveTask
  function saveSoon() {
    if (!prior.length && !future.length) return
    clearTimeout(saveTask)
    saveTask = setTimeout(() => {
      try {
        validate(state)
        localStorage.setItem(draftKey, JSON.stringify(state))
        $('autosave').textContent = 'Autosaved in this browser.'
      } catch {
        $('autosave').textContent = 'Autosave unavailable. Check the draft and save a file.'
      }
    }, 650)
  }
  $('recover').onclick = () => {
    clearTimeout(saveTask)
    try {
      const text = localStorage.getItem(draftKey)
      if (!text) return message('No saved draft on this device.', true)
      openScene(text).catch(() => message('This draft could not be read.', true))
    } catch {
      message('Local storage is unavailable.', true)
    }
  }
  $('zip').onclick = () => {
    const { html, project, tailwind } = output(false)
    downloadScene(html, project, tailwind)
    $('confirm').textContent =
      'Open index.html in the extracted folder. The scene file can be reopened in the Lab.'
  }
  $('fitMode').onchange = () => {
    remember()
    invalidate()
    state.fitMode = $('fitMode').value
    state.fitScreen = true
    $('format').onchange()
    livePairs()
    saveSoon()
  }

  function fitOptions(scene = state) {
    return {
      mode: scene.fitMode || 'contain',
      ...(scene.smart ? { smart: true, minTarget: scene.minTarget || 44 } : {}),
    }
  }
  for (const key of ['smartFit', 'minTarget'])
    $(key).onchange = () => {
      if (!$('minTarget').reportValidity() || !$('minTarget').value) {
        $('minTarget').value = state.minTarget || 44
        return
      }
      remember()
      state.smart = $('smartFit').checked
      state.minTarget = +$('minTarget').value
      invalidate()
      $('format').onchange()
      livePairs()
      saveSoon()
    }

  const inspector = sizeInspector({
    project: getProject,
    output,
    button,
    press,
    fitOptions,
    makePhone,
    diagram,
    livePairs,
    apply(patch) {
      remember()
      Object.assign(state, patch)
      sync()
    },
  })
  const { invalidate, stress } = inspector

  function jump(id) {
    const el = $(id)
    el.scrollIntoView({ block: 'start' })
    el.querySelector('button:not([disabled])')?.focus({ preventScroll: true })
  }
  function showLesson(on) {
    $('firstMove').hidden = !on
    $('showLesson').textContent = on ? 'Got it' : 'Show first steps'
    $('showLesson').setAttribute('aria-expanded', String(on))
  }
  const lessonKey = 'playroom-lab-first-steps'
  try { showLesson(localStorage.getItem(lessonKey) !== 'dismissed') } catch {}
  $('showLesson').onclick = () => {
    showLesson($('firstMove').hidden)
    try { localStorage.setItem(lessonKey, $('firstMove').hidden ? 'dismissed' : 'open') } catch {}
  }

  // Stick the actual canvas above the inspector. All edits still use the same
  // transformed board, pointer coordinates and undo history.
  const singleColumn = matchMedia('(max-width: 970px)')
  const bench = document.querySelector('.bench')
  function measurePin() {
    const root = document.documentElement.style
    root.setProperty('--jump-height', $('jump').offsetHeight + 'px')
    root.setProperty('--easel-height', (zoom ? 0 : $('easel').offsetHeight + 8) + 'px')
  }
  function pinView(enabled) {
    const active = enabled && singleColumn.matches
    if (active && zoom) $('zoom').click()
    bench.classList.toggle('pinned', active)
    $('pinView').setAttribute('aria-pressed', String(active))
    render()
    measurePin()
  }
  const pinObserver = new ResizeObserver(measurePin)
  pinObserver.observe($('jump'))
  pinObserver.observe($('easel'))
  singleColumn.addEventListener('change', () => pinView(false))
  addEventListener('resize', () => { if (bench.classList.contains('pinned')) queue() })
  $('pinView').onclick = () => pinView(!bench.classList.contains('pinned'))
  $('zoom').addEventListener('click', () => {
    if (zoom && bench.classList.contains('pinned')) pinView(false)
  })
  $('toEditor').onclick = () => {
    pinView(true)
    jump(visit ? 'visitor' : 'tabs')
  }
  $('toCanvas').onclick = () => {
    pinView(false)
    jump('easel')
  }
  $('starters').onclick = () => {
    if (visit) $('edit').click()
    document.querySelector('[data-tab=studio]').click()
    $('starter').focus()
    $('starter').scrollIntoView({ block: 'center' })
  }
  // Accept only supported values from a published recipe, never arbitrary markup or saved work.
  if (location.hash.startsWith('#orb?')) {
    const params = new URLSearchParams(location.hash.split('?')[1])
    const palette = params.get('palette'),
      material = params.get('style'),
      size = Number(params.get('size'))
    state = fresh('planet')
    if ([...$('palette').options].some((o) => o.value === palette)) state.palette = palette
    state.material = ['dots', 'wire', 'beads', 'railroad'].includes(material) ? material : 'dots'
    state.orbSize = [48, 56, 64, 72].includes(size) ? size : 48
    state.budget = 12
    state.links = [1, 2, 3].map((n) => ({ name: String(n), url: '#' }))
    how(state.wide, 'drawn')
    Object.assign(state.wide, {
      nodes: [
        [17, 60],
        [50, 32],
        [83, 60],
      ],
      ratio: 210,
      pen: true,
      protect: 0,
      links: state.links.map((_, i) => ({ ...newPosition(i), tilt: 0 })),
    })
    state.phone = { ...structuredClone(state.wide), ratio: 140 }
    tab = 'studio'
    message(
      'Orbit buttons loaded. Move a stop, then use Export to play the route. Assign links or actions to switch to navigation.'
    )
  }
  if (location.hash === '#radio') {
    state = fresh('radio')
    $('reserveTools').open = $('panelTools').open = $('cropTools').open = true
    message(
      'Play the radio in Export. On the canvas, select AM to move its socket or open Layers to move the lower row.'
    )
  }
  buildFields()
  sync()
  compare()
  new ResizeObserver(queue).observe($('easel'))
  document.fonts.ready.then(queue)
})()
