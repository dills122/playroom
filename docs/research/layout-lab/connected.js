'use strict'
;(() => {
  const $ = (id) => document.getElementById(id)
  const starters = globalThis.PlayroomStarters
  const {
    connected,
    resolveConnected,
    validateConnected,
    inspectRange,
    findFreeSpace,
    compareFrames,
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
    validateConnected(d.project)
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
  function record() {
    unsaved.add(key)
    if (session.preview || session.damaged) {
      status('Unsaved · choose Drafts or Export')
      return
    }
    try {
      if (localStorage.getItem(draftKey()) !== session.raw) {
        session.preview = true
        status('Draft changed elsewhere · choose Drafts')
        return
      }
      const saved = { version: 1, ...snapshot(), source: session.source }
      const raw = JSON.stringify(saved)
      localStorage.setItem(draftKey(), raw)
      Object.assign(session, { saved, raw, disabled: false })
      unsaved.delete(key)
      status('Saved on this device')
    } catch {
      session.disabled = true
      status('Could not save · export a copy')
    }
  }
  // Reload can skip the focused input's change event. Commit through the
  // same validation and draft-conflict checks as an ordinary field change.
  let pendingField
  function editingField(event) {
    pendingField = event.target
    if (!session.preview && !session.damaged && !session.disabled) status('Editing · changes pending')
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
    for (const b of $('starters').children) pressed(b, b.dataset.key === key)
    const chosen = $('starters').querySelector('[aria-pressed="true"]')
    $('starters').scrollLeft =
      chosen.offsetLeft - $('starters').clientWidth / 2 + chosen.clientWidth / 2
    message('Use the slider to change the layout, or press Play to preview the whole range.')
    if (conflict) manageDraft(true)
  }
  function manageDraft(conflict = false) {
    const disk = readSession()
    if (!disk.disabled && disk.raw !== session.raw) {
      session.preview = true
      session.saved = disk.saved
      session.damaged = disk.damaged
      session.raw = disk.raw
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
    if (!confirm('Discard this draft and all unsaved changes? This cannot be undone.')) return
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
    if (session.raw !== null && !confirm('Replace the saved draft with your current drawing?'))
      return
    session.preview = session.damaged = false
    record()
    $('draftBox').close()
  }
  for (const [id, p] of Object.entries(starters)) {
    const b = button(p.title, () => {
      if (key !== id) location.hash = id
    })
    b.className = 'starter'
    b.dataset.key = id
    const img = new Image()
    img.src = '../../../wireframes/thumbs/' + id + '.webp'
    img.alt = ''
    b.prepend(img)
    $('starters').append(b)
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
      validateConnected(project)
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
  function clearSpace() {
    stop()
    const { samples } = inspectRange(frame(), { selected: project.selected })
    const move = findFreeSpace(samples, picked, {
      step: Math.max(4, Math.ceil(frame().width / 100)),
      rings: 48,
    })
    if (!move)
      return message('No nearby space stays clear. Try a smaller shape or move it by hand.')
    if (!move.dx && !move.dy) return message('Already clear across all 101 slider positions.')
    edit(() =>
      Object.assign(
        layer(),
        moveLayer(
          layer(),
          samples[0].layers.find((n) => n.key === picked),
          move.dx,
          move.dy
        )
      )
    )
    message('Moved in ' + variant + ' only. Clear across all 101 slider positions. Undo to return.')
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
    const l = layer(), fields = $('fields')
    // Rebuilding a layer after a change should preserve any tools the user opened.
    const expanded = new Set([...fields.querySelectorAll('details[open]')].map(d => d.dataset.group))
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
        edit(() => apply(field.type === 'number' ? field.valueAsNumber : field.value),
          { keepFields: !choices })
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
      const clear = button('Find free space', clearSpace)
      clear.disabled = !resolved(picked)
      clear.className = 'gold find-space'
      out.append(clear)
      if (target(l)) {
        out = section('Label & action')
        pair(list('Badge', 'badge'), list('Destination ID', 'destination'))
        out.append(el('p', 'Give the action a name, like games. Your site can use this ID when someone clicks the sign.', 'field-help'))
        out.append(list('Description', 'description'))
        if (l.type === 'art') out.append(list('Caption', 'caption'))
      }
      const others = layers().filter((n) => n !== l && (target(n) || n.obstacle))
      if (others.length || l.allowOverlap?.length)
        out = section('Overlap', 'Choose a neighbor that this layer can cover without triggering a fit warning.')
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
      const canFollow = tracks.length && ['control', 'joint', 'art'].includes(l.type)
      if ((groups.length && !l.track) || canFollow)
        out = section('Groups & tracks', 'A group moves its layers together. A track places a layer along a path.')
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
    $('viewLink').href = '../../../wireframes/index.html#' + key + '?' + view
    document.title = project.title + ' · Edit a wireframe · Playroom'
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
              ? l.label + ' → ' + l.destination + ' · Your site handles the destination.'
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
    const comparison = compareFrames(project)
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
      const next = validateConnected(JSON.parse(await file.text()))
      if (session.saved) session.preview = true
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
    $('title').value = project.title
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
  function launch() {
    const p = JSON.parse(document.getElementById('project').textContent)
    const board = document.getElementById('drawing'),
      box = document.querySelector('main'),
      dial = document.querySelector('input')
    document.title = p.title
    document.querySelector('span').textContent = p.parameter
    dial.value = p.value
    let selected = p.selected,
      controller,
      variant
    function fit() {
      const w = box.clientWidth,
        h = box.clientHeight
      const next = p.tall && w / h < 1.06 ? 'tall' : 'wide',
        f = p[next]
      board.style.width = Math.floor(Math.min(w, (h * f.width) / f.height)) + 'px'
      if (!controller)
        controller = Playroom.connected(board, p, {
          mode: document.body.dataset.mode,
          variant: next,
          activate(k, l) {
            selected = k
            const status = document.getElementById('destination')
            status.textContent = l.destination ? l.label + ' → ' + l.destination : ''
            status.hidden = !l.destination
          },
        })
      else if (next !== variant) controller.update({ ...p, selected, value: +dial.value }, next)
      else controller.refresh()
      variant = next
    }
    dial.oninput = () => controller.set(+dial.value)
    fit()
    new ResizeObserver(fit).observe(box)
  }
  const bytes = (name) => Uint8Array.from(atob(LabBundle[name]), (c) => c.charCodeAt(0))
  const text = (name) => new TextDecoder().decode(bytes(name))
  function html(offline) {
    const font = 'fonts/fredoka-700.woff2',
      js = 'dist/connected.js',
      css = 'dist/connected.css'
    return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Playroom</title>
${offline ? '<style>' + text(css) + '</style>' : '<link rel="stylesheet" href="' + css + '">'}
<style>
@font-face{font-family:Fredoka;font-weight:700;src:url(${
      offline ? 'data:font/woff2;base64,' + LabBundle[font] : font
    })}
body{height:100dvh;margin:0;display:grid;grid-template-rows:minmax(0,1fr) auto;grid-auto-rows:auto;color:#203653;font:700 18px Fredoka,sans-serif}
main{display:flex;overflow:auto}#drawing{margin:auto;flex:none}label{display:flex;justify-content:center;gap:12px;padding:14px;background:#ebf3ff}input{width:min(46vw,320px)}
</style>
<body data-mode="${
      $('mode').value
    }"><main><div id="drawing"></div></main><div role="status" id="destination" hidden style="text-align:center;overflow-wrap:anywhere"></div><label><span></span><input type="range" min="0" max="100"></label>
${
  offline
    ? '<script type="text/plain" id="licenses">' +
      text('LICENSE') +
      '\n' +
      text('fonts/fredoka-OFL.txt') +
      '</script>'
    : ''
}
<script type="application/json" id="project">${JSON.stringify(project).replaceAll(
      '<',
      '\\u003c'
    )}</script>
${offline ? '<script>' + text(js) + '</script>' : '<script src="' + js + '"></script>'}
<script>(${launch.toString()})()</script></body></html>`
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
    downloadZip(files, key + '-starter.zip')
  }
  addEventListener('hashchange', () => chooseStarter(location.hash.slice(1)))
  chooseStarter(location.hash.slice(1))
})()
