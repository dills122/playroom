'use strict'

// Editors operate on the same per-board settings consumed by direction().
function illustrationTools({ project, layout, link, selected, remember, sync, message }) {
  const $ = (id) => document.getElementById(id)
  const shapes = ['orbit', 'arc', 'trail', 'drawn', 'contour', 'fan', 'spiral', 'ribbon']
  const fields = []
  let which = 0
  const panel = () => layout().panels?.[which]
  const crop = () => layout().crop
  const loop = (s) => s.kind === 'orbit' || s.kind === 'contour' || (s.kind === 'drawn' && s.closed)
  function change(fn) {
    remember()
    fn()
    sync()
  }
  function inputs(id, group, get, entries) {
    for (const [key, label, min = 0, max = 100] of entries) {
      const field = document.createElement('label')
      const input = document.createElement('input')
      input.className = 'pr-input'
      input.id = group + key
      input.type = 'number'
      input.min = min
      input.max = max
      input.step = 'any'
      field.append(label + ' %', input)
      $(id).append(field)
      fields.push(() => {
        const data = get()
        if (data) input.value = +data[key].toFixed(2)
        input.disabled = group === 'socket' && !!link().locked
      })
      input.onchange = () => {
        const data = get(),
          value = input.valueAsNumber
        const next = Array.isArray(data) ? data.slice() : { ...data }
        next[key] = value
        if (
          !Number.isFinite(value) ||
          !input.checkValidity() ||
          (group === 'safe' && (next[0] >= next[2] || next[1] >= next[3])) ||
          (group === 'reserve' &&
            (next[0] === next[1] ||
              Math.abs(next[1] - next[0]) === 100 ||
              (!loop(layout()) && next[0] > next[1]))) ||
          (group === 'panel' && (next.x + next.width > 100 || next.y + next.height > 100))
        ) {
          input.value = data[key]
          return message(
            group === 'reserve'
              ? 'Leave an open stretch of path. Only closed paths can cross the seam.'
              : 'Choose a value that keeps the rectangle inside its picture or board.',
            true
          )
        }
        change(() => (data[key] = value))
      }
    }
  }
  inputs('reserveFields', 'reserve', () => layout().reserve, [
    [0, 'From'],
    [1, 'To'],
  ])
  inputs('socketFields', 'socket', () => link().socket, [
    [0, 'Across'],
    [1, 'Down'],
  ])
  inputs('focusFields', 'crop', crop, [['height', 'Frame height', 1]])
  inputs('focusFields', 'focus', () => crop()?.focus, [
    [0, 'Focus X'],
    [1, 'Focus Y'],
  ])
  inputs('safeFields', 'safe', () => crop()?.safe, [
    [0, 'Left'],
    [1, 'Top'],
    [2, 'Right'],
    [3, 'Bottom'],
  ])
  inputs('panelFields', 'panel', panel, [
    ['x', 'Left'],
    ['y', 'Top'],
    ['width', 'Width', 1],
    ['height', 'Height', 1],
  ])
  $('directoryOn').onchange = (e) => change(() => (project().directory = e.target.checked))
  $('reserveOn').onchange = (e) =>
    change(() => {
      if (e.target.checked) layout().reserve = [40, 60]
      else delete layout().reserve
    })
  $('cropOn').onchange = (e) =>
    change(() => {
      if (e.target.checked)
        layout().crop = { height: 42, fit: 'cover', safe: [25, 25, 75, 75], focus: [50, 50] }
      else delete layout().crop
    })
  $('cropMode').onchange = (e) => change(() => (crop().fit = e.target.value))
  function release(b) {
    delete b.relative
    delete b.socket
    delete b.panel
    b.pin = null
    b.dx = b.dy = 0
  }
  $('socketOn').onchange = (e) =>
    change(() => {
      const b = link()
      release(b)
      if (e.target.checked) b.socket = [50, 50]
    })
  function assign(create) {
    const indices = selected().filter((i) => !layout().links[i].locked)
    if (!indices.length) return message('Choose at least one unlocked sign in Layers.', true)
    change(() => {
      if (create) {
        const panels = (layout().panels ??= [])
        which = panels.length
        panels.push({ kind: 'column', x: 74, y: 8, width: 25, height: 84 })
      }
      for (const i of indices) {
        const b = layout().links[i]
        release(b)
        b.panel = which + 1
      }
    })
  }
  $('addPanel').onclick = () => assign(true)
  $('joinPanel').onclick = () => assign(false)
  $('dropPanel').onclick = () =>
    change(() => {
      layout().panels.splice(which, 1)
      for (const b of layout().links) {
        if (b.panel === which + 1) release(b)
        else if (b.panel > which + 1) b.panel--
      }
      which = 0
    })
  $('panelKind').onchange = (e) => change(() => (panel().kind = e.target.value))
  $('panelPick').onchange = (e) => {
    which = e.target.selectedIndex
    update()
  }
  function update() {
    const s = layout(),
      b = link()
    $('socketOn').disabled = !!b.locked
    $('socketOn').checked = !!b.socket
    $('socketTools').hidden = !b.socket
    $('directoryOn').checked = !!project().directory
    $('directoryNote').hidden = !project().directory
    $('reserveOn').checked = !!s.reserve
    $('reserveOn').disabled = !shapes.includes(s.kind)
    $('reserveFields').hidden = !s.reserve
    $('reserveNote').textContent = $('reserveOn').disabled
      ? 'Choose a continuous path such as Orbit or Arc.'
      : 'The pink stretch stays clear for a title or picture.'
    $('cropOn').checked = !!s.crop
    $('cropOptions').hidden = !s.crop
    $('cropMode').value = s.crop?.fit || 'cover'
    const panels = s.panels || []
    which = Math.max(0, Math.min(which, panels.length - 1))
    $('panelPick').replaceChildren(...panels.map((p, i) => new Option('Frame ' + (i + 1), i)))
    $('panelPick').selectedIndex = which
    $('panelOptions').hidden = !panels.length
    $('addPanel').disabled = panels.length >= 6
    $('panelKind').value = panel()?.kind || 'column'
    $('panelNote').textContent =
      s.links
        .flatMap((p, i) => (p.panel === which + 1 ? [project().links[i].name] : []))
        .join(' · ') || 'No signs in this frame.'
    if (b.socket || b.panel) {
      $('pin').disabled = true
      $('restore').textContent = 'Rejoin path'
    }
    fields.forEach((f) => f())
  }
  function guides({ art, plot, w, h }) {
    const s = layout(),
      rect = (x, y, a, b) => 'M' + x + ' ' + y + 'h' + a + 'v' + b + 'h' + -a + 'Z'
    $('opening').setAttribute('d', plot.reserved)
    $('panelFrames').setAttribute(
      'd',
      (s.panels || [])
        .map((p) =>
          rect((p.x * w) / 100, (p.y * h) / 100, (p.width * w) / 100, (p.height * h) / 100)
        )
        .join('')
    )
    let safe = ''
    if (s.crop) {
      const [l, t, r, b] = s.crop.safe
      safe = rect(
        art.x + ((l - 50) * art.width) / 100,
        art.y + ((t - 50) * art.height) / 100,
        ((r - l) * art.width) / 100,
        ((b - t) * art.height) / 100
      )
      $('cropNote').textContent = art.limited
        ? 'Zoom reduced to keep the protected area and attached signs visible.'
        : 'The green outline marks the protected area.'
    }
    $('safeFrame').setAttribute('d', safe)
    if (link().socket) fields.forEach((f) => f())
  }
  return { update, guides, release }
}

