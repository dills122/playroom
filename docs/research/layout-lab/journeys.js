// Inspect a snapshot of the project without changing the editor's drawing or draft.
function installJourneys({ read, kinds, target, locked, editSign, trySign, verify }) {
  const dialog = document.createElement('dialog')
  dialog.id = 'journeys'
  dialog.setAttribute('aria-labelledby', 'journeyTitle')
  // Project data always goes through textContent, Option or the drawing engine.
  dialog.innerHTML = `
    <div class="journey-head">
      <svg viewBox="0 0 48 42" aria-hidden="true">
        <path d="M8 32 C8 11 40 31 40 10" fill="none" stroke="#fff2cd" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 7"/>
        <circle cx="8" cy="32" r="6" fill="#80f3de" stroke="#0a294e" stroke-width="3"/>
        <path d="M38 1 L41 7 L47 8 L42 13 L43 20 L37 16 L31 20 L32 13 L27 8 L34 7Z" fill="#ffd864" stroke="#0a294e" stroke-linejoin="round" stroke-width="2"/>
      </svg>
      <h2 id="journeyTitle">Journeys <span id="journeyName"></span></h2>
      <form method="dialog"><button autofocus>Close</button></form>
    </div>
    <nav class="journey-tools" aria-label="Journey tools">
      <button data-tool="routes">Connections</button>
      <button data-tool="compare">Compare</button>
      <button data-tool="code">Code</button>
      <button data-tool="check">Check export</button>
    </nav>
    <div class="journey-page">
      <div id="journeyChoices">
        <div id="journeyVariants" role="group" aria-label="Inspect a layout">
          <button data-layout="wide">Wide</button>
          <button data-layout="tall">Tall</button>
        </div>
        <label id="journeyFocus">Sign<select id="journeyPick"></select></label>
        <button id="journeyIssues"></button>
      </div>
      <section data-pane="routes" aria-label="Map of connections">
        <div>
          <div class="journey-labels"><span>Sign</span><span>Opens</span></div>
          <div id="journeyList"></div>
          <div id="journeyMenu"></div>
        </div>
        <div class="journey-detail">
          <div id="journeyScene"></div>
          <div id="journeySteps" aria-live="polite"></div>
          <div class="journey-buttons">
            <button id="journeyEdit" class="gold">Edit link</button>
            <button id="journeyTry">Try it</button>
            <button id="journeySource">View code</button>
          </div>
        </div>
      </section>
      <section data-pane="compare" aria-label="Compare layouts" hidden>
        <p id="journeyDiff" role="status"></p>
        <div id="journeyPair"></div>
        <label id="journeySlider"><span></span><input type="range" min="0" max="100" /><output></output></label>
        <p class="journey-note">Choose a sign in either drawing. Move the slider to test both layouts without changing your draft.</p>
      </section>
      <section data-pane="code" aria-label="Code for this sign" hidden>
        <label>Show<select id="journeyFile">
          <option value="layer">Sign in project.json</option>
          <option value="route">Destination in project.json</option>
          <option value="setup">Astro setup in src/scene.js</option>
        </select></label>
        <p id="journeyHint"></p>
        <pre id="journeySnippet" data-snippet="json" aria-label="Selected project code"></pre>
      </section>
      <section data-pane="check" aria-label="Check export" hidden>
        <div class="journey-checks">
          <div><h3>Journey checks</h3><div id="journeyFindings"></div></div>
          <div><h3>Export checks</h3>
            <p role="status" id="journeyResult"></p>
            <div id="journeyTests"></div>
            <button id="journeyRun" class="gold">Check again</button>
          </div>
        </div>
      </section>
    </div>`
  document.body.append(dialog)
  const $ = id => dialog.querySelector('#' + id)
  const tools = dialog.querySelectorAll('[data-tool]')
  const layouts = dialog.querySelectorAll('[data-layout]')
  const page = dialog.querySelector('.journey-page')
  const selected = () => layers[variant].find(layer => layer.key === key)
  const action = (v, k) => actions[v].find(a => a.key === k)
  const label = v => v === 'wide' ? 'Wide' : 'Tall'
  const dial = $('journeySlider').querySelector('input')
  const views = new Map()
  let project, variant, key, mode, pane, actions, warnings, layers, routes, frames
  let generation = 0, checked = false

  function node(tag, text, cls) {
    const el = document.createElement(tag)
    if (text != null) el.textContent = text
    if (cls) el.className = cls
    return el
  }

  function button(text, click) {
    const btn = node('button', text)
    btn.type = 'button'
    btn.onclick = click
    return btn
  }

  function stopViews() {
    for (const view of views.values()) view.destroy()
    views.clear()
  }

  function open(tool = 'routes') {
    const state = read()
    project = state.project
    variant = state.variant
    key = state.picked
    mode = state.mode
    generation++
    checked = false
    frames = project.tall ? ['wide', 'tall'] : ['wide']
    layers = {}
    for (const v of frames) layers[v] = project[v].layers.filter(target)
    actions = state.actions
    routes = new Map((project.destinations ?? []).map(d => [d.id, d]))
    routes.set('home', { id: 'home', title: 'Main drawing', kind: 'room' })
    warnings = state.warnings
    $('journeyName').textContent = project.title
    $('journeyFile').value = 'layer'
    $('journeyIssues').textContent = warnings.length
      ? warnings.length + (warnings.length === 1 ? ' issue' : ' issues') + ' ›'
      : actions.keys.length + (actions.keys.length === 1 ? ' discovery' : ' discoveries') + ' ›'
    $('journeyIssues').classList.toggle('warning', !!warnings.length)
    $('journeyIssues').title = 'Review journey and export checks'
    dialog.showModal()
    show(tool)
  }

  function show(tool) {
    stopViews()
    pane = tool
    for (const b of tools) b.setAttribute('aria-pressed', b.dataset.tool === pane)
    for (const section of dialog.querySelectorAll('[data-pane]')) section.hidden = section.dataset.pane !== pane
    $('journeyChoices').hidden = pane === 'check'
    $('journeyVariants').hidden = pane === 'compare' || frames.length === 1
    $('journeyFocus').hidden = pane === 'routes'
    if (pane === 'check') review()
    else {
      populate()
      if (pane === 'routes') connections()
      if (pane === 'compare') compare()
      reflect()
    }
    page.scrollTop = 0
  }

  function populate() {
    const signs = new Map()
    for (const v of pane === 'compare' ? frames : [variant])
      for (const l of layers[v]) if (!signs.has(l.key)) signs.set(l.key, l.label)
    if (!signs.has(key)) key = signs.keys().next().value
    const picker = $('journeyPick')
    picker.replaceChildren(...[...signs].map(([id, title]) => new Option(title, id)))
    picker.disabled = !signs.size
    if (!signs.size) picker.append(new Option('No signs yet'))
    for (const b of layouts) b.setAttribute('aria-pressed', b.dataset.layout === variant)
  }

  function reflect() {
    $('journeyPick').value = key || ''
    for (const [v, view] of views) view.select(action(v, key)?.key)
    if (pane === 'routes') describe()
    else if (pane === 'compare') compareSign()
    else if (pane === 'code') source()
  }

  function draw(outer, v) {
    const box = node('div', null, 'journey-picture')
    const board = node('div')
    board.style.maxWidth = (project[v].width / project[v].height * (pane === 'compare' ? 310 : 200)) + 'px'
    box.append(board)
    outer.append(box)
    views.set(v, Playroom.connected(board, project, {
      variant:v, mode:'presentation',
      activate(id) {
        key = id
        variant = v
        reflect()
      }
    }))
  }

  function destination(sign) {
    if (!sign) return 'Hidden'
    if (!sign.destination) return 'Select only'
    return routes.get(sign.destination)?.title || 'Missing link'
  }

  function connections() {
    const list = $('journeyList')
    list.replaceChildren()
    for (const l of layers[variant]) {
      const sign = action(variant, l.key)
      const route = routes.get(sign?.destination)
      const item = button(null, () => { key = l.key; reflect() })
      item.dataset.sign = l.key
      const path = node('span', null, 'journey-line')
      path.setAttribute('aria-hidden', 'true')
      const end = node('span', destination(sign))
      if (route) {
        const shared = actions[variant].filter(s => s.destination === route.id).length
        end.append(node('small', kinds[route.kind] + (shared > 1 ? ' · ' + shared + ' signs' : '')))
      }
      item.classList.toggle('unlinked', !route)
      item.append(node('span', l.label), path, end)
      list.append(item)
    }
    if (!layers[variant].length) list.append(node('p', 'Add a control or make a picture clickable to start a journey.'))
    const menu = $('journeyMenu')
    menu.replaceChildren()
    const linked = new Set(actions[variant].map(a => a.destination))
    for (const id of linked) if (routes.get(id)?.next) linked.add(routes.get(id).next)
    for (const d of routes.values()) {
      if (d.id === 'home' || linked.has(d.id)) continue
      if (!menu.childElementCount) menu.append(node('strong', 'Text menu only'))
      menu.append(button(d.title, () => trySign(variant, d.id)))
    }
    $('journeyScene').replaceChildren()
    draw($('journeyScene'), variant)
  }

  function describe() {
    const l = selected()
    const sign = action(variant, key)
    const route = routes.get(sign?.destination)
    for (const b of $('journeyList').children) {
      if (b.dataset.sign) b.setAttribute('aria-pressed', b.dataset.sign === key)
    }
    const steps = $('journeySteps')
    steps.replaceChildren(node('h3', l?.label || 'No clickable signs'))
    if (!l) steps.append(node('p', 'Use the Add menu in Layers to add a sign.'))
    else if (!sign) steps.append(node('p', 'Show the sign and any hidden parent layers first.'))
    else if (!sign.destination) steps.append(node('p', 'Pressing this sign selects it. Link it to a destination to open something.'))
    else if (!route) steps.append(node('p', 'The sign points to “' + sign.destination + '”. Choose an existing stop or create a new one.'))
    else {
      const path = node('ol')
      const visited = new Set()
      let stop = route
      while (stop && !visited.has(stop.id)) {
        visited.add(stop.id)
        const li = node('li')
        li.append(node('strong', stop.title), node('span', kinds[stop.kind]))
        if (stop.next) li.append(node('span', 'Next ↓'))
        path.append(li)
        stop = routes.get(stop.next)
      }
      steps.append(path)
      if (stop) steps.append(node('p', 'The next link returns to ' + stop.title + '. Home is always available.'))
      const same = actions[variant].filter(a => a.destination === route.id && a.key !== key)
      if (same.length) steps.append(node('p', 'Also opens from ' + same.map(a => a.label).join(', ') + '.'))
      if (sign.discovery) {
        const shared = same.some(a => a.discovery === sign.discovery)
        steps.append(node('p', 'Discovery “' + sign.discovery + '”' + (shared
          ? ' counts once across these signs.' : ' counts once on the first visit.')))
      }
    }
    $('journeyTry').disabled = !route
    $('journeyEdit').disabled = !l
    $('journeyEdit').textContent = !sign || locked(variant, l) ? 'Show in Layers' : route ? 'Edit link' : 'Link sign'
  }

  function compare() {
    const pair = $('journeyPair')
    pair.replaceChildren()
    for (const v of frames) {
      const panel = node('div', null, 'journey-detail')
      panel.dataset.frame = v
      panel.append(node('h3', label(v) + ' · ' + project[v].width + ' × ' + project[v].height))
      pair.append(panel)
      draw(panel, v)
      panel.append(node('p'), button('Edit link', () => jump(v, key)))
    }
    dial.value = project.value
    $('journeySlider').querySelector('span').textContent = project.parameter
    $('journeySlider').querySelector('output').textContent = project.value
  }

  function compareSign() {
    const a = action('wide', key)
    const b = action('tall', key)
    const diff = $('journeyDiff')
    diff.textContent = !project.tall ? 'This project uses one drawing at every size.'
      : !key ? 'Neither layout contains a sign.'
      : !a || !b ? 'The sign is missing or hidden in at least one layout.'
      : a.destination !== b.destination ? 'This sign opens different destinations.'
      : a.discovery !== b.discovery ? 'These layouts count different discoveries.'
      : a.label !== b.label ? 'These signs have different names but share the same action.'
      : 'The sign works the same way in both layouts.'
    for (const v of frames) {
      const panel = $('journeyPair').querySelector('[data-frame=' + v + ']')
      const sign = action(v, key)
      const layer = layers[v].find(l => l.key === key)
      const credit = sign?.discovery && sign.discovery !== sign.destination
      panel.querySelector('p').textContent = layer
        ? layer.label + ' → ' + destination(sign) + (credit ? ' · Discovery “' + sign.discovery + '”' : '')
        : 'Missing from this layout'
      const edit = panel.querySelector('button:not(.pr-hit)')
      edit.disabled = !layer
      edit.textContent = sign && !locked(v, layer) ? 'Edit ' + label(v) + ' link' : 'Show in Layers'
    }
  }

  function source() {
    const l = selected()
    const route = routes.get(l?.destination)
    const picker = $('journeyFile')
    picker.options[0].disabled = !l
    picker.options[1].disabled = !route || route.id === 'home'
    if (picker.selectedOptions[0].disabled) picker.value = l ? 'layer' : 'setup'
    const setup = picker.value === 'setup'
    const isSign = picker.value === 'layer'
    $('journeyHint').textContent = setup
      ? 'The exported Astro site runs this script in the browser. Keep project.json beside the src folder.'
      : isSign
        ? 'In project.json, find “' + l.key + '” under ' + variant + '.layers. ' + (l.destination
          ? 'Its destination points to an ID in the destinations list.'
          : 'Link this sign to a destination to add an action.')
        : 'In project.json, this entry belongs under destinations. All signs with the same destination ID open it.'
    const pre = $('journeySnippet')
    pre.dataset.snippet = setup ? 'javascript' : 'json'
    pre.textContent = setup ? astroSceneSource(mode) : JSON.stringify(isSign ? l : route, null, 2)
    pre.scrollTop = pre.scrollLeft = 0
  }

  function jump(v, id) {
    dialog.close()
    editSign(v, id)
  }

  function review() {
    const notes = $('journeyFindings')
    notes.replaceChildren()
    if (!warnings.length) notes.append(node('p', 'No connection issues found. Try the picture and text menu by keyboard.'))
    for (const {v, key:id, label:name, detail} of warnings) {
      if (id) notes.append(button(label(v) + ' · ' + name + ' → ' + detail, () => jump(v, id)))
      else notes.append(node('p', detail))
    }
    if (checked) return
    checked = true
    run()
  }

  async function run() {
    const token = generation
    const out = $('journeyTests')
    const status = $('journeyResult')
    const start = $('journeyRun')
    out.replaceChildren()
    start.disabled = true
    status.textContent = 'Checking the current drawing…'
    try {
      const report = await verify(project)
      if (generation !== token) return
      for (const check of report.checks) {
        const row = node('div', null, check.ok ? 'passed' : 'failed')
        row.append(node('strong', (check.ok ? 'Passed · ' : 'Check · ') + check.label), node('p', check.detail))
        out.append(row)
      }
      status.textContent = report.ok ? 'Export checks passed.' : 'Review the checks below before exporting.'
    } catch (err) {
      if (generation === token) status.textContent = 'Could not verify this project. ' + err.message
    } finally {
      if (generation === token) start.disabled = false
    }
  }

  for (const b of tools) b.onclick = () => show(b.dataset.tool)
  for (const b of layouts) b.onclick = () => { variant = b.dataset.layout; show(pane) }
  $('journeyPick').onchange = e => { key = e.target.value; reflect() }
  $('journeyTry').onclick = () => trySign(variant, action(variant, key).destination, key)
  $('journeyEdit').onclick = () => jump(variant, key)
  $('journeyIssues').onclick = () => { show('check'); tools[3].focus() }
  $('journeySource').onclick = () => { show('code'); tools[2].focus() }
  $('journeyFile').onchange = source
  $('journeyRun').onclick = run
  dial.oninput = () => {
    for (const view of views.values()) view.set(+dial.value)
    $('journeySlider').querySelector('output').textContent = dial.value
  }
  dialog.onclose = () => {
    generation++
    stopViews()
    $('journeySnippet').textContent = ''
  }
  return open
}
