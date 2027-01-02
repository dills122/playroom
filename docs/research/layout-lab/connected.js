'use strict'
;(() => {
  const $ = (id) => document.getElementById(id)
  const illustrated = illustratedStarters(JSON.parse(text('starters/bubble-bay/bubble-bay.json')))
  const starters = { ...globalThis.PlayroomStarters }
  const kinds = { room: 'Room', dialog: 'Pop-up window', activity: 'Notice panel', link: 'Web page' }
  const {
    connected,
    resolveConnected,
    validateConnected,
    inspectRange,
    findFreeSpace,
    auditFrames,
    copyLayerFields,
    validateDestinations,
    screenToScene,
    moveLayer,
  } = Playroom
  const svgNS = 'http://www.w3.org/2000/svg'
  const history = [],
    future = [],
    drafts = new Map()
  const sizes = [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1366, 768],
  ]
  const icons = { control: '◉', art: '▧', connector: '↗', group: '⊞', track: '◌', joint: '◆' }
  let project,
    key,
    variant = 'wide',
    picked,
    controller,
    animation,
    drag
  const frame = () => project[variant]
  const layers = () => frame().layers
  const find = (k) => layers().find((l) => l.key === k)
  const layer = () => find(picked)
  const resolved = (k) => controller.report.layers.find((l) => l.key === k)
  const message = (t) => ($('hint').textContent = t)
  const pressed = (el, on) => el.setAttribute('aria-pressed', String(on))
  const label = (l) => l.label + (l.hidden ? ' · hidden' : '')
  const isLocked = (l) => l.locked || !!(l.parent && isLocked(find(l.parent)))
  const target = (l) => l.type === 'control' || (l.type === 'art' && l.interactive)
  const initial = () => layers().find((l) => target(l) && !l.hidden)?.key || layers()[0]?.key
  function el(tag, text, cls) {
    const e = document.createElement(tag)
    if (text != null) e.textContent = text
    if (cls) e.className = cls
    return e
  }
  function button(text, action, title) {
    const b = el('button', text)
    b.type = 'button'
    b.onclick = action
    if (title) {
      b.title = title
      b.setAttribute('aria-label', title)
    }
    return b
  }
  // A starter owns one local recovery slot. Opening a link or an imported file
  // cannot replace a different drawing without an explicit choice.
  const draftKey = () => 'playroom.wireframe.v1.' + key
  const unsaved = new Set()
  let session, incoming, linkState
  const reserved = ['drawing', 'home', 'project', 'destination', 'licenses', 'map']
  function validateSite(next) {
    validateConnected(next)
    const routes = validateDestinations(next.destinations ?? [], reserved)
    if (routes.some((r) => r.next && reserved.includes(r.next) && r.next !== 'home'))
      throw Error('Choose a room, window, panel or page as your next stop.')
    return next
  }
  function readDraft(raw) {
    if (raw === null) return null
    const d = JSON.parse(raw)
    if (
      d.version !== 1 ||
      !['wide', 'tall'].includes(d.variant) ||
      !d.project?.[d.variant] ||
      typeof d.source !== 'string'
    )
      throw Error('Invalid draft')
    validateSite(d.project)
    return d
  }
  function readSession() {
    const entry = { raw: null }
    try {
      entry.raw = localStorage.getItem(draftKey())
      entry.saved = readDraft(entry.raw)
    } catch {
      if (entry.raw !== null) entry.damaged = true
      else entry.disabled = true
    }
    return entry
  }
  function status(text) {
    $('saveStatus').textContent = text
    $('saveStatus').classList.toggle(
      'warn',
      !!(unsaved.has(key) || session.damaged || session.disabled)
    )
  }
  function rehearsalBadge() {
    const kept = !session.preview && validRehearsal(session.saved?.rehearsal)
    $('rehearse').toggleAttribute('data-kept', !!kept)
    $('rehearse').title = kept ? 'Open the saved rehearsal' : 'Record a visit'
  }
  // The take shares the draft's one atomic write and its stale-tab check. It
  // never goes into project JSON, either site export or the undo history.
  function record(rehearsal = session.saved?.rehearsal, takeOnly = false) {
    if (!takeOnly) unsaved.add(key)
    if (session.preview || session.damaged) {
      if (!takeOnly) status('Unsaved · choose Drafts or Export')
      return 'This draft is protected. Use Drafts in the editor to save your drawing first.'
    }
    try {
      if (localStorage.getItem(draftKey()) !== session.raw) {
        session.preview = true
        rehearsalBadge()
        status('Draft changed elsewhere · choose Drafts')
        return 'This draft changed in another tab. Use Drafts to review it before saving.'
      }
      const saved = { version: 1, ...snapshot(), source: session.source }
      if (rehearsal) saved.rehearsal = structuredClone(rehearsal)
      const raw = JSON.stringify(saved)
      localStorage.setItem(draftKey(), raw)
      Object.assign(session, { saved, raw, disabled: false })
      unsaved.delete(key)
      rehearsalBadge()
      status('Saved on this device')
    } catch {
      session.disabled = true
      status('Could not save · export a copy')
      return 'Could not save on this device. Keep the window open or download your test.'
    }
  }
  // Reload can skip the focused input's change event. Commit through the
  // same validation and draft-conflict checks as an ordinary field change.
  let pendingField
  function editingField(event) {
    pendingField = event.target
    if (!session.preview && !session.damaged && !session.disabled)
      status('Editing · changes pending')
  }
  function commitPendingField() {
    if (pendingField?.isConnected) pendingField.dispatchEvent(new Event('change'))
    pendingField = null
  }
  addEventListener('pagehide', commitPendingField)
  addEventListener('beforeunload', (e) => {
    commitPendingField()
    if (unsaved.size) {
      e.preventDefault()
      e.returnValue = true
    }
  })
  function useDrawing(state, preview = false) {
    ;({ project, variant, picked } = structuredClone(state))
    session.source = state.source || ''
    session.preview = preview
    rehearsalBadge()
    if (!find(picked)) picked = initial()
    syncSize()
    history.length = future.length = 0
    render()
  }
  function fresh() {
    const variant = innerWidth < 600 ? 'tall' : 'wide'
    return { project: structuredClone(starters[key]), variant }
  }
  function describeDraft() {
    if (session.damaged) status('Unreadable draft · choose Drafts')
    else if (unsaved.has(key)) status('Unsaved · choose Drafts or Export')
    else if (session.disabled) status('Storage unavailable · export a copy')
    else if (session.preview) status('Preview · draft protected')
    else if (session.saved) status('Draft restored on this device')
    else status('Local draft · no changes yet')
  }
  function chooseStarter(hash) {
    if ($('rehearsal').open) $('rehearsalClose').click()
    commitPendingField()
    if (project) {
      stop()
      Object.assign(session, { current: snapshot(), undo: history.slice(), redo: future.slice() })
    }
    if ($('draftBox').open) $('draftBox').close()
    const [id, query] = hash.split('?')
    key = Object.hasOwn(starters, id) ? id : 'orbit'
    session = drafts.get(key) || readSession()
    drafts.set(key, session)
    const options = new URLSearchParams(query)
    incoming = fresh()
    if (key === 'orbit' && options.get('rooms') === '1') {
      // Only the linked variation has content. Existing drafts stay protected.
      const stops = [
        ['Launch pad', 'Look for the little star between the moons. Ready for your first mission?'],
        ['Moon lab', 'A tiny rock floats past the window. Sketch it on a piece of paper.'],
        [
          'Radio room',
          'Mission control is listening. Try tapping out a message in dots and dashes.',
        ],
        ['Photo booth', 'Make a face for the telescope. Draw what someone on Mars would see.'],
        ['Space mail', 'Write a postcard to your future self. What did you see on the Moon?'],
        ['Star studio', 'Connect five stars to draw a new constellation. What would you call it?'],
        ['Flight club', 'You made it! Choose a call sign and design a badge.'],
        [
          'Ship log',
          'Your first trip is complete. Edit these rooms in Link rooms to tell your own story.',
        ],
      ]
      incoming.project.destinations = stops.map(([title, text], i) => ({
        kind: 'room',
        id: 'stop-' + i,
        title,
        text,
        ...(i < stops.length - 1 ? { next: 'stop-' + (i + 1) } : {}),
      }))
      for (const f of [incoming.project.wide, incoming.project.tall])
        for (const layer of f.layers) {
          const stop = incoming.project.destinations[Number(layer.key.match(/^planet(\d+)$/)?.[1])]
          if (!stop) continue
          if (layer.caption === layer.label) layer.caption = stop.title
          if (layer.captionX > layer.width / 2) {
            // These signs have a small icon inside the left third.
            layer.captionX = layer.width * 0.64
            layer.fontSize = Math.min(layer.fontSize, (layer.width * 1.04) / stop.title.length)
          }
          layer.label = stop.title
          layer.destination = stop.id
        }
    }
    if (['wide', 'tall'].includes(options.get('variant'))) incoming.variant = options.get('variant')
    if (/^(100|[0-9]{1,2})$/.test(options.get('value')))
      incoming.project.value = Number(options.get('value'))
    const selected = options.get('selected')
    if (
      selected &&
      incoming.project[incoming.variant].layers.some((l) => target(l) && l.key === selected)
    ) {
      incoming.picked = selected
      incoming.project.selected = selected
    }
    incoming.source = query || ''
    linkState = incoming.source
    const conflict =
      !!query &&
      (session.saved || unsaved.has(key)) &&
      incoming.source !== (session.source ?? session.saved?.source)
    if (session.current && (!query || session.saved || unsaved.has(key))) {
      useDrawing({ ...session.current, source: session.source }, session.preview)
      history.push(...session.undo)
      future.push(...session.redo)
      $('undo').disabled = !history.length
      $('redo').disabled = !future.length
    } else useDrawing(session.saved || incoming)
    describeDraft()
    const rail = $('starterRail')
    for (const b of rail.querySelectorAll('.starter')) pressed(b, b.dataset.key === key)
    const chosen = rail.querySelector('[aria-pressed="true"]')
    rail.scrollLeft = chosen.offsetLeft - rail.clientWidth / 2 + chosen.clientWidth / 2
    message('Select a sign to link it. Try Visitor preview to follow its link.')
    if (conflict) manageDraft(true)
  }
  function manageDraft(conflict = false) {
    const disk = readSession()
    if (!disk.disabled && disk.raw !== session.raw) {
      session.preview = true
      session.saved = disk.saved
      session.damaged = disk.damaged
      session.raw = disk.raw
      rehearsalBadge()
    }
    $('draftTitle').textContent = starters[key].title + ' · draft'
    $('draftInfo').textContent = session.damaged
      ? 'The saved draft is damaged. It will stay untouched until you discard or replace it.'
      : conflict
      ? 'You have edits for this starter. Keep your current work or open the linked variation as a preview.'
      : session.saved
      ? 'A local draft is available. Export a copy before clearing browser data.'
      : 'No saved draft yet. Make an edit to save it locally, or export a copy.'
    $('restore').hidden = !session.saved
    $('incoming').hidden = !linkState
    $('discard').hidden = session.raw === null && !unsaved.has(key)
    $('replace').hidden = !session.preview && !session.damaged && !session.disabled
    $('draftBox').showModal()
  }
  $('drafts').onclick = () => manageDraft()
  const leaveUnsaved = () =>
    !unsaved.has(key) || confirm('Leave your unsaved changes behind? Export first to keep them.')
  function swap(state, preview) {
    if (!leaveUnsaved()) return
    unsaved.delete(key)
    $('draftBox').close()
    useDrawing(state, preview)
    describeDraft()
  }
  $('restore').onclick = () => swap(session.saved, false)
  $('incoming').onclick = () => swap(incoming, session.raw !== null)
  $('original').onclick = () => swap(fresh(), session.raw !== null)
  $('draftExport').onclick = () => {
    $('draftBox').close()
    $('save').click()
  }
  $('discard').onclick = () => {
    if (!confirm('Discard this draft, its rehearsal and all unsaved changes? This cannot be undone.')) return
    try {
      if (session.raw !== null) {
        if (localStorage.getItem(draftKey()) !== session.raw) return manageDraft()
        localStorage.removeItem(draftKey())
      }
      unsaved.delete(key)
      session = readSession()
      drafts.set(key, session)
      window.history.replaceState(null, '', '#' + key)
      linkState = ''
      swap(fresh(), false)
    } catch {
      $('draftInfo').textContent = 'Could not clear local storage. Export your project to keep it.'
    }
  }
  $('replace').onclick = () => {
    if (session.raw !== null && !confirm('Replace the saved draft and its rehearsal with your current drawing?'))
      return
    session.preview = session.damaged = false
    record(null)
    $('draftBox').close()
  }
  for (const [id, entry] of Object.entries(illustrated)) starters[id] = entry.project
  for (const [id, p] of Object.entries(starters)) {
    const b = button(p.title, () => {
      if (key !== id) location.hash = id
    })
    b.className = 'starter'
    b.dataset.key = id
    const img = new Image()
    img.src = illustrated[id]?.icon || '../../../wireframes/thumbs/' + id + '.webp'
    img.alt = ''
    b.prepend(img)
    $(illustrated[id] ? 'illustrations' : 'starters').append(b)
  }
  const snapshot = () => ({ project: structuredClone(project), picked, variant })
  function remember(before) {
    history.push(before)
    if (history.length > 50) history.shift()
    future.length = 0
  }
  function edit(fn, { keepFields = false } = {}) {
    stop()
    const before = snapshot()
    try {
      fn()
      validateSite(project)
      if (new Blob([JSON.stringify(project, null, 2)]).size > 8000000)
        throw Error('Keep the drawing under 8 MB. Try a smaller picture.')
      remember(before)
      render(keepFields)
      record()
    } catch (e) {
      ;({ project, picked, variant } = before)
      render()
      message(e.message)
    }
  }
  function travel(from, to) {
    if (!from.length) return
    stop()
    to.push(snapshot())
    ;({ project, picked, variant } = from.pop())
    syncSize()
    render()
    record()
  }
  $('undo').onclick = () => travel(history, future)
  $('redo').onclick = () => travel(future, history)
  addEventListener('keydown', (e) => {
    if (
      (e.metaKey || e.ctrlKey) &&
      e.key.toLowerCase() === 'z' &&
      !e.target.matches('input,textarea') &&
      !e.target.closest('dialog')
    ) {
      e.preventDefault()
      $(e.shiftKey ? 'redo' : 'undo').click()
    }
  })
  function pick(k, scroll = false) {
    if (!find(k)) return
    picked = k
    drawTree()
    inspector()
    guides()
    if (scroll) {
      const b = $('stack').querySelector('button:first-child[aria-pressed=true]')
      if (b) $('stack').scrollTop = b.offsetTop - $('stack').offsetTop - $('stack').clientHeight / 2
    }
  }
  const marks = {
    eye: '<path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/>',
    unlock:
      '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0m-4 14v-3"/>',
  }
  function mark(b, path, active) {
    b.innerHTML =
      '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      path +
      '</svg>'
    pressed(b, !!active)
  }
  $('stack').onkeydown = (e) => {
    if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
    const row = e.target.closest('.layer')
    if (!row) return
    e.preventDefault()
    const next =
      e.key === 'Home'
        ? row.parentElement.firstElementChild
        : e.key === 'End'
        ? row.parentElement.lastElementChild
        : e.key === 'ArrowUp'
        ? row.previousElementSibling
        : row.nextElementSibling
    if (next) {
      next.firstElementChild.focus()
      pick(next.dataset.key)
    }
  }
  for (const b of document.querySelectorAll('[data-jump]')) {
    b.onclick = () => {
      const panel = $(b.dataset.jump)
      const first = panel.querySelector(
        '.pr-hit[aria-pressed="true"], #stack button:first-child[aria-pressed="true"], #fields input:enabled, #stress'
      )
      const control =
        first ||
        panel.querySelector('.pr-hit') ||
        panel.querySelector('button:enabled,select:enabled')
      control?.focus({ preventScroll: true })
      panel.scrollIntoView({ block: 'nearest' })
      control?.scrollIntoView({ block: 'nearest' })
    }
  }
  $('board').onkeydown = (e) => {
    const k = e.target.dataset.key
    const delta = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[
      e.key
    ]
    if (!k || !delta || e.altKey || e.metaKey || e.ctrlKey) return
    e.preventDefault()
    if (isLocked(find(k))) return message('Unlock this layer to move it.')
    picked = k
    const step = e.shiftKey ? 10 : 1
    edit(() =>
      Object.assign(layer(), moveLayer(layer(), resolved(k), delta[0] * step, delta[1] * step))
    )
    message(layer().label + ' moved. Undo to go back.')
  }
  function drawTree() {
    const active = document.activeElement
    const restore = active.closest('#stack .layer')?.dataset.key
    const pos = restore ? [...active.parentNode.children].indexOf(active) : 0
    $('stack').replaceChildren()
    function children(parent, depth) {
      for (const l of layers().filter((n) => (n.parent || '') === parent)) {
        const row = el('div', null, 'layer')
        row.dataset.key = l.key
        row.style.paddingLeft = Math.min(depth, 3) * 11 + 'px'
        const b = button('', () => pick(l.key), label(l))
        pressed(b, l.key === picked)
        b.append(el('b', icons[l.type]), el('span', l.label))
        if (l.hidden) b.className = 'dim'
        const hide = button(
          '',
          () => edit(() => (l.hidden = !l.hidden)),
          (l.hidden ? 'Show ' : 'Hide ') + l.label
        )
        const lock = button(
          '',
          () => edit(() => (l.locked = !l.locked)),
          (l.locked ? 'Unlock ' : 'Lock ') + l.label
        )
        mark(hide, marks.eye + (l.hidden ? '<path d="M2 2L22 22"/>' : ''), l.hidden)
        mark(lock, l.locked ? marks.lock : marks.unlock, l.locked)
        hide.disabled = !!isLocked(l)
        for (const control of [b, hide, lock]) control.tabIndex = l.key === picked ? 0 : -1
        row.append(b, hide, lock)
        $('stack').append(row)
        if (l.type === 'group') children(l.key, depth + 1)
      }
    }
    children('', 0)
    if (restore)
      $('stack')
        .querySelector('[data-key="' + restore + '"]')
        ?.children[pos]?.focus({ preventScroll: true })
    const l = layer(),
      off = !l || isLocked(l)
    for (const id of ['copy', 'remove', 'up', 'down']) $(id).disabled = !!off
    if (l) {
      $('copy').disabled = off || ['group', 'track'].includes(l.type)
      $('up').disabled = off || !neighbor(-1)
      $('down').disabled = off || !neighbor(1)
      $('remove').disabled =
        off || layers().some((n) => [n.parent, n.track, n.from, n.to].includes(l.key))
    }
  }
  function neighbor(dir) {
    const siblings = layers().filter((l) => l.parent === layer().parent)
    return siblings[siblings.indexOf(layer()) + dir]
  }
  function move(dir) {
    edit(() => {
      const list = layers(),
        i = list.indexOf(layer()),
        j = list.indexOf(neighbor(dir))
      ;[list[i], list[j]] = [list[j], list[i]]
    })
  }
  $('up').onclick = () => move(-1)
  $('down').onclick = () => move(1)
  $('remove').onclick = () =>
    edit(() => {
      layers().splice(layers().indexOf(layer()), 1)
      picked = initial()
    })
  function insert(l) {
    let i = 1
    while (find(l.type + i)) i++
    l.key = l.type + i
    if (l.type === 'connector') layers().unshift(l)
    else layers().push(l)
    picked = l.key
  }
  $('copy').onclick = () =>
    edit(() => {
      const copy = structuredClone(layer())
      copy.label += ' copy'
      if (!copy.track) copy.dx = (copy.dx || 0) + 32
      insert(copy)
    })
  function addPicture(image) {
    const before = project
    edit(() => {
      insert({
        type: 'art',
        label: image ? 'Picture' : 'Lucky star',
        x: frame().width / 2,
        y: frame().height / 2,
        width: 100,
        height: 100,
        interactive: true,
        shape: image ? 'box' : 'circle',
        badge: '↗',
        ...(image
          ? { image }
          : {
              svg: '<path d="M50 4L63 32L96 37L72 60L78 93L50 77L22 93L28 60L4 37L37 32Z" fill="#ffd452"/><path d="M39 44v5m22-5v5M41 57q9 11 18 0"/>',
            }),
      })
    })
    pick(picked, true)
    if (project !== before) return
    const clash = controller.report.issues.find(
      (i) => i.keys.includes(picked) && ['overlap', 'obstructed'].includes(i.code)
    )
    if (clash) {
      const other = find(clash.keys.find((k) => k !== picked))
      message('This picture overlaps ' + other.label + '. Try Find free space in the inspector.')
    } else if (target(layer()))
      message('Drag the picture or add a destination ID in the inspector.')
  }
  $('upload').onchange = (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1400000)
      return message('Choose a PNG, JPEG or WebP up to 1.4 MB.')
    const reader = new FileReader()
    reader.onload = () => addPicture(reader.result)
    reader.onerror = () => message('Could not open this picture.')
    reader.readAsDataURL(file)
  }
  function clearSpace(preview = false) {
    stop()
    const { samples } = inspectRange(frame(), { selected: project.selected })
    const move = findFreeSpace(samples, picked, {
      step: Math.max(4, Math.ceil(frame().width / 100)),
      rings: 48,
    })
    if (!move)
      return message('No nearby space stays clear. Try a smaller shape or move it by hand.')
    if (!move.dx && !move.dy) return message('Already clear across all 101 slider positions.')
    const result = moveLayer(
      layer(),
      samples[0].layers.find((n) => n.key === picked),
      move.dx,
      move.dy
    )
    const candidate = { ...frame(), layers: layers().map((n) => (n.key === picked ? result : n)) }
    const affected = new Set([
      picked,
      ...layers()
        .filter((n) => n.follow === picked)
        .map((n) => n.key),
    ])
    const conflict = inspectRange(candidate).issues.find(
      (i) =>
        ['outside', 'obstructed', 'overlap'].includes(i.code) && i.keys.some((k) => affected.has(k))
    )
    if (conflict) return message('The attached art would still collide. Move it separately first.')
    const apply = () => {
      edit(() => Object.assign(layer(), result))
      message(
        'Moved in ' + variant + ' only. Clear across all 101 slider positions. Undo to return.'
      )
    }
    if (!preview) return apply()
    const stage = $('moveStage')
    $('moveBox').showModal()
    stage.style.width =
      Math.min(
        stage.parentElement.clientWidth - 40,
        (innerHeight * 0.55 * candidate.width) / candidate.height
      ) + 'px'
    const view = connected(
      stage,
      { ...project, selected: picked, [variant]: candidate },
      { mode: 'presentation', variant }
    )
    $('moveInfo').textContent =
      layer().label +
      ' · move ' +
      move.dx +
      ' across and ' +
      move.dy +
      ' down in the ' +
      variant +
      ' drawing. Checked at all 101 slider positions.'
    $('moveBox').onclose = () => {
      view.destroy()
      stage.replaceChildren()
    }
    $('applyMove').onclick = () => {
      $('moveBox').close()
      apply()
    }
  }
  $('add').onchange = (e) => {
    const type = e.target.value.toLowerCase()
    e.target.value = ''
    if (!type) return
    if (type === 'picture') return addPicture()
    if (type === 'upload') return $('upload').click()
    edit(() => {
      const x = frame().width / 2,
        y = frame().height / 2
      const l = { type, label: 'New ' + type, x, y }
      if (type === 'connector') {
        const keys = layers()
          .filter((l) => ['art', 'joint', 'control'].includes(l.type) && !l.hidden)
          .map((l) => l.key)
        if (keys.length < 2) throw Error('Add two controls or joints first.')
        l.from = keys.includes(picked) ? picked : keys[0]
        l.to = keys.find((k) => k !== l.from)
        l.kind = 'curve'
      } else if (type === 'orbit')
        Object.assign(l, { type: 'track', kind: 'orbit', width: x * 1.4, height: y * 1.4 })
      else if (type === 'control') Object.assign(l, { width: 130, height: 66, radius: 24 })
      insert(l)
    })
    pick(picked, true)
  }
  function inspector() {
    const l = layer(),
      fields = $('fields')
    // Rebuilding a layer after a change should preserve any tools the user opened.
    const expanded = new Set(
      [...fields.querySelectorAll('details[open]')].map((d) => d.dataset.group)
    )
    const sections = new Map()
    function section(name, help) {
      const details = el('details')
      details.dataset.group = name
      details.open = expanded.has(name)
      details.append(el('summary', name))
      if (help) details.append(el('p', help, 'field-help'))
      sections.set(name, details)
      return details
    }
    fields.replaceChildren()
    let out = fields
    $('kind').textContent = l?.type || 'Empty'
    if (!l) return
    const locked = isLocked(l)
    const input = (title, v, apply, choices) => {
      const wrap = el('label', title)
      const field = el(choices ? 'select' : 'input')
      if (choices)
        for (const c of choices) field.append(new Option(...(Array.isArray(c) ? c : [c, c])))
      else if (typeof v === 'number') {
        field.type = 'number'
        field.step = 'any'
      }
      field.setAttribute('aria-label', title)
      field.value = v
      field.disabled = !!locked
      // A text or number change does not alter the inspector structure.
      // Preserve the next pointer or keyboard target while this field blurs.
      if (!choices) field.oninput = editingField
      field.onchange = () => {
        pendingField = null
        edit(() => apply(field.type === 'number' ? field.valueAsNumber : field.value), {
          keepFields: !choices,
        })
      }
      wrap.append(field)
      return wrap
    }
    const pair = (...nodes) => {
      const row = el('div', null, 'pair')
      row.append(...nodes)
      out.append(row)
    }
    const heading = (t) => out.append(el('h3', t))
    const num = (title, k, v = 0) => {
      const field = input(title, l[k] ?? v, (x) => (l[k] = x))
      if (l.bind?.[k]) field.lastChild.disabled = true
      return field
    }
    const list = (title, k, choices, def = '') =>
      input(
        title,
        l[k] ?? def,
        (v) => {
          if (v) l[k] = v
          else delete l[k]
        },
        choices
      )
    out.append(
      input('Layer name', l.label, (v) => {
        if (l.caption === l.label) l.caption = v
        l.label = v
      })
    )
    if (target(l)) {
      const action = el('div', null, 'action-card')
      action.append(el('strong', '', 'action-title'), el('p', '', 'action-copy'))
      const actions = el('div', null, 'row')
      const editLink = button('Link sign', () => linkRooms(l.key))
      editLink.disabled = !!locked
      editLink.setAttribute('aria-haspopup', 'dialog')
      const testLink = button('Try it', () => preview(l.destination, l.key))
      testLink.setAttribute('aria-haspopup', 'dialog')
      actions.append(editLink, testLink)
      action.append(actions)
      const code = button('View sign code', () => journeys('code'))
      code.id = 'signCode'
      code.setAttribute('aria-haspopup', 'dialog')
      out.append(action, code)
      describeAction()
    }
    if (locked) {
      out.append(el('p', 'Unlock this layer or its parent to make changes.'))
      return
    }
    if (l.type === 'art') {
      out.append(
        input(
          'Picture role',
          l.interactive ? 'button' : l.obstacle ? 'reserve' : 'art',
          (v) => {
            l.interactive = v === 'button'
            l.obstacle = v === 'reserve'
          },
          [
            ['Decoration', 'art'],
            ['Reserve space', 'reserve'],
            ['Clickable', 'button'],
          ]
        )
      )
    }
    if (target(l) || l.obstacle) {
      const clear = button('Find free space', () => clearSpace())
      clear.disabled = !resolved(picked)
      clear.className = 'gold find-space'
      const preview = button('Preview move', () => clearSpace(true))
      preview.disabled = clear.disabled
      pair(clear, preview)
      if (target(l)) {
        out = section('Label & action')
        pair(list('Badge', 'badge'), list('Destination ID', 'destination'))
        out.append(
          el(
            'p',
            'Link a room for a working export, or set an ID for your own site code.',
            'field-help'
          )
        )
        out.append(list('Description', 'description'))
        if (l.type === 'art') out.append(list('Caption', 'caption'))
      }
      const others = layers().filter((n) => n !== l && (target(n) || n.obstacle))
      if (others.length || l.allowOverlap?.length)
        out = section(
          'Overlap',
          'Choose a neighbor that this layer can cover without triggering a fit warning.'
        )
      if (others.length)
        out.append(
          input(
            'Allow overlap with',
            '',
            (k) => {
              if (k)
                l.allowOverlap = l.allowOverlap?.includes(k)
                  ? l.allowOverlap.filter((x) => x !== k)
                  : [...(l.allowOverlap || []), k]
            },
            [
              ['Choose to toggle…', ''],
              ...others.map((n) => [
                (l.allowOverlap?.includes(n.key) ? '✓ ' : '') + n.label,
                n.key,
              ]),
            ]
          )
        )
      for (const k of l.allowOverlap || [])
        out.append(
          button('× Clear overlap · ' + (find(k)?.label || k), () =>
            edit(() => {
              l.allowOverlap = l.allowOverlap.filter((x) => x !== k)
            })
          )
        )
    }
    out = fields
    const coords = ['dx', 'dy', 'angle', 'scaleX', 'scaleY']
    const groups = layers()
      .filter((n) => n.type === 'group' && n !== l)
      .map((n) => [n.label, n.key])
    const tracks = layers()
      .filter((n) => n.type === 'track' && n.parent === l.parent)
      .map((n) => [n.label, n.key])
    if (l.type === 'connector') {
      heading('Connection')
      const points = [
        ['Selected control', '$selected'],
        ...layers()
          .filter((n) => n.type !== 'connector')
          .map((n) => [label(n), n.key]),
      ]
      out.append(
        list('From', 'from', points),
        list('To', 'to', points),
        list('Route', 'kind', ['straight', 'curve', 'elbow', 'cable', 'stem'])
      )
      pair(
        num('Stroke', 'stroke', 3),
        l.kind === 'cable' ? num('Sag', 'sag', 80) : num('Bend', 'bend', 0.5)
      )
      coords.splice(
        0,
        coords.length,
        'stroke',
        l.kind === 'cable' ? 'sag' : 'bend',
        'fx',
        'fy',
        'tx',
        'ty'
      )
      for (const end of ['from', 'to']) {
        const k = end + 'Port'
        pair(
          ...['X', 'Y'].map((axis, i) =>
            input(end + ' ' + axis + ' %', l[k]?.[i] ?? 50, (v) => ((l[k] ??= [50, 50])[i] = v))
          )
        )
      }
      out.append(
        el('p', 'Drag either yellow end to another control, or enter a socket position in percent.')
      )
    } else {
      if (l.type === 'art' && !l.track) {
        out = section(
          'Attach to a layer',
          'Move with another layer. X and Y become offsets from its center.'
        )
        const anchors = layers().filter(
          (n) =>
            n !== l &&
            !n.follow &&
            n.parent === l.parent &&
            ['control', 'art', 'joint'].includes(n.type)
        )
        out.append(
          input(
            'Follow layer',
            l.follow || '',
            (v) => {
              const current = resolved(l.key)
              if (v) {
                l.follow = v
                l.x = 0
                l.y = 0
              } else {
                delete l.follow
                if (current) {
                  l.x = current.x
                  l.y = current.y
                }
              }
            },
            [['No attachment', ''], ...anchors.map((n) => [n.label, n.key])]
          )
        )
      }
      const canFollow = !l.follow && tracks.length && ['control', 'joint', 'art'].includes(l.type)
      if ((groups.length && !l.track) || canFollow)
        out = section(
          'Groups & tracks',
          'A group moves its layers together. A track places a layer along a path.'
        )
      if (groups.length && !l.track)
        out.append(list('Parent group', 'parent', [['Canvas', ''], ...groups]))
      if (canFollow)
        out.append(
          input(
            'Follow track',
            l.track || '',
            (v) => {
              const p = resolved(l.key)
              if (v) {
                l.track = v
                l.x = l.y = 0
              } else {
                delete l.track
                l.x = p?.x ?? 0
                l.y = p?.y ?? 0
              }
            },
            [['Free placement', ''], ...tracks]
          )
        )
      out = fields
      if (l.type === 'group') heading('Pivot')
      if (l.kind !== 'trail')
        pair(num(l.track ? 'Offset X' : 'X', 'x'), num(l.track ? 'Offset Y' : 'Y', 'y'))
      if (l.type === 'track') {
        if (l.kind === 'trail') {
          l.curve.forEach(([x, y], i) =>
            pair(
              input('Point ' + (i + 1) + ' X', x, (v) => (l.curve[i][0] = v)),
              input('Point ' + (i + 1) + ' Y', y, (v) => (l.curve[i][1] = v))
            )
          )
          out.append(num('Sag', 'sag'))
        } else {
          pair(num('Width', 'width'), num('Height', 'height'))
          pair(num('Start °', 'start', -90), num('Turn °', 'turn'))
        }
        out.append(num('Stroke', 'stroke', 3))
        coords.splice(
          0,
          coords.length,
          ...(l.kind === 'trail' ? ['sag'] : ['width', 'height', 'start', 'turn']),
          'dx',
          'dy',
          'stroke'
        )
      } else {
        if (['control', 'art'].includes(l.type)) {
          pair(num('Width', 'width', 80), num('Height', 'height', 80))
          coords.push('width', 'height')
        }
        out = section('Shape & transforms')
        if (target(l) || l.obstacle) {
          const shapes = ['box', 'circle', 'ellipse', 'polygon', 'path']
          out.append(
            input(
              'Hit shape',
              l.shape || 'box',
              (v) => {
                l.shape = v
                if (v === 'polygon')
                  l.points ??= [
                    [50, 0],
                    [100, 25],
                    [100, 75],
                    [50, 100],
                    [0, 75],
                    [0, 25],
                  ]
                if (v === 'path') l.path ??= resolved(l.key)?.outline || 'M0 0H80V80H0Z'
              },
              shapes
            )
          )
          if (l.shape === 'path') out.append(input('SVG path', l.path, (v) => (l.path = v)))
          if (l.shape === 'polygon')
            out.append(
              input('Vertices in %', JSON.stringify(l.points), (v) => (l.points = JSON.parse(v)))
            )
          out.append(num('Hit padding', 'padding'))
        }
        pair(num('Shift X', 'dx'), num('Shift Y', 'dy'))
        out.append(num('Turn °', 'angle'))
        pair(num('Scale X', 'scaleX', 1), num('Scale Y', 'scaleY', 1))
        const toggle = (k) => {
          const b = button(
            k === 'mirrorX' ? 'Mirror X' : k === 'mirrorY' ? 'Mirror Y' : 'Stay upright',
            () => edit(() => (l[k] = !l[k]))
          )
          pressed(b, !!l[k])
          return b
        }
        pair(toggle('mirrorX'), toggle('mirrorY'))
        if (l.parent && l.type !== 'group') out.append(toggle('upright'))
      }
    }
    out = section('Slider links')
    out.append(
      el('p', 'Choose a property and set its values at both ends of the slider.', 'field-help')
    )
    out.append(input('Slider name', project.parameter, (v) => (project.parameter = v)))
    for (const [k, r] of Object.entries(l.bind || {})) {
      const del = button('×', () => edit(() => delete l.bind[k]), 'Remove ' + k + ' link')
      pair(
        input(k + ' at 0', r[0], (v) => (r[0] = v)),
        input('at 100', r[1], (v) => (r[1] = v)),
        del
      )
    }
    out.append(
      input(
        'Link property',
        '',
        (k) => {
          if (k) {
            const base = l[k] ?? (k.startsWith('scale') ? 1 : 0)
            ;(l.bind ??= {})[k] = [base, base + (k.startsWith('scale') ? 0.25 : 30)]
          }
        },
        [['Choose…', ''], ...coords.filter((k) => !l.bind?.[k])]
      )
    )
    const other = variant === 'wide' ? 'tall' : 'wide'
    const twin = project[other]?.layers.find((n) => n.key === l.key && n.type === l.type)
    if (twin) {
      out = section(
        'Copy to ' + other,
        'Update only these fields on the matching layer. Each drawing keeps its own position.'
      )
      const share = (label, fields) =>
        out.append(
          button(label, () => {
            edit(() => {
              project = copyLayerFields(project, variant, l.key, fields)
            })
          })
        )
      share('Copy name', ['label'])
      if (target(l)) share('Copy action', ['action', 'destination'])
      if (l.type === 'art' || l.track || l.parent)
        share('Copy attachments', ['parent', 'track', 'follow'])
    }
    fields.append(...sections.values())
  }

  function guides() {
    const svg = $('overlay')
    svg.replaceChildren()
    svg.setAttribute('viewBox', `0 0 ${frame().width} ${frame().height}`)
    const l = resolved(picked)
    if (!l) return
    function shape(tag, attrs) {
      const node = document.createElementNS(svgNS, tag)
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
      svg.append(node)
      return node
    }
    const dot = (p, id) =>
      shape('circle', {
        cx: p.x,
        cy: p.y,
        r: Math.max(7, (9 * frame().width) / Math.max(100, $('paper').clientWidth)),
        'data-end': id,
      })
    if (l.ends) {
      shape('path', { d: l.d, 'stroke-width': 5 })
      dot(l.ends[0], 'from')
      dot(l.ends[1], 'to')
    } else if (l.type === 'track')
      shape('path', { d: l.d, transform: l.matrix.toString(), 'stroke-dasharray': '8 6' })
    else if (l.center) {
      const m = (l.hit || l.matrix).translate(-l.width / 2, -l.height / 2)
      if (['control', 'art'].includes(l.type))
        shape('rect', {
          x: -5,
          y: -5,
          width: l.width + 10,
          height: l.height + 10,
          rx: 8,
          transform: m.toString(),
          'stroke-dasharray': '7 6',
        })
      if (!target(l)) dot(l.center, 'move')
    }
  }
  function fit() {
    const scale = Math.min(
      ($('canvas').clientWidth - 28) / frame().width,
      ($('canvas').clientHeight - 26) / frame().height
    )
    $('paper').style.width = Math.max(1, Math.floor(scale * frame().width)) + 'px'
  }
  function paint() {
    const view = new URLSearchParams({ value: project.value, variant })
    if (project.selected) view.set('selected', project.selected)
    $('viewLink').href = '../../../wireframes/index.html#' + (illustrated[key] ? 'all' : key + '?' + view)
    document.title = project.title + ' · Layout Lab 6.7 · Playroom'
    $('dial').value = project.value
    $('amount').value = project.value
    $('name').textContent = project.parameter
    if (!controller)
      controller = connected($('board'), project, {
        variant,
        mode: 'presentation',
        activate(k, l) {
          project.selected = k
          pick(k, true)
          paint()
          message(
            l.destination
              ? l.label + ' → ' + l.destination + ' · Use Link rooms to edit and try your site.'
              : l.label + ' selected.'
          )
        },
      })
    else controller.update(project, variant)
    guides()
  }
  function render(keepFields = false) {
    if (!layer()) picked = initial()
    $('undo').disabled = !history.length
    $('redo').disabled = !future.length
    $('tall').disabled = !project.tall
    for (const v of ['wide', 'tall']) pressed($(v), variant === v)
    fit()
    paint()
    drawTree()
    if (!keepFields) inspector()
    else describeAction()
    inspectFit()
  }
  new ResizeObserver(() => {
    fit()
    guides()
  }).observe($('canvas'))
  function setSize(w, h) {
    $('width').value = w
    $('height').value = h
    variant = project.tall && w / h < 1.06 ? 'tall' : 'wide'
  }
  function syncSize() {
    if (variant === 'wide') setSize(1280, 800)
    else setSize(390, 844)
  }
  function resize(w, h) {
    setSize(w, h)
    render()
  }
  for (const k of ['width', 'height'])
    $(k).onchange = () =>
      resize(...['width', 'height'].map((id) => Math.max(240, Math.min(4096, +$(id).value))))
  $('wide').onclick = () => resize(1280, 800)
  $('tall').onclick = () => resize(390, 844)
  $('wire').onclick = () => pressed($('wire'), $('paper').toggleAttribute('data-wire'))
  function inspectFit(stress = false) {
    const w = +$('width').value,
      h = +$('height').value
    const reports = {}
    const check = (w, h) => {
      const v = project.tall && w / h < 1.06 ? 'tall' : 'wide'
      const f = project[v],
        scale = Math.min(w / f.width, h / f.height)
      const problems = new Map()
      reports[v] ??= stress
        ? inspectRange(f, { selected: project.selected }).samples
        : [resolveConnected(f, project.value, project.selected)]
      for (const [index, r] of reports[v].entries()) {
        const value = stress ? index : project.value
        for (const i of r.issues)
          if (i.code !== 'under-44px') problems.set(i.code + i.keys, { ...i, value })
        for (const l of r.controls) {
          if (scale * l.targetSize < 43.99)
            problems.set('small' + l.key, { code: 'under-44px', keys: [l.key], value })
        }
      }
      return [...problems.values()]
    }
    const issues = check(w, h)
    $('matrix').replaceChildren(
      ...sizes.map(([a, b]) => {
        const n = check(a, b).length
        const btn = button(`${a} × ${b} · ${n || '✓'}`, () => {
          resize(a, b)
          if (stress) inspectFit(true)
        })
        pressed(btn, a === w && b === h)
        return btn
      })
    )
    $('summary').textContent =
      (issues.length
        ? issues.length + (issues.length === 1 ? ' warning' : ' warnings')
        : 'Fits this viewport') + (stress ? ' across 101 slider positions' : '')
    // Different sets are intentional in some starters. Flag them apart from fit errors.
    const note = $('variantNote')
    const differences = []
    const comparison = auditFrames(project, {
      destinations: ['home', ...(project.destinations || []).map((d) => d.id)],
    })
    inspectActions(comparison)
    const parity = $('parity')
    parity.replaceChildren()
    for (const change of comparison.changes) {
      const name = find(change.key)?.label || change.key
      parity.append(
        el(
          'p',
          name +
            ' · Different ' +
            change.fields.join(', ') +
            ' in wide and tall. Use Copy to in the inspector to match them.'
        )
      )
    }
    for (const entry of comparison.missing)
      parity.append(
        el(
          'p',
          entry.variant +
            ' · ' +
            entry.destination +
            ' needs a room link or a handler on your site.'
        )
      )
    if (comparison.orderChanged)
      parity.append(
        el(
          'p',
          'Keyboard order differs. Wide · ' +
            comparison.order.wide.join(' → ') +
            ' / Tall · ' +
            comparison.order.tall.join(' → ')
        )
      )
    if (issues.some((i) => ['under-44px', 'overlap', 'obstructed', 'outside'].includes(i.code)))
      parity.append(
        el(
          'p',
          'Interactive export uses a list at the flagged positions so every sign stays usable.'
        )
      )
    for (const v of ['wide', 'tall']) {
      const keys = comparison[v + 'Only']
      if (keys.length)
        differences.push(
          'Only in ' +
            v +
            ' · ' +
            keys.map((k) => project[v].layers.find((l) => l.key === k).label).join(', ')
        )
    }
    note.hidden = !differences.length
    note.textContent = differences.join(' / ')
    $('issues').replaceChildren(
      ...issues.map((i) =>
        button(
          (stress ? i.value + ' · ' : '') +
            ({
              'under-44px': 'Smaller than 44 px',
              overlap: 'Targets overlap',
              obstructed: 'Reserved space covered',
              outside: 'Outside the drawing',
              'missing-endpoint': 'Missing endpoint',
              'zero-length': 'Empty connector',
              'connector-outside': 'Connector outside',
            }[i.code] || i.code) +
            ' · ' +
            i.keys.map((k) => find(k)?.label || k).join(' + '),
          () => {
            stop()
            project.value = i.value
            paint()
            pick(i.keys[0], true)
            $('stage').scrollIntoView({ block: 'nearest' })
          }
        )
      )
    )
    if (!issues.length)
      $('issues').textContent =
        'Targets fit the drawing, clear one another and measure at least 44 px.'
  }
  $('stress').onclick = () => inspectFit(true)

  // Keep raw IDs in the advanced fields. The first thing a new author sees
  // is the action a visitor can take and the content behind it.
  function describeAction() {
    const card = $('fields').querySelector('.action-card')
    if (!card) return
    const l = layer()
    const dest = project.destinations?.find(d => d.id === l.destination)
    const home = l.destination === 'home'
    const [editLink, testLink] = card.querySelectorAll('button')
    card.querySelector('strong').textContent = home ? 'Main drawing' : dest
      ? kinds[dest.kind] + ' → ' + dest.title
      : l.destination ? 'Missing link → ' + l.destination : 'What happens on click?'
    card.querySelector('p').textContent = home ? 'Returns to the drawing.' : dest
      ? dest.href || dest.text || 'No description yet.'
      : l.destination ? 'Choose an existing destination or create one.' : 'This sign only selects itself. Give it a destination.'
    editLink.textContent = l.destination ? 'Edit link' : 'Link sign'
    testLink.hidden = !dest
    card.classList.toggle('linked', Boolean(dest || home))
  }

  $('checkCount').onclick = () => {
    $('connections').open = true
    $('connections').querySelector('summary').focus()
    $('review').scrollIntoView({ block:'start' })
  }
  function inspectActions(comparison, actions = Playroom.sceneActions(project)) {
    const routes = project.destinations || []
    const routeIds = new Set(['home', ...routes.map(d => d.id)])
    const seen = new Set(), warnings = []
    let total = 0, linked = 0
    const warn = (v, l, detail) => warnings.push({ v, key:l?.key, label:l?.label, detail })
    for (const v of ['wide','tall']) {
      const f = project[v]
      if (!f) continue
      const visible = new Set(actions[v].map(l => l.key))
      const direct = new Set(actions[v].filter(a => a.discovery === a.destination).map(a => a.discovery))
      const explicit = new Map()
      for (const l of f.layers.filter(target)) {
        if (l.discovery) {
          const previous = explicit.get(l.discovery)
          if (previous) warn(v, l, 'Discovery “' + l.discovery + '” already belongs to ' + previous.label + '. Give each sign its own key.')
          explicit.set(l.discovery, l)
          if (!l.destination || l.destination === 'home') warn(v, l, 'A discovery needs a destination.')
          else if (l.discovery !== l.destination && direct.has(l.discovery))
            warn(v, l, 'This discovery uses another destination’s ID. Give it a different key to count both.')
        }
        if (!visible.has(l.key)) {
          if (l.destination) warn(v, l, 'Hidden sign. Show it or its parent to reach this stop.')
          continue
        }
        if (v === variant) total++
        if (!l.destination) {
          if (routes.length) warn(v, l, 'No destination. This sign only selects itself.')
          continue
        }
        if (!routeIds.has(l.destination)) {
          warn(v, l, 'Missing destination “' + l.destination + '”. Link this sign or supply your own handler.')
          continue
        }
        seen.add(l.destination)
        if (v === variant) linked++
      }
    }
    // A room can lead to other rooms even if only the first has a sign.
    const next = new Map(routes.filter(d => d.next).map(d => [d.id, d.next]))
    for (const id of seen) if (next.has(id)) seen.add(next.get(id))
    for (const d of routes) if (!seen.has(d.id))
      warn(null, null, d.title + ' is only in the text directory. Link a sign to it to make it reachable from the drawing.')
    const examined = new Set()
    for (const id of next.keys()) {
      let step = id
      const path = new Set()
      while (next.has(step) && !examined.has(step)) {
        if (path.has(step)) {
          const name = routes.find(route => route.id === step).title
          warn(null, null, 'Next stop loops back to ' + name + '. Visitors can still use Home.')
          break
        }
        path.add(step)
        step = next.get(step)
      }
      for (const visit of path) examined.add(visit)
    }
    for (const {key, fields} of comparison.changes) {
      if (fields.includes('destination') || fields.includes('action'))
        warn('wide', project.wide.layers.find(l => l.key === key), 'Different action in tall. Link both layouts to match them.')
    }
    for (const key of comparison.shared) {
      const a = project.wide.layers.find(l => l.key === key)
      const b = project.tall?.layers.find(l => l.key === key)
      if (a && b && a.discovery !== b.discovery)
        warn('wide', a, 'Different discovery in tall. Use the same key to keep progress across layouts.')
    }
    const summary = linked + ' of ' + total + ' linked in ' + variant
    $('checkSummary').textContent = summary
    $('checkCount').textContent = warnings.length ? 'Check ' + warnings.length + (warnings.length === 1 ? ' link' : ' links') : summary
    $('checkCount').classList.toggle('warning', warnings.length > 0)
    const out = $('routeIssues')
    out.replaceChildren()
    if (!warnings.length) {
      out.textContent = linked
        ? 'Linked signs have matching destinations. Try Visitor preview to check the experience.'
        : 'Start with any sign. Choose Link sign to add a room, pop-up, notice or page.'
    }
    for (const problem of warnings) {
      if (!problem.key) { out.append(el('p', problem.detail)); continue }
      const b = button(problem.v + ' · ' + problem.label + ' → ' + problem.detail, () => {
        stop()
        $(problem.v).click()
        pick(problem.key, true)
        const control = $('fields').querySelector('.action-card button:enabled') || $('stack').querySelector('button[aria-pressed="true"]')
        control?.focus({ preventScroll:true })
        control?.scrollIntoView({ block:'center' })
      })
      out.append(b)
    }
    return warnings
  }
  function stop() {
    if (animation) cancelAnimationFrame(animation)
    animation = null
    $('play').textContent = '▶ Play'
  }
  $('dial').oninput = (e) => {
    stop()
    project.value = +e.target.value
    paint()
  }
  $('dial').onchange = () => {
    inspectFit()
    record()
  }
  $('play').onclick = () => {
    if (animation) {
      stop()
      inspectFit()
      return
    }
    const initial = performance.now() - project.value * 42
    $('play').textContent = 'Ⅱ Pause'
    function tick(t) {
      const v = Math.round(100 - Math.abs(100 - (((t - initial) / 42) % 200)))
      if (project.value !== v) {
        project.value = v
        paint()
      }
      animation = requestAnimationFrame(tick)
    }
    animation = requestAnimationFrame(tick)
  }
  $('reset').onclick = () =>
    edit(() => {
      project = structuredClone(starters[key])
      picked = initial()
      message('Starter restored. Undo brings your edits back.')
    })
  function local(e) {
    return screenToScene($('paper'), frame(), e.clientX, e.clientY)
  }
  const paper = $('paper')
  paper.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return
    const k = e.target.dataset.key,
      end = e.target.dataset.end
    if (!k && !end) return
    stop()
    if (k) pick(k, true)
    if (isLocked(layer())) {
      message('Unlock this layer to move it.')
      return
    }
    const l = resolved(picked)
    drag = {
      start: local(e),
      end,
      before: snapshot(),
      resolved: l,
    }
  })
  paper.addEventListener('pointermove', (e) => {
    if (!drag || !e.buttons) return
    const p = local(e),
      s = drag.start
    if (!drag.moved && Math.hypot(s.x - p.x, s.y - p.y) < 4) return
    if (!drag.moved) paper.setPointerCapture(e.pointerId)
    drag.moved = true
    if (['from', 'to'].includes(drag.end)) {
      const node = $('overlay').querySelector('[data-end="' + drag.end + '"]')
      node.setAttribute('cx', p.x)
      node.setAttribute('cy', p.y)
      return
    }
    const source = drag.before.project[variant].layers.find((l) => l.key === picked)
    Object.assign(layer(), moveLayer(source, drag.resolved, p.x - s.x, p.y - s.y))
    paint()
  })
  paper.addEventListener('pointerup', (e) => {
    if (!drag) return
    const { end, moved, before } = drag
    drag = null
    if (!moved) return
    if (['from', 'to'].includes(end)) {
      const p = local(e)
      const nearest = controller.report.controls
        .map((l) => [Math.hypot(l.center.x - p.x, l.center.y - p.y), l])
        .sort((a, b) => a[0] - b[0])[0]
      if (!nearest || nearest[0] > Math.max(48, nearest[1].width / 2)) {
        guides()
        message('Drop the endpoint on a control.')
        return
      }
      layer()[end] = nearest[1].key
      delete layer()[end + 'Port']
      for (const k of ['x', 'y']) delete layer()[end[0] + k]
    }
    remember(before)
    render()
    record()
    message('Layer updated. Undo restores the previous position.')
  })
  function cancel() {
    if (drag) {
      project = drag.before.project
      drag = null
      render()
    }
  }
  paper.addEventListener('pointercancel', cancel)
  addEventListener('pointerup', cancel)
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cancel()
  })

  $('dismiss').onclick = () => ($('lesson').hidden = true)
  $('open').onclick = () => $('import').click()
  $('import').onchange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      if (file.size > 8000000) throw Error('Choose a project under 8 MB.')
      const next = validateSite(JSON.parse(await file.text()))
      if (session.saved) {
        session.preview = true
        rehearsalBadge()
      }
      edit(() => {
        project = next
        syncSize()
        picked = initial()
      })
      message('Project opened. Undo returns to your previous drawing.')
    } catch (error) {
      message(error.message)
    }
  }
  $('save').onclick = () => {
    stop()
    $('astroStatus').textContent = ''
    $('title').value = project.title
    const missing = auditFrames(project, {
      destinations: ['home', ...(project.destinations || []).map((d) => d.id)],
    }).missing
    $('unlinked').textContent = missing.length
      ? 'These IDs still need Link rooms or your own handler: ' +
        [...new Set(missing.map((m) => m.destination))].join(', ')
      : ''
    $('downloads').showModal()
  }
  $('title').oninput = editingField
  $('title').onchange = (e) => {
    pendingField = null
    const next = e.target.value.trim()
    if (next && next !== project.title) edit(() => (project.title = next))
    else describeDraft()
    e.target.value = project.title
  }
  const sign = () => find($('linkSign').value)
  const otherLayer = (layer) =>
    project[variant === 'wide' ? 'tall' : 'wide']?.layers.find(
      (n) => n.key === layer.key && target(n)
    )
  function linkFields() {
    const kind = $('linkKind').value
    $('urlField').hidden = kind !== 'link'
    $('nextField').hidden = kind !== 'room'
    $('copyField').hidden = kind === 'link'
    $('actionHelp').textContent = {
      room: 'Replace the drawing until the visitor returns. You can lead into another stop.',
      dialog: 'Open a window over the drawing. Escape returns to the sign.',
      activity: 'Show a short notice beneath the drawing. Visitors can keep exploring.',
      link: 'Visitor preview shows the address. The exported site follows the link.',
    }[kind]
  }
  function fillRoom() {
    const layer = sign(),
      routes = project.destinations || []
    const route = routes.find((n) => n.id === $('linkId').value.trim())
    $('linkRoute').value = route?.id || ''
    $('linkKind').value = route?.kind || 'room'
    $('linkTitle').value = route?.title || layer.label
    $('linkText').value = route?.text || ''
    $('linkHref').value = route?.href || ''
    $('linkNext').replaceChildren(
      new Option('Back to the main drawing', ''),
      ...routes.filter((n) => n !== route).map((n) => new Option(n.title, n.id))
    )
    $('linkNext').value = route?.next || ''
    $('linkStatus').textContent = route
      ? 'Editing this destination changes every sign linked to it.'
      : ''
    linkFields()
  }
  function selectSign() {
    const layer = sign(),
      twin = otherLayer(layer)
    $('linkRoute').replaceChildren(
      new Option('＋ Create new', ''),
      ...(project.destinations || []).map(d => new Option(d.title + ' · ' + kinds[d.kind], d.id))
    )
    $('linkDiscovery').value = layer.discovery || ''
    $('discoverOptions').open = !!layer.discovery
    $('linkId').value = layer.destination || 'room-' + layer.key
    $('linkBoth').disabled =
      !twin || isLockedIn(twin, project[variant === 'wide' ? 'tall' : 'wide'])
    $('linkBoth').checked =
      !$('linkBoth').disabled && (!twin.destination || twin.destination === layer.destination)
    $('unlink').disabled = !layer.destination
    fillRoom()
  }
  function isLockedIn(layer, f) {
    for (let l = layer; l; l = f.layers.find((n) => n.key === l.parent)) if (l.locked) return true
    return false
  }
  function linkRooms(key) {
    stop()
    const signs = layers().filter((n) => target(n) && !isLocked(n) && resolved(n.key))
    if (!signs.length) return message('Add or unlock a clickable layer first.')
    $('linkSign').replaceChildren(...signs.map((n) => new Option(n.label, n.key)))
    if (signs.some((n) => n.key === key)) $('linkSign').value = key
    selectSign()
    $('roomBox').showModal()
  }
  $('linkKind').onchange = linkFields
  $('linkRoute').onchange = () => {
    let id = $('linkRoute').value
    if (!id) {
      const prefix = 'room-' + sign().key
      id = prefix
      let counter = 2
      while (project.destinations?.some(d => d.id === id)) id = prefix + '-' + counter++
    }
    $('linkId').value = id
    fillRoom()
  }
  $('linkId').onchange = () => {
    const id = $('linkId').value.trim()
    // A new ID renames or forks a room. Keep the title, copy and next stop.
    if (project.destinations?.some((n) => n.id === id)) fillRoom()
    else {
      $('linkRoute').value = ''
      $('linkStatus').textContent = 'New destination. Save link to keep these details.'
    }
  }
  $('linkSign').onchange = selectSign
  $('buildSite').onclick = () => linkRooms(picked)
  function updateLink(remove) {
    const layer = sign(),
      twin = otherLayer(layer)
    const id = $('linkId').value.trim(),
      kind = $('linkKind').value
    const discovery = $('linkDiscovery').value.trim()
    if (!remove && discovery && !/^[a-z][\w-]{0,63}$/i.test(discovery)) {
      $('discoverOptions').open = true
      $('linkStatus').textContent = 'Start the discovery key with a letter. Use only letters, numbers, dashes and underscores.'
      $('linkDiscovery').focus()
      return
    }
    const route = { id, kind, title: $('linkTitle').value.trim() }
    if (kind === 'link') route.href = $('linkHref').value.trim()
    else route.text = $('linkText').value.trim()
    if (kind === 'room' && $('linkNext').value) route.next = $('linkNext').value
    let entries = [...(project.destinations || [])]
    if (!remove) {
      const index = entries.findIndex((d) => d.id === id)
      if (index < 0) entries.push(route)
      else entries[index] = route
    }
    const chosen = [layer]
    if ($('linkBoth').checked && twin) chosen.push(twin)
    if (!remove && discovery) {
      const conflict = [project.wide, project.tall].filter(f => f?.layers.some(l => chosen.includes(l)))
        .flatMap(f => f.layers).find(l => !chosen.includes(l) && l.discovery === discovery)
      if (conflict) {
        $('discoverOptions').open = true
        $('linkStatus').textContent = 'Discovery already used by ' + conflict.label + '. Choose another key.'
        $('linkDiscovery').focus()
        return
      }
    }
    const previous = new Set(chosen.map((n) => n.destination))
    const used = new Set(
      [...(project.tall?.layers || []), ...project.wide.layers]
        .filter((n) => !chosen.includes(n))
        .map((n) => n.destination)
    )
    if (!remove) used.add(id)
    entries = entries
      .filter((d) => !previous.has(d.id) || used.has(d.id))
      .map((d) => {
        if (d.next && previous.has(d.next) && !used.has(d.next)) {
          const copy = { ...d }
          if (!remove && d.id !== id) copy.next = id
          else delete copy.next
          return copy
        }
        return d
      })
    try {
      validateSite({ ...project, destinations: entries })
    } catch (error) {
      $('linkStatus').textContent =
        'Check the title, ID and page address. IDs start with a letter and use letters, numbers, dashes or underscores. ' +
        error.message
      return
    }
    edit(() => {
      project.destinations = entries
      for (const n of chosen) {
        if (remove) delete n.destination
        else n.destination = id
        if (remove || !discovery) delete n.discovery
        else n.discovery = discovery
      }
    })
    selectSign()
    $('linkStatus').textContent = remove
      ? 'Link removed.'
      : 'Saved ' + route.title + ' in ' + (chosen.length > 1 ? 'both layouts.' : variant + '.')
  }
  $('linkApply').onclick = () => updateLink(false)
  $('unlink').onclick = () => updateLink(true)
  function editSign(v, id) {
    if ($('downloads').open) $('downloads').close()
    $(v).click()
    pick(id, true)
    if (resolved(id) && !isLocked(layer())) linkRooms(id)
    else {
      const item = $('stack').querySelector('.layer button:first-child[aria-pressed=true]')
      item?.focus()
      item?.scrollIntoView({block:'center'})
    }
  }
  const journeys = installJourneys({
    kinds, target,
    read() {
      stop()
      const snapshot = { ...project, destinations: project.destinations ?? [] }
      const actions = Playroom.sceneActions(snapshot)
      return {project:snapshot, picked, variant, actions, mode:$('mode').value,
        warnings:inspectActions(auditFrames(project), actions)}
    },
    locked: (v, l) => isLockedIn(l, project[v]),
    editSign,
    trySign(v, id, signKey) {
      preview(id, signKey, v)
      $('closePreview').textContent = 'Back to Journeys'
    },
    verify: project => verifySceneExport(project),
  })
  $('journeyStart').onclick = () => journeys()
  $('checkInteraction').onclick = $('traceConnections').onclick = $('rehearse').onclick = installRehearsal({
    read() {
      stop()
      const rehearsal = !session.preview && !session.damaged && session.saved?.rehearsal
      return {project:structuredClone(project), variant, key, rehearsal}
    },
    keep: take => record(take, true),
    editSign,
    render: (scene, session) => html(true, {rehearsal:session}, scene),
    saveFile,
  })
  $('checkExport').onclick = () => journeys('check')
  const previewFrame = $('sitePreview').querySelector('iframe')
  function preview(destination = '', signKey, targetVariant = variant) {
    stop()
    $('closePreview').textContent = $('roomBox').open ? 'Back to links' : 'Back to editor'
    $('previewSize').hidden = !project.tall
    pressed($('previewSize'), targetVariant === 'tall')
    previewFrame.classList.toggle('phone', targetVariant === 'tall')
    previewFrame.srcdoc = html(true, { destination, signKey, variant: targetVariant })
    $('sitePreview').showModal()
  }
  $('preview').onclick = $('trySite').onclick = () => preview()
  $('previewSize').onclick = () => {
    const phone = previewFrame.classList.toggle('phone')
    pressed($('previewSize'), phone)
    previewFrame.contentWindow.postMessage({ layout: phone ? 'tall' : 'wide' }, '*')
  }
  $('restartPreview').onclick = () => {
    previewFrame.srcdoc = html(true, { variant: previewFrame.classList.contains('phone') ? 'tall' : 'wide' })
  }
  $('sitePreview').onclose = () => previewFrame.removeAttribute('srcdoc')
  function launch(preview, probe) {
    const p = JSON.parse(document.getElementById('project').textContent)
    const board = document.getElementById('drawing'),
      box = document.getElementById('home'),
      dial = document.querySelector('input')
    document.title = p.title
    const status = document.getElementById('destination')
    const progress = document.querySelector('output')
    const entries = (p.destinations || []).map(d =>
      preview && d.kind === 'link'
        ? { ...d, kind: 'activity', text: 'This web page opens at ' + d.href }
        : d
    )
    const activities = Object.fromEntries(entries.filter(d => d.kind === 'activity').map(d => [
      d.id, () => {
        status.textContent = d.title + ' · ' + d.text
        status.hidden = false
      }
    ]))
    document.addEventListener('pr:room', () => { status.hidden = true })
    const world =
      entries.length &&
      Playroom.worlds(document.querySelector('main'), {
        id: preview || probe ? undefined : 'export-' + p.title,
        history: !preview && !probe,
        destinations: entries,
        activities,
        returnTarget: () => board.querySelector('button[aria-pressed="true"]'),
      })
    function found(state) {
      progress.dataset.prFound = state.keys.slice().sort().join(' ')
      if (state.total) progress.textContent = state.count + ' of ' + state.total + ' found'
    }
    const actions = world && Playroom.sceneInteractions({ ...p, destinations: entries }, {
      world, root: document,
      onDiscover(_, state) { found(state) },
      onSelect(sign) { message(sign.label + ' selected') },
      onError: message,
    })
    function message(text) {
      status.textContent = text
      status.hidden = false
    }
    if (actions) found(actions.discoveries)
    let forced = probe?.variant || preview?.variant
    document.querySelector('span').textContent = p.parameter
    dial.value = p.value
    let selected = p.selected,
      controller,
      variant
    function fit() {
      const w = box.clientWidth,
        h = box.clientHeight
      if (!w || !h) return
      const next = p.tall && (forced ? forced === 'tall' : w / h < 1.06) ? 'tall' : 'wide',
        f = p[next]
      board.style.width = Math.floor(Math.min(w, (h * f.width) / f.height)) + 'px'
      if (!controller)
        controller = Playroom.connected(board, p, {
          mode: document.body.dataset.mode,
          variant: next,
          activate(k, l, { opener }) {
            selected = k
            status.hidden = true
            if (!actions) return message(l.destination ? l.label + ' → ' + l.destination : l.label + ' selected')
            opener?.focus({ preventScroll: true })
            actions.activate(l, opener)
          },
        })
      else if (next !== variant) controller.update({ ...p, selected, value: +dial.value }, next)
      else controller.refresh()
      const first = !variant
      variant = next
      if (preview?.rehearsal) board.dataset.prVariant = variant
      if (first) ready()
    }
    dial.oninput = () => controller?.set(+dial.value)
    fit()
    new ResizeObserver(fit).observe(box)
    // A rehearsal reports what is drawn. Off screen, the observer can arrive late.
    if (preview?.rehearsal) {
      document.addEventListener('lab:fit', fit)
      return () => controller?.report
    }
    if (preview) addEventListener('message', event => {
      if (event.source !== parent || !['wide', 'tall'].includes(event.data?.layout)) return
      forced = event.data.layout
      fit()
    })
    // An embedded phone preview can start out with a zero-sized drawing.
    // Only replay the requested click once the first fit has rendered controls.
    function ready() {
      if (preview?.signKey) {
        const button = [...board.querySelectorAll('button[data-key]')].find(el => el.dataset.key === preview.signKey)
        button?.click()
      } else if (preview?.destination && world) world.go(preview.destination)
      if (probe) probe.inspect(board, world, actions?.discoveries, p)
    }
  }
  function bytes(name) {
    return Uint8Array.from(atob(LabBundle[name]), (c) => c.charCodeAt(0))
  }
  function text(name) {
    return new TextDecoder().decode(bytes(name))
  }
  function html(offline, preview, scene = project, testVariant) {
    const font = 'fonts/fredoka-700.woff2',
      js = 'dist/connected.js',
      worlds = 'dist/worlds.js',
      css = 'dist/connected.css'
    return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Playroom</title>
${offline ? '<style>' + text(css) + '</style>' : '<link rel="stylesheet" href="' + css + '">'}
<style>
@font-face{font-family:Fredoka;font-weight:700;src:url(${
      offline ? 'data:font/woff2;base64,' + LabBundle[font] : font
    })}
body{height:100dvh;margin:0;display:grid;grid-template-rows:minmax(0,1fr) auto;grid-auto-rows:auto;color:#203653;font:700 18px Fredoka,sans-serif}
main{display:grid;grid-template: minmax(0,1fr) auto / minmax(0,1fr);min-height:0}
main:has(#home[hidden]){background:repeating-conic-gradient(from 0turn at 50% 100%,#fff1 0deg 8deg,transparent 8deg 16deg),radial-gradient(ellipse at 50% 100%,#598fda,#173675)}
[data-pr-room]{grid-row:1;box-sizing:border-box}
#map{grid-row:2;box-sizing:border-box;background:#fff5d7;border-top:3px solid #203653}
#map a[aria-current]{background:#203653;color:white}
#map [data-pr-visited]:not([aria-current])::before{content:"★ ";color:#7e3400}
[hidden]{display:none!important}#home{display:flex;overflow:auto}#map:empty{display:none}
#map{text-align:center;padding:6px;max-height:22dvh;overflow:auto}:is(#map,[data-pr-generated]) :is(a,button){display:inline-block;color:#154978;background:#ffdf7a;padding:10px 14px;border:2px solid #203653;border-radius:14px;font:inherit;margin:3px}
[data-pr-generated]{align-self:center;max-height:85%;overflow:auto;overflow-wrap:anywhere;margin:auto;width:min(90%,560px);padding:clamp(14px,4vw,32px);border:3px solid;border-radius:24px;background:#fff9df;box-shadow:0 6px #203653}
dialog::backdrop{background:#193455bb}p{white-space:pre-wrap;font:500 1.16rem/1.6 system-ui,sans-serif}
[data-pr-generated] h2{margin:0 auto .35em;font-size:clamp(1.5rem,4vw,2.3rem)}
[data-pr-generated] h2::before{content:"✦ ";color:#af4700}
[data-pr-generated] :focus-visible,#map :focus-visible {outline:4px solid #1648ac;outline-offset:1px}
main:has(#home[hidden])~footer{display:none}
#drawing{margin:auto;flex:none}footer,label{display:flex;justify-content:center;flex-wrap:wrap;gap:8px}footer{padding:10px;background:#ebf3ff}input{width:min(46vw,320px)}
#destination{max-height:22dvh;overflow:auto;padding:10px;background:#fff9df}
output:not(:empty){background:#fff5d7;border-radius:8px;padding-inline:6px}
@media (prefers-reduced-motion:no-preference) {
  @keyframes arrive {from {scale:.97;filter:brightness(1.12)} to {scale:1;filter:none}}
  dialog[open],section[data-pr-generated]:not([hidden]),#destination:not([hidden]) {animation:arrive 340ms cubic-bezier(.2,.75,.25,1)}
}
</style>
<body data-mode="${
      $('mode').value
    }"><main><section id="home" aria-label="Main drawing" data-pr-room><div id="drawing"></div></section><nav id="map" aria-label="Site directory" data-pr-directory></nav></main><div role="status" id="destination" hidden style="text-align:center;overflow-wrap:anywhere"></div><footer><label><span></span><input type="range" min="0" max="100"></label><output></output></footer>
${
  offline
    ? '<script type="text/plain" id="licenses">' +
      text('LICENSE') +
      '\n' +
      text('fonts/fredoka-OFL.txt') +
      '</script>'
    : ''
}
<script type="application/json" id="project">${JSON.stringify(scene).replaceAll(
      '<',
      '\\u003c'
    )}</script>
${offline ? '<script>' + text(js) + '</script>' : '<script src="' + js + '"></script>'}
${
  scene.destinations?.length
    ? offline
      ? '<script>' + text(worlds) + '</script><script>' + text('dist/scene-actions.js') + '</script>'
      : '<script src="' + worlds + '"></script><script src="dist/scene-actions.js"></script>'
    : ''
}
<script>${preview?.rehearsal ? 'const readLayout = ' : ''}(${launch.toString()})(${JSON.stringify(preview || null).replaceAll('<', '\\u003c')},${testVariant ? '{variant:' + JSON.stringify(testVariant) + ',inspect:' + inspectExport.toString() + '}' : 'null'})</script>${preview?.rehearsal ? '<script>(' + rehearsalPlayer.toString() + ')(' + preview.rehearsal + ',' + sampleInteraction.toString() + ',readLayout)</script>' : ''}</body></html>`
  }
  // This function is serialized only into the disposable checks, never into downloads.
  // Observe real rendered buttons and accepted visits without leaving the sandbox.
  function inspectExport(board, world, seen, scene) {
    let visit
    document.addEventListener('pr:visit', event => { visit = event.detail.action })
    const routes = new Map(scene.destinations?.map(entry => [entry.id, entry]))
    const signs = []
    for (const button of [...board.querySelectorAll('button[data-key]')]) {
      const { key, destination } = button.dataset
      const sign = { key, destination: destination || null, discovery: null }
      signs.push(sign)
      if (routes.get(destination)?.kind === 'link') continue
      visit = null
      button.click()
      sign.destination = visit?.id || null
      sign.discovery = visit && visit.id !== world.home ? visit.discovery : null
      document.querySelector('dialog[open]')?.close()
      if (world && world.current !== world.home) world.go(world.home)
    }
    parent.postMessage({ type: 'playroom-export-check', signs, count: seen?.count || 0 }, '*')
  }
  function checkPlayer(scene, variant, preview) {
    return new Promise((resolve, reject) => {
      const frame = document.createElement('iframe')
      frame.sandbox = 'allow-scripts'
      frame.inert = true
      frame.setAttribute('aria-hidden', 'true')
      frame.style.cssText = 'position:fixed;left:-4000px;top:0;visibility:hidden;border:none'
      frame.width = variant === 'wide' ? 1080 : 390
      frame.height = variant === 'wide' ? 680 : 830
      function finish(reply) {
        clearTimeout(timeout)
        removeEventListener('message', receive)
        frame.remove()
        if (reply) resolve(reply)
        else reject(Error('The ' + variant + ' player did not report back.'))
      }
      function receive(event) {
        if (event.source === frame.contentWindow && event.data?.type === 'playroom-export-check')
          finish(event.data)
      }
      frame.srcdoc = html(true, preview ? {variant} : null, scene, variant)
      const timeout = setTimeout(() => finish(null), 8500)
      addEventListener('message', receive)
      document.body.append(frame)
    })
  }
  async function verifySceneExport(snapshot) {
    const scene = structuredClone(snapshot)
    scene.destinations ??= []
    const checks = []
    const add = (label, ok, detail) => checks.push({ label, ok, detail })
    const actions = Playroom.sceneActions(scene)
    const links = new Set(scene.destinations.filter(d => d.kind === 'link').map(d => d.id))
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    for (const variant of scene.tall ? ['wide','tall'] : ['wide']) {
      const expected = actions[variant]
      const expectedCount = new Set(expected.filter(a => !links.has(a.destination))
        .map(a => a.discovery).filter(Boolean)).size
      const [preview, offline] = await Promise.all([true, false].map(mode => checkPlayer(scene, variant, mode)))
      const failed = expected.filter(action => [preview, offline].some(run => {
        const sign = run.signs.find(s => s.key === action.key)
        return !sign || sign.destination !== action.destination ||
          (!links.has(action.destination) && sign.discovery !== action.discovery)
      }))
      const ok = !failed.length && preview.count === expectedCount && offline.count === expectedCount &&
        preview.signs.length === expected.length && same(preview.signs, offline.signs)
      add(variant === 'wide' ? 'Wide player' : 'Tall player', ok, ok
        ? 'Preview and offline HTML agree on all ' + expected.length + ' signs. Web links stay closed.'
        : failed.length ? 'Check the links for ' + failed.map(a => a.label).join(', ') + '.'
          : 'The rendered controls or discovery totals differ from the drawing.')
    }
    const mode = $('mode').value
    const files = await astroFiles(scene, mode, false)
    const read = path => new TextDecoder().decode(files[path])
    const data = JSON.parse(read('project.json'))
    const ok = same(data, scene) && same(actions, Playroom.sceneActions(data)) &&
      read('src/scene.js') === astroSceneSource(mode) && read('src/pages/index.astro').includes('../scene.js')
    add('Astro source', ok, ok ? 'Project data and setup match. Build the ZIP in Node to test the compiled site.'
      : 'The Astro files differ from the editor project.')
    return { ok: checks.every(check => check.ok), checks }
  }
  function saveFile(contents, name, type) {
    const a = el('a')
    a.href = URL.createObjectURL(new Blob([contents], { type }))
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  $('json').onclick = () =>
    saveFile(JSON.stringify(project, null, 2), key + '.json', 'application/json')
  $('html').onclick = () => saveFile(html(true), key + '.html', 'text/html')
  $('zip').onclick = () => {
    const encode = (s) => new TextEncoder().encode(s)
    const files = {
      'index.html': encode(html(false)),
      'project.json': encode(JSON.stringify(project, null, 2)),
    }
    for (const name of [
      'dist/connected.css',
      'dist/connected.js',
      'fonts/fredoka-700.woff2',
      'fonts/fredoka-OFL.txt',
      'LICENSE',
    ])
      files[name] = bytes(name)
    if (project.destinations?.length) {
      files['dist/worlds.js'] = bytes('dist/worlds.js')
      files['dist/scene-actions.js'] = bytes('dist/scene-actions.js')
    }
    downloadZip(files, key + '-starter.zip')
  }
  $('astroZip').onclick = async () => {
    const status = $('astroStatus')
    const duplicates = ['wide', 'tall'].find(v => {
      const keys = project[v]?.layers.map(l => l.discovery).filter(Boolean) || []
      return keys.length !== new Set(keys).size
    })
    if (duplicates) {
      status.textContent = 'Fix duplicate discovery keys in ' + duplicates + ' first. Open Interaction checks for the signs to edit.'
      return
    }
    $('astroZip').disabled = true
    status.textContent = 'Packing your drawing and the Playroom library…'
    try {
      const embedded = await exportAstro(structuredClone(project), key, $('mode').value)
      status.textContent = embedded
        ? 'Unzip the project, run npm install, then npm run dev. Playroom is included.'
        : 'The library archive was unavailable. This ZIP needs npm access to playroom-theme@0.27.0. You can also choose Starter ZIP for an offline site.'
    } catch (error) {
      status.textContent = 'Could not create the Astro ZIP. ' + error.message
    } finally {
      $('astroZip').disabled = false
    }
  }
  addEventListener('hashchange', () => chooseStarter(location.hash.slice(1)))
  chooseStarter(location.hash.slice(1))
})()