function validateIllustration(s, check, num) {
  const percent = (n) => num(n, 0, 100)
  const tuple = (a, n) => Array.isArray(a) && a.length === n && a.every(percent)
  const only = (o, keys) => o && Object.keys(o).every((k) => keys.includes(k))
  if (s.reserve !== undefined)
    check(
      tuple(s.reserve, 2) &&
        s.reserve[0] !== s.reserve[1] &&
        Math.abs(s.reserve[0] - s.reserve[1]) < 100 &&
        (s.reserve[0] < s.reserve[1] ||
          ['orbit', 'contour'].includes(s.kind) ||
          (s.kind === 'drawn' && s.closed))
    )
  if (s.crop !== undefined) {
    const c = s.crop
    check(
      only(c, ['height', 'fit', 'focus', 'safe']) &&
        num(c.height, 1, 100) &&
        ['cover', 'contain'].includes(c.fit) &&
        tuple(c.focus, 2) &&
        tuple(c.safe, 4) &&
        c.safe[0] < c.safe[2] &&
        c.safe[1] < c.safe[3]
    )
  }
  if (s.panels !== undefined) {
    check(Array.isArray(s.panels) && s.panels.length <= 6)
    for (const p of s.panels)
      check(
        only(p, ['kind', 'x', 'y', 'width', 'height']) &&
          ['row', 'column', 'orbit', 'arc'].includes(p.kind) &&
          percent(p.x) &&
          percent(p.y) &&
          num(p.width, 1, 100 - p.x) &&
          num(p.height, 1, 100 - p.y)
      )
  }
  for (const b of s.links) {
    if (b.socket !== undefined) check(tuple(b.socket, 2) && !b.relative && !b.pin && !b.panel)
    if (b.panel !== undefined)
      check(
        Number.isInteger(b.panel) && num(b.panel, 1, s.panels?.length || 0) && !b.relative && !b.pin
      )
  }
}

