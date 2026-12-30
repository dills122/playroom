;(() => {
  const el = id => document.getElementById(id)
  const root = document.querySelector('main')
  const style = document.createElement('style')
  style.textContent = pictureStyles
  document.head.append(style)
  const sample = {
    title: 'Lantern Cove', width: 900, height: 510, art: lanternCove,
    regions: [
      { id: 'r1', kind: 'target', label: 'Lighthouse', x: 10, y: 10, w: 16, h: 56,
        note: 'Three quick flashes, then a pause. The keeper is telling the little boat it’s safe to come home.' },
      { id: 'r2', kind: 'target', label: 'Balloon', x: 69, y: 7, w: 17, h: 43,
        note: 'From up here the boats look like little paper hats. Can you find the one with the red sail?' },
      { id: 'r3', kind: 'target', label: 'Sailboat', x: 50, y: 58, w: 20, h: 28,
        note: 'Our crew of two brought a compass, three apples and just enough wind to get back before dark.' },
      { id: 'r4', kind: 'protect', label: 'Setting sun', x: 44, y: 32, w: 16, h: 22 },
      { id: 'r5', kind: 'spot', label: 'Open water', x: 25, y: 85 },
    ],
  }
  const kinds = { target: 'Target', protect: 'Protected art', spot: 'Backup spot' }
  const instructions = {
    move: 'Drag a box to move it. Pull its corner to resize. Numbers show tab order.',
    target: 'Draw a box, give it a name and choose a note or another scene to open.',
    protect: 'Draw around an important detail to keep buttons clear of it.',
    spot: 'Tap a clear patch. Playroom can move a crowded Visit button here.',
  }
  const hints = {
    target: 'Earlier and Later change the order visitors reach places with Tab.',
    protect: 'Protected artwork stays clear of the Visit button. This box disappears in Try map.',
    spot: 'A Visit button can land here if it won’t fit beside a target. Earlier spots get tried first.',
  }
  const cap = (n, lo, hi) => Math.round(Math.min(hi, Math.max(lo, n)) * 10) / 10
  const fields = ['x','y','w','h']
  const group = kind => data.regions.filter(r => r.kind === kind)
  const region = id => data.regions.find(r => r.id === id)
  const handle = id => el('handles').querySelector('[data-id="' + id + '"]')
  let project = exampleJourney(structuredClone(sample))
  let data = project.scenes[0]
  let walk = pictureWalk(root, project, Playroom, showScene)
  let current = 'r1', place = 'r1', tool = 'move', previewing = false, controller, drag
  const undo = [], redo = []
  // Undo records copy each flat region. Reuse the immutable picture string so
  // fifty nudges of a 4 MB photo don't keep fifty copies of its data URL.
  const snapshot = () => ({
    project: { ...project, scenes: project.scenes.map(s =>
      ({ ...s, regions: s.regions.map(r => ({ ...r })) })) },
    scene: data.id, current, place,
  })
  const scene = id => project.scenes.find(s => s.id === id)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function restore(state) {
    project = state.project
    data = scene(state.scene)
    current = state.current
    place = state.place
    walk.reset()
    walk = pictureWalk(root, project, Playroom, showScene)
  }
  function showScene(next, key) {
    data = next
    current = place = key || group('target')[0].id
    tool = 'move'
    message('')
    draw()
  }
  function sceneOptions(id, chosen) {
    const choices = project.scenes.map((s, i) => new Option((i + 1) + ' · ' + s.title, s.id))
    if (id === 'to') {
      choices.find(o => o.value === data.id).disabled = true
      choices.unshift(new Option('Visitor note', ''))
      if (chosen && !scene(chosen)) choices.push(new Option('Missing scene · choose another', chosen))
    }
    el(id).replaceChildren(...choices)
    el(id).value = chosen || ''
  }
  function motion() {
    const still = project.effect === 'none' || reduced.matches
    el('motionHint').textContent = reduced.matches ?
      'Reduced motion is on. Visitors with this setting always switch instantly.' :
      'Visitors who prefer reduced motion switch scenes instantly.'
    el('rehearse').disabled = still
    el('duration').disabled = project.effect === 'none' || previewing
    el('timing').textContent = project.effect === 'none' ? 'Instant' : el('duration').value + ' ms'
  }
  reduced.addEventListener('change', motion)
  function routes() {
    const links = project.scenes.flatMap(s => s.regions.filter(r => r.to).map(r => ({ s, r })))
    el('routes').hidden = previewing || !links.length
    if (!el('routes').open || previewing) return
    el('routeList').replaceChildren(...links.map(({ s, r }) => {
      const li = document.createElement('li')
      const b = document.createElement('button')
      const dest = scene(r.to)
      b.type = 'button'
      b.classList.toggle('missing', !dest)
      b.textContent = s.title + ' · ' + r.label + ' → ' + (dest?.title ?? 'Missing scene')
      b.onclick = () => {
        showScene(s, r.id)
        el('to').focus()
      }
      li.append(b)
      return li
    }))
  }
  el('routes').ontoggle = routes
  function scenes() {
    el('scenes').hidden = el('sceneEdit').hidden = previewing
    if (!previewing) {
      shareBoxes(project, data)
      const shared = project.scenes.filter(s => s.layout === data.layout && s !== data)
      el('sharing').textContent = shared.length ?
        'Shares boxes, labels and order with ' + shared.map(s => s.title).join(', ') +
        '. Each variant has its own picture, notes and destinations.' :
        'A scene gets its own targets. A variant shares this layout but can have new art and destinations.'
      // Reuse buttons across edits. Blurring a title/input redraws the
      // inspector between pointerdown and click on a scene thumbnail.
      const film = el('film')
      while (film.children.length > project.scenes.length) film.lastChild.remove()
      project.scenes.forEach((s, i) => {
        let b = film.children[i]
        if (!b) {
          b = document.createElement('button')
          b.type = 'button'
          const image = new Image()
          image.alt = ''
          const label = document.createElement('span')
          label.append(document.createElement('small'), document.createTextNode(''))
          b.append(image, label)
          b.onclick = () => showScene(project.scenes[i])
          film.append(b)
        }
        b.dataset.scene = s.id
        b.setAttribute('aria-pressed', s === data)
        const [image, label] = b.children
        if (image.getAttribute('src') !== s.art) image.src = s.art
        label.lastChild.data = s.title
        label.firstChild.textContent = (i + 1) + (s.id === project.start ? ' · Start' : '')
      })
    }
    el('addScene').disabled = el('variant').disabled = project.scenes.length >= maxScenes
    el('deleteScene').disabled = project.scenes.length === 1
    sceneOptions('start', project.start)
    el('effect').value = project.effect
    el('duration').value = project.duration
    el('start').disabled = el('effect').disabled = previewing
    motion()
    const { missing, unreachable, count } = checkJourney(project)
    el('reach').textContent = count + ' of ' + project.scenes.length + ' reachable'
    const issues = [...missing, ...unreachable]
    el('journeyLink').classList.toggle('attention', !!issues.length)
    el('journeyLink').textContent = issues.length ?
      'Journey check · ' + issues.length + (issues.length === 1 ? ' issue ↓' : ' issues ↓') : 'Journey check ↓'
    list('issues', issues)
    routes()
  }
  function addScene(variant) {
    remember()
    // Never reconnect a dangling link by recycling the deleted scene's id.
    let n = 1
    while (project.scenes.some(s => s.id === 's' + n || s.layout === 's' + n ||
      s.regions.some(r => r.to === 's' + n))) n++
    const id = 's' + n
    const next = variant ?
      { ...data, id, title: data.title.slice(0,45) + ' · Variant ' + n, regions: data.regions.map(r => ({...r})) } :
      { ...data, id, layout: id, title:'Scene ' + n, regions: firstStop() }
    project.scenes.push(next)
    showScene(next)
    el('title').focus()
    el('title').select()
  }
  el('addScene').onclick = () => addScene(false)
  el('variant').onclick = () => addScene(true)
  el('deleteScene').onclick = () => {
    remember()
    project.scenes.splice(project.scenes.indexOf(data), 1)
    if (project.start === data.id) project.start = project.scenes[0].id
    showScene(scene(project.start))
    el('film').querySelector('[aria-pressed=true]').focus()
  }
  el('to').onchange = e => {
    remember()
    region(current).to = e.target.value || undefined
    draw()
  }
  for (const id of ['start','effect','duration']) el(id).onchange = e => {
    remember()
    project[id] = id === 'duration' ? Number(e.target.value) : e.target.value
    scenes()
  }
  el('duration').oninput = motion
  el('play').onclick = () => {
    walk.reset()
    previewing = true
    showScene(scene(project.start))
    el('mapTitle').focus()
  }
  el('follow').onclick = () => {
    const target = region(current)
    if (!scene(target.to)) return
    walk.reset()
    previewing = true
    showScene(data, target.id)
    el('mapTitle').focus()
    walk.go(data, target, '.read')
  }
  el('rehearse').onclick = () => {
    el('mat').scrollIntoView({ block:'center' })
    walk.preview()
  }
  el('replace').onclick = () => el('replacement').click()
  el('replacement').onchange = async e => {
    const file = e.target.files[0]
    if (!file) return
    const editing = data
    try {
      const image = await readPicture(file)
      if (data !== editing || previewing) return
      remember()
      Object.assign(data, image)
      message('')
      draw()
    } catch {
      message('Choose a PNG, JPEG or WebP up to 4 MB and 8192 px on each side.')
    } finally { e.target.value = '' }
  }

  function controls() {
    el('undo').disabled = !undo.length || previewing
    el('redo').disabled = !redo.length || previewing
  }
  function remember(old = snapshot()) {
    undo.push(old)
    if (undo.length > 50) undo.shift()
    redo.length = 0
    controls()
  }
  function history(from, to) {
    if (!from.length || previewing) return
    to.push(snapshot())
    restore(from.pop())
    tool = 'move'
    draw()
  }
  el('undo').onclick = () => history(undo, redo)
  el('redo').onclick = () => history(redo, undo)
  function message(text) {
    el('message').textContent = text
    el('message').hidden = !text
  }
  function setTool(value) {
    tool = value
    for (const node of el('tools').children) node.setAttribute('aria-pressed', node.dataset.tool === tool)
    el('instruction').textContent = previewing ?
      'Click a place to move its Visit button. When the picture gets crowded, use the menu.' : instructions[tool]
    el('center').hidden = previewing || tool === 'move'
    el('handles').classList.toggle('drawing', tool !== 'move')
  }
  el('tools').onclick = e => {
    const choice = e.target.closest('[data-tool]')?.dataset.tool
    if (choice) setTool(choice)
  }
  function labelFor(r) {
    return (r.kind === 'target' ? group(r.kind).indexOf(r) + 1 : kinds[r.kind]) + ' · ' + r.label
  }
  function showDimensions(r) {
    for (const field of fields) {
      const input = el(field)
      input.closest('label').hidden = r[field] == null
      input.value = r[field] ?? ''
    }
  }
  function inspect() {
    const r = region(current)
    el('regions').replaceChildren(...Object.keys(kinds).flatMap(kind =>
      group(kind).map(item => new Option(labelFor(item), item.id))))
    el('regions').value = current
    el('name').value = r.label
    el('action').hidden = r.kind !== 'target'
    el('follow').hidden = !scene(r.to)
    sceneOptions('to', r.to)
    el('story').hidden = el('destination').hidden = r.kind !== 'target' || !!r.to
    el('link').value = r.link || ''
    el('note').value = r.note ?? ''
    el('title').value = data.title
    el('roleInfo').textContent = hints[r.kind]
    const like = group(r.kind)
    el('earlier').disabled = like[0] === r
    el('later').disabled = like.at(-1) === r
    el('remove').disabled = r.kind === 'target' && like.length === 1
    el('order').classList.toggle('only', r.kind === 'protect')
    showDimensions(r)
  }
  function position(node, item) {
    Object.assign(node.style, {
      left: item.x + '%', top: item.y + '%',
      width: item.w ? item.w + '%' : '', height: item.h ? item.h + '%' : '',
    })
  }
  function overlay() {
    el('handles').replaceChildren(...data.regions.map(item => {
      const node = document.createElement('div')
      node.dataset.id = item.id
      node.dataset.kind = item.kind
      node.className = item.id === current ? 'selected' : ''
      const badge = document.createElement('span')
      badge.textContent = item.kind === 'target' ? group('target').indexOf(item) + 1 :
        item.kind === 'protect' ? '×' : '◆'
      node.append(badge)
      if (item.kind !== 'spot' && item.id === current) node.append(document.createElement('b'))
      position(node, item)
      return node
    }))
  }
  function list(id, lines) {
    el(id).hidden = !lines.length
    el(id).replaceChildren(...lines.map(text => {
      const li = document.createElement('li')
      li.textContent = text
      return li
    }))
  }
  function fit(report) {
    const warnings = report.fallbackReasons.map(({code, keys}) => {
      const [a, b] = keys.map(id => region(id)?.label)
      return ({
        'under-44px': a + ' is under 44 px. Enlarge the target or widen the frame.',
        overlap: a + ' overlaps ' + b + '. Move one of the targets.',
        obstructed: a + ' covers ' + b + '. Move this target away from the protected art.',
        outside: a + ' extends outside the picture.',
      })[code]
    })
    el('fit').textContent = warnings.length ? 'Use the text menu at this size.' :
      (report.controls.length === 1 ? 'The target fits' : 'All ' + report.controls.length + ' targets fit') + ' at this size.'
    el('fit').classList.toggle('attention', !!warnings.length)
    list('warnings', warnings)
  }
  function placement({ name, attempts, key }) {
    const where = id => id === 'follow' ? 'Beside the target' : region(id)?.label
    const destination = name === 'detached' ? 'Text menu only' : where(name) || 'Measuring…'
    el('placement').textContent = 'Visit ' + region(key)?.label + ' · ' + destination
    list('attempts', attempts.map(attempt => {
      const object = region(attempt.blocker)?.label
      const reason = {
        clear: 'Clear', outside: 'Beyond the edge', center: 'Covers ' + object + '’s center',
        obstacle: 'Covers protected art (' + object + ')', target: 'Touches ' + object,
      }
      return where(attempt.name) + ' · ' + reason[attempt.reason]
    }))
  }
  function board() {
    controller = mountPicture(root, data, Playroom, {
      visit: (here, target, focus) => {
        if (!scene(target.to)) return message('Missing scene. Choose Edit map and change Opens for ' + target.label + '.')
        walk.go(here, target, focus)
      },
      key: place, choose: key => { place = key }, change: fit, placement,
    })
  }
  function size() {
    const width = Number(el('width').value) || el('mat').clientWidth - 24
    const zoom = previewing ? 1 : Number(el('zoom').value) / 100
    const text = el('text').value
    el('paper').style.width = width * zoom + 'px'
    el('paper').style.aspectRatio = data.width + ' / ' + data.height
    const cove = root.querySelector('.cove')
    cove.style.width = width + 'px'
    cove.style.setProperty('--magnify', zoom)
    root.style.setProperty('--reading', text / 100 + 'rem')
    el('size').textContent = width + ' × ' + Math.round(width * data.height / data.width) + ' px'
    el('magnification').textContent = zoom * 100 + '%'
    el('textSize').textContent = text + '%'
    controller?.refresh()
  }
  function draw() {
    scenes()
    el('mapTitle').textContent = data.title
    el('handles').hidden = previewing
    el('tools').hidden = previewing
    el('viewing').hidden = !previewing || !root.querySelector('.back').hidden
    el('inspect').hidden = previewing
    el('directory').hidden = !previewing
    el('title').disabled = previewing
    el('zoom').disabled = previewing
    root.querySelector('.cove').inert = !previewing
    root.classList.toggle('trying', previewing)
    el('try').textContent = previewing ? '✎ Edit map' : '▶ Try map'
    el('try').setAttribute('aria-pressed', previewing)
    setTool(tool)
    inspect()
    overlay()
    controls()
    controller?.destroy()
    controller = null
    size()
    board()
  }
  for (const key of ['width','zoom','text']) el(key).oninput = size
  // Writing the picture height inside the observed desk would resize the desk
  // again in the same delivery. Only a change in available width matters.
  let frame
  new ResizeObserver(() => {
    if (el('width').value !== '0') return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      if (root.querySelector('.cove').clientWidth !== el('mat').clientWidth - 24) size()
    })
  }).observe(el('mat'))
  el('try').onclick = () => {
    walk.reset()
    message('')
    previewing = !previewing
    if (!previewing) current = place
    tool = 'move'
    draw()
  }
  el('regions').onchange = e => {
    current = e.target.value
    if (region(current).kind === 'target') place = current
    tool = 'move'
    draw()
  }
  // Only ordinary web links are accepted in an imported map or a note.
  function pageLink(value) {
    if (typeof value !== 'string' || value.length > 512) throw Error()
    if (!value) return ''
    const url = new URL(value, 'https://example.org/map/')
    if (url.protocol !== 'https:' || /^[\\/]{2}/.test(value) || /[\x00-\x20\\]/.test(value)) throw Error()
    return value
  }
  el('link').onchange = () => {
    const input = el('link')
    try {
      const link = pageLink(input.value.trim())
      remember()
      region(current).link = link
      draw()
      message('')
    } catch {
      input.value = region(current).link || ''
      message('Use a relative path or an HTTPS address without spaces. The previous link is unchanged.')
    }
  }
  for (const key of ['name','title','note', ...fields]) {
    const input = el(key)
    input.onchange = () => {
      const r = region(current)
      if (!input.value.trim()) return inspect()
      remember()
      const n = Number(input.value)
      if (key === 'title') data.title = input.value.trim()
      else if (key === 'name') r.label = input.value.trim()
      else if (key === 'note') r.note = input.value.trim()
      else if (key === 'x' || key === 'y') r[key] = cap(n, 0, 100 - (r[key === 'x' ? 'w' : 'h'] || 0))
      else r[key] = cap(n, 2, 100 - r[key === 'w' ? 'x' : 'y'])
      draw()
    }
  }
  function shift(step) {
    const items = data.regions
    const r = region(current)
    const like = group(r.kind)
    const a = items.indexOf(r), b = items.indexOf(like[like.indexOf(r) + step])
    if (b < 0) return
    remember()
    ;[items[a], items[b]] = [items[b], items[a]]
    draw()
  }
  el('earlier').onclick = () => shift(-1)
  el('later').onclick = () => shift(1)
  el('remove').onclick = () => {
    remember()
    data.regions.splice(data.regions.indexOf(region(current)), 1)
    if (place === current) place = group('target')[0].id
    current = place
    draw()
  }

  function add(x, y) {
    if (data.regions.length >= 100) {
      message('A picture map holds up to 100 regions. Remove a region first.')
      return
    }
    let n = 1
    while (region('r' + n)) n++
    current = 'r' + n
    const r = { id: current, kind: tool, label: kinds[tool] + ' ' + (group(tool).length + 1), x, y }
    if (tool !== 'spot') Object.assign(r, { w: 16, h: 24, x: cap(x - 8, 0, 84), y: cap(y - 12, 0, 76) })
    if (tool === 'target') {
      place = current
      r.note = 'Write a note about this place.'
    }
    data.regions.push(r)
    return r
  }
  el('center').onclick = () => {
    const old = snapshot()
    if (add(50, 50)) {
      remember(old)
      tool = 'move'
      draw()
      el('name').select()
    }
  }
  const canvas = el('handles')
  function point(e) {
    const rect = canvas.getBoundingClientRect()
    return { x: cap(100 * (e.clientX - rect.left) / rect.width, 0, 100),
      y: cap(100 * (e.clientY - rect.top) / rect.height, 0, 100) }
  }
  canvas.onpointerdown = e => {
    if (drag || !e.isPrimary || e.button !== 0) return
    const start = point(e)
    const old = snapshot()
    let op = 'draw'
    if (tool === 'move') {
      const node = e.target.closest('[data-id]')
      if (!node) return
      current = node.dataset.id
      if (region(current).kind === 'target') place = current
      op = e.target.tagName === 'B' ? 'resize' : 'move'
    } else if (!add(start.x, start.y)) return
    canvas.setPointerCapture(e.pointerId)
    drag = { pointer: e.pointerId, start, old, base: { ...region(current) }, op }
    inspect()
    overlay()
  }
  canvas.onpointermove = e => {
    if (e.pointerId !== drag?.pointer) return
    const now = point(e)
    const { start, base, op } = drag
    const dx = now.x - start.x, dy = now.y - start.y
    const r = region(current)
    if (op === 'resize') {
      r.w = cap(base.w + dx, 2, 100 - r.x)
      r.h = cap(base.h + dy, 2, 100 - r.y)
    } else if (op === 'move' || r.kind === 'spot') {
      r.x = cap(base.x + dx, 0, 100 - (r.w || 0))
      r.y = cap(base.y + dy, 0, 100 - (r.h || 0))
    } else if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
      r.x = cap(Math.min(start.x, now.x), 0, 98)
      r.y = cap(Math.min(start.y, now.y), 0, 98)
      r.w = cap(Math.abs(dx), 2, 100 - r.x)
      r.h = cap(Math.abs(dy), 2, 100 - r.y)
    }
    position(handle(current), r)
    showDimensions(r)
  }
  function finish(cancel) {
    if (!drag) return
    const { op, pointer, old, base } = drag
    drag = null
    if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer)
    if (cancel) restore(old)
    else if (op === 'draw' || fields.some(k => region(current)[k] !== base[k])) remember(old)
    tool = 'move'
    draw()
  }
  canvas.onpointerup = e => { if (e.pointerId === drag?.pointer) finish(false) }
  canvas.onlostpointercapture = e => { if (e.pointerId === drag?.pointer) finish(true) }
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      finish(true)
      setTool('move')
    }
  })

  // Rebuild from known fields only. Saved projects contain no HTML or executable URLs.
  async function readArt(src) {
    if (typeof src !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/]+=*$/i.test(src)) throw Error()
    const image = new Image()
    image.src = src
    await image.decode()
    const width = image.naturalWidth, height = image.naturalHeight
    if (!width || !height || width > 8192 || height > 8192) throw Error()
    return { art: src, width, height }
  }
  function cleanText(s, max) {
    if (typeof s !== 'string' || !s.trim() || s.length > max) throw Error()
    return s.trim()
  }
  const heading = file => file.name.replace(/\.[^.]+$/, '').trim().slice(0, 60) || 'My picture map'
  async function readFile(file) {
    if (/\.json$/i.test(file.name)) {
      // Twelve unique 4 MB pictures in base64, plus all notes and boxes.
      if (file.size > 75_000_000) throw Error()
      return unpackJourney(JSON.parse(await file.text()), { readArt, cleanText, pageLink, kinds })
    }
    const picture = await readPicture(file)
    return { project: singleScene({ title: heading(file), ...picture, regions: firstStop() }) }
  }
  async function readPicture(file) {
    if (file.size > 4_000_000 || !['image/png','image/jpeg','image/webp'].includes(file.type)) throw Error()
    const src = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = reject
      reader.onload = () => resolve(reader.result)
      reader.readAsDataURL(file)
    })
    return readArt(src)
  }
  function firstStop() {
    return [{ id: 'r1', kind: 'target', x: 40, y: 36, w: 20, h: 28,
      label: 'First stop', note: 'Write a note about this place.' }]
  }
  function load({ project, active = project.start }) {
    remember()
    restore({ project, scene: active })
    current = place = group('target')[0].id
    previewing = false
    tool = 'move'
    el('zoom').value = el('text').value = 100
    el('width').value = 0
    message('')
    draw()
  }
  el('open').onclick = () => el('upload').click()
  el('reset').onclick = () => load({ project: exampleJourney(structuredClone(sample)) })
  el('upload').onchange = async e => {
    const file = e.target.files[0]
    if (!file) return
    el('open').disabled = true
    try {
      load(await readFile(file))
    } catch {
      message('Choose a saved picture map or a PNG, JPEG or WebP up to 4 MB and 8192 px on each side.')
    } finally {
      e.target.value = ''
      el('open').disabled = false
    }
  }
  if (location.protocol === 'file:') {
    el('html').disabled = true
    el('offlineHint').textContent = 'Open the lab from a local server to bundle the Playroom files.'
  }
  el('export').onclick = () => {
    const { missing, unreachable } = checkJourney(project)
    el('rights').hidden = !project.scenes.some(s => Object.values(mapArt).includes(s.art))
    el('html').disabled = missing.length > 0 || location.protocol === 'file:'
    el('astro').disabled = missing.length > 0
    el('exportCheck').hidden = !missing.length && !unreachable.length
    el('exportCheck').textContent = missing.length ?
      'Repair the missing destinations in Journey check before exporting a page. You can still save this project.' :
      'Some scenes cannot be reached from the start. See Journey check before sharing.'
    el('saved').textContent = ''
    el('save').showModal()
  }
  async function download(format) {
    el(format).disabled = true
    const state = snapshot()
    try {
      el('saved').textContent = 'Preparing ' + format.toUpperCase() + '…'
      const assets = format === 'html' ? await standaloneAssets() : ''
      const content = format === 'json' ? JSON.stringify(
        packJourney(state.project, state.scene), null, 2) : picturePage(state.project, format === 'astro', assets)
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([content], { type: 'application/octet-stream' }))
      a.download = 'map.' + format
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 8000)
      el('saved').textContent = 'Prepared ' + a.download + '.'
    } catch {
      el('saved').textContent = 'Could not bundle the Playroom files. Check your connection and try again.'
    } finally {
      el(format).disabled = false
    }
  }
  for (const id of ['html','astro','json']) el(id).onclick = () => download(id)
  draw()
})()