// Original vector starter, embedded so even file:// exports work offline.
const radioPicture =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="390" viewBox="0 0 600 390">
<defs>
  <linearGradient id="h" x2="0" y2="1"><stop stop-color="#ffed85"/><stop offset=".47" stop-color="#ffbe32"/><stop offset="1" stop-color="#e16b24"/></linearGradient>
  <linearGradient id="b" x2=".15" y2="1"><stop stop-color="#53eced"/><stop offset="1" stop-color="#0988bd"/></linearGradient>
  <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="4.4" fill="#211944"/><circle cx="6" cy="5" r="3.1" fill="#110d26"/></pattern>
  <g id="socket" stroke="#261447"><ellipse cy="6" rx="77" ry="53" fill="#b94425" stroke-width="8"/><ellipse rx="77" ry="53" fill="#ffeeb5" stroke-width="7"/><ellipse cy="2" rx="69" ry="44" fill="#f38422" stroke-width="3"/></g>
  <g id="speaker"><rect width="78" height="124" rx="34" fill="#5d4396" stroke-width="7"/><rect x="6" y="7" width="66" height="110" rx="30" fill="url(#dots)" stroke="none"/></g>
  <path id="star" d="M0-19 5-6 20-4 9 5 12 19 0 12-13 19-10 5-20-4-5-6Z" fill="#fffbbc" stroke="#231447" stroke-width="4"/>
</defs>
<g stroke="#261447" stroke-width="9" stroke-linejoin="round" stroke-linecap="round">
  <path d="M91 340v14q0 15 20 15h49q16 0 16-15v-18M425 340v14q0 15 20 15h49q16 0 16-15v-18" fill="#66418f"/>
  <path d="M143 84 108 25" stroke-width="16"/><path d="M143 84 108 25" stroke="#d6faff" stroke-width="6"/><circle cx="108" cy="25" r="13" fill="#fa547e" stroke-width="6"/>
  <path d="M173 77V59q0-35 38-35h178q38 0 38 35v18h-30V62q0-10-14-10H216q-14 0-14 10v15Z" fill="url(#b)"/>
  <path d="M41 122Q44 80 97 79L504 75Q555 75 562 126L574 295Q579 353 522 355L78 356Q21 355 26 299Z" fill="#b44a32"/>
  <path d="M43 111Q53 66 99 66L494 60Q548 59 558 112L572 278Q579 338 520 340L83 341Q23 341 28 283Z" fill="url(#h)"/>
  <path d="M52 175 57 119Q61 87 98 84L367 79" fill="none" stroke="#fff6ac" stroke-width="12"/>
  <use href="#speaker" x="71" y="94"/><use href="#speaker" x="451" y="94"/>
  <rect x="166" y="89" width="268" height="124" rx="28" fill="#67429d"/>
  <rect x="176" y="98" width="248" height="101" rx="20" fill="url(#b)" stroke-width="5"/>
  <path d="M198 170H402" stroke-width="15" stroke-dasharray="2 10" stroke-linecap="butt"/>
  <path d="M333 156v32" stroke="#e83355" stroke-width="8"/>
  <path d="M183 125Q185 105 200 105h160" stroke="#c3ffff" stroke-width="6" fill="none"/>
  <text x="300" y="146" text-anchor="middle" fill="#fffcba" stroke-width="6" paint-order="stroke" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-size="31" font-weight="900" letter-spacing="1">RADIO CLUB</text>
  <use href="#socket" x="138" y="273"/><use href="#socket" x="300" y="273"/><use href="#socket" x="462" y="273"/>
  <use href="#star" x="49" y="208"/><use href="#star" x="550" y="208"/>
</g></svg>`)

const radioStarter = [
      'orbit',
      'shelf',
      [50, 49, 60],
      ['News', 'On air', 'Quiz', 'AM', 'FM', 'DX', 'Studio', 'Vote', 'Mail'],
      radioPicture,
      'A golden pocket radio with three station buttons',
    ]

function radioProject(wide, names, alt) {
  const links = names.map((name, i) => ({
    name,
    url: '#',
    action: 'event',
    text: 'radio:' + radioRoles[i],
  }))
  Object.assign(wide, {
    ratio: 155,
    protect: 85,
    rx: 39,
    ry: 39,
    cy: 49,
    spacing: 'labels',
    reserve: [4, 46],
    crop: { height: 57, fit: 'cover', safe: [5, 3, 95, 96], focus: [50, 50] },
    panels: [{ kind: 'row', x: 14, y: 80, width: 72, height: 16 }],
  })
  wide.links.forEach((l, i) => {
    l.tilt = [-6, 0, 6][i] || 0
    if (i >= 3 && i < 6) l.socket = [23 + 27 * (i - 3), 70]
    if (i >= 6) l.panel = 1
  })
  const phone = structuredClone(wide)
  delete phone.reserve
  Object.assign(phone, {
    ratio: 88,
    wrapEarly: true,
    ay: 50,
    artSize: 94,
    panels: [
      { kind: 'row', x: 1, y: 81, width: 98, height: 18 },
      { kind: 'row', x: 1, y: 1, width: 98, height: 18 },
    ],
  })
  phone.crop.height = 54
  for (const l of phone.links.slice(0, 3)) {
    l.panel = 2
    l.tilt = 0
  }
  return {
    scene: 'radio',
    version: 1,
    smart: true,
    minTarget: 44,
    palette: 'shelf',
    image: '',
    alt,
    links,
    gap: 5,
    budget: 22,
    threshold: 585,
    snap: false,
    wide,
    phone,
    directory: true,
  }
}
