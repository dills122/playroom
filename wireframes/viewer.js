const scenes = [
  {
    key: 'orbit',
    title: 'Planet Play',
    project: PlayroomStarters.orbit,
    slider: 'Tilt',
    initial: 23,
    choice: -1,
    group: 'Paths',
  },
  {
    key: 'trail',
    title: 'Wiggle Way',
    build: trail,
    slider: 'Bend',
    initial: 78,
    choice: 0,
    group: 'Paths',
  },
  {
    key: 'fan',
    title: 'Toon Tube',
    build: fan,
    slider: 'Spread',
    initial: 43,
    choice: 1,
    group: 'Machines',
  },
  {
    key: 'tree',
    title: 'Idea Tree',
    project: PlayroomStarters.tree,
    slider: 'Reach',
    initial: 73,
    choice: 12,
    group: 'Places',
  },
  {
    key: 'lift',
    title: 'Sky Lift',
    project: PlayroomStarters.lift,
    slider: 'Sag',
    initial: 65,
    choice: 2,
    group: 'Paths',
  },
  {
    key: 'bug',
    title: 'Bug Club',
    build: butterfly,
    slider: 'Flare',
    initial: 61,
    choice: 2,
    group: 'Nature',
  },
  {
    key: 'tape',
    title: 'Mixtape',
    build: tape,
    slider: 'Wind',
    initial: 69,
    choice: 6,
    group: 'Machines',
  },
  {
    key: 'city',
    title: 'Skyline',
    build: city,
    slider: 'Height',
    initial: 56,
    choice: 3,
    group: 'Places',
  },
  {
    key: 'snail',
    title: 'Snail Mail',
    build: snail,
    slider: 'Curl',
    initial: 35,
    choice: 4,
    group: 'Nature',
  },
  {
    key: 'comic',
    title: 'Panel Pop',
    build: comic,
    slider: 'Shift',
    initial: 34,
    choice: 4,
    group: 'Objects',
  },
  {
    key: 'gears',
    title: 'Clockwork',
    project: PlayroomStarters.gears,
    slider: 'Turn',
    initial: 45,
    choice: 0,
    group: 'Machines',
  },
  {
    key: 'garden',
    title: 'Bloom Box',
    project: PlayroomStarters.garden,
    slider: 'Grow',
    initial: 53,
    choice: 3,
    group: 'Nature',
  },
  {
    key: 'tunnel',
    title: 'Warp Hall',
    build: tunnel,
    slider: 'Depth',
    initial: 51,
    choice: 6,
    group: 'Places',
  },
  {
    key: 'sandwich',
    title: 'Stack Attack',
    build: sandwich,
    slider: 'Stack',
    initial: 66,
    choice: 3,
    group: 'Objects',
  },
  {
    key: 'stars',
    title: 'Night Map',
    build: stars,
    slider: 'Drift',
    initial: 71,
    choice: 3,
    group: 'Paths',
  },
  {
    key: 'robot',
    title: 'Robo Remote',
    build: robot,
    slider: 'Wave',
    initial: 27,
    choice: 1,
    group: 'Machines',
  },
  {
    key: 'books',
    title: 'Book Pile',
    build: shelf,
    slider: 'Lean',
    initial: 70,
    choice: 1,
    group: 'Objects',
  },
  {
    key: 'hive',
    title: 'Hive Mind',
    project: PlayroomStarters.hive,
    slider: 'Spacing',
    initial: 8,
    choice: 6,
    group: 'Nature',
  },
  {
    key: 'keys',
    title: 'Sky Keys',
    build: rainbow,
    slider: 'Rise',
    initial: 68,
    choice: 3,
    group: 'Paths',
  },
  {
    key: 'ship',
    title: 'Drift',
    build: sail,
    slider: 'Wind',
    initial: 65,
    choice: 1,
    group: 'Places',
  },
  {
    key: 'chomp',
    title: 'Chomp!',
    build: monster,
    slider: 'Bite',
    initial: 52,
    choice: 1,
    group: 'Nature',
  },
  {
    key: 'gum',
    title: 'Drop Shop',
    build: sweets,
    slider: 'Twist',
    initial: 31,
    choice: 2,
    group: 'Objects',
  },
  {
    key: 'reef',
    title: 'Reef FM',
    build: fish,
    slider: 'Wave',
    initial: 64,
    choice: 2,
    group: 'Paths',
  },
  {
    key: 'pinball',
    title: 'Tilt Table',
    build: pinball,
    slider: 'Tilt',
    initial: 47,
    choice: 4,
    group: 'Machines',
  },
]
let scene, current, controller, options, selected, value, phone, W, H, points
const states = new Map()
let forcedVariant
function sketchAddress() {
  const params = new URLSearchParams({ value, variant: phone ? 'tall' : 'wide' })
  const choice = scene.project ? controller.report.controls[selected]?.key : selected
  if (choice != null) params.set('selected', choice)
  return '#' + scene.key + '?' + params
}
function syncEditor() {
  if (scene.project)
    $('#editLab').href = '../docs/research/layout-lab/connected.html' + sketchAddress()
}
let noticeTimer
$('#share').onclick = async () => {
  const link = location.href.split('#')[0] + sketchAddress()
  try {
    await navigator.clipboard.writeText(link)
    $('#copied').hidden = false
    $('#status').textContent = 'Link copied'
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => ($('#copied').hidden = true), 2000)
  } catch {
    $('#address').value = link
    $('#shareBox').showModal()
    $('#address').select()
  }
}
$('#editLab').onclick = () => {
  // Keep the current variation on Back, even without a page cache.
  history.replaceState(null, '', sketchAddress())
}

guides.insertAdjacentHTML('afterbegin', icon('guides'))
for (const k of ['prev', 'next', 'reset', 'expand']) $('#' + k).innerHTML = icon(k)
function paint() {
  if (!points?.length) return
  ink.innerHTML = current.draw(points)
  if (!document.body.classList.contains('show')) return
  const { kind, panels, groups, links } = current.layout
  const types = new Set([
    kind,
    ...(groups || []).map((p) => p.kind),
    ...(panels || []).map((p) => p.kind + ' panel'),
  ])
  if (links?.some((l) => l.socket)) types.add('artwork sockets')
  if (links?.every((l) => l.panel)) types.delete(kind)
  if (links?.some((l) => l.pin)) types.add('pins')
  const description = { trail: 'cubic path', drawn: 'custom path', free: 'free placement' }
  $('#technique').textContent = [...types].map((t) => description[t] || t).join(' + ')
  const a = [...board.querySelectorAll('button')]
  const snap = sheet.getBoundingClientRect(),
    scale = W / snap.width
  const boxes = a.map((item, i) => {
    const r = item.getBoundingClientRect(),
      [x, y] = points[i]
    return `<rect x="${(r.left - snap.left) * scale}" y="${(r.top - snap.top) * scale}" width="${
      r.width * scale
    }" height="${r.height * scale}" stroke-dasharray="4 3"/><path d="M${x - 10} ${y}h20M${x} ${
      y - 10
    }v20" stroke-width="2"/><circle cx="${x}" cy="${y}" r="3" fill="white"/>`
  })
  overlay.innerHTML = `<g stroke-width="1.1" stroke="var(--blue)"><path d="M0 0H${W}V${H}H0ZM0 ${
    H / 2
  }H${W}M${W / 2} 0V${H}" stroke-dasharray="6 5"/>${
    current.layout.panels
      ?.map(
        (p) =>
          `<rect x="${p.x}%" y="${p.y}%" width="${p.width}%" height="${p.height}%" stroke-dasharray="3 6"/>`
      )
      .join('') || ''
  }${boxes.join('')}</g>`
}
function locate(report) {
  if (report.reason) {
    points = []
    ink.innerHTML = overlay.innerHTML = ''
    return
  }
  const k = W / sheet.getBoundingClientRect().width
  points = report.locations.map((p) => [k * p.x, k * p.y])
  paint()
}
function select(i, announce = true) {
  if (scene.key === 'fan' && i >= 5) i = (selected + (i === 5 ? -1 : 1) + 5) % 5
  if (scene.key === 'orbit' && i === selected && announce) i = -1
  selected = i
  if (scene.project) {
    controller.select(controller.report.controls[i]?.key)
    syncEditor()
    if (announce) $('#status').textContent = controller.report.controls[i]?.label || scene.title
    return
  }
  const controls = [...board.querySelectorAll('.pr-anchor')]
  controls.forEach((b, j) => {
    if (!b.classList.contains('knob')) b.setAttribute('aria-pressed', String(i === j))
    else b.removeAttribute('aria-pressed')
  })
  current.select?.(i)
  paint()
  if (announce)
    $('#status').textContent = i < 0 ? scene.title : controls[i].getAttribute('aria-label')
}
function rebuild(fresh) {
  const r = page.getBoundingClientRect(),
    portrait = forcedVariant ? forcedVariant === 'tall' : r.width / r.height < 1.06
  const reload = fresh || phone !== portrait
  phone = portrait
  W = phone ? 520 : 1000
  H = phone ? 775 : 580
  const size = Math.min(r.width, (r.height * W) / H, phone ? 740 : 1530)
  sheet.style.width = Math.floor(size) + 'px'
  if (reload) {
    const focusKey = board.contains(document.activeElement) && document.activeElement.dataset.key
    controller?.destroy()
    points = []
    board.classList.toggle('pr-composition', !scene.project)
    sheet.dataset.layout = scene.key
    sheet.toggleAttribute('data-phone', phone)
    for (const el of [ink, overlay]) el.setAttribute('viewBox', `0 0 ${W} ${H}`)
    if (scene.project) {
      ink.replaceChildren()
      overlay.replaceChildren()
      const variant = phone ? 'tall' : 'wide'
      const controls = scene.project[variant].layers.filter((l) => l.type === 'control')
      if (selected >= controls.length) selected = scene.choice
      current = { layout: { kind: 'connected layers' }, draw: () => '' }
      controller = Playroom.connected(
        board,
        { ...scene.project, value, selected: controls[selected]?.key },
        {
          mode: 'presentation',
          variant,
          change(report) {
            points = report.controls.map((l) => [l.center.x, l.center.y])
            paint()
          },
          activate(key) {
            select(controls.findIndex((l) => l.key === key))
          },
        }
      )
    } else {
      current = scene.build()
      board.innerHTML = current.html
      // Compact variants can drop cells or teeth. Never draw a line to an absent control.
      if (selected >= board.querySelectorAll('.pr-anchor').length) selected = scene.choice
      select(selected, false)
      options = {
        wide: { ...current.layout, ratio: (100 * W) / H },
        threshold: 0,
        gap: 1,
        budget: 2,
        change: locate,
      }
      controller = Playroom.direction(board, options)
    }
    if (focusKey)
      (
        board.querySelector('[data-key="' + focusKey + '"]') ||
        board.querySelector('[aria-pressed="true"]') ||
        board.querySelector('button')
      )?.focus({ preventScroll: true })
  }
  controller.refresh()
  syncEditor()
}
function adjust(v) {
  value = v
  dial.value = v
  if (scene.project) {
    controller.set(v)
    syncEditor()
    return
  }
  current = scene.build()
  if (current.resizePanels) {
    const template = document.createElement('template')
    template.innerHTML = current.html
    for (const el of template.content.children) {
      const anchor = board.querySelector('[data-key="' + el.dataset.key + '"]')
      anchor.style.width = el.style.width
      anchor.replaceChildren(el.firstElementChild)
    }
  }
  Object.assign(options.wide, current.layout)
  controller.refresh()
  paint()
}
function openPage() {
  const browse = location.hash === '#all'
  if (browse && scene) {
    $('#browseAll').click()
    return
  }
  if (catalog.open) catalog.close()
  if (scene) states.set(scene.key, { selected, value })
  const [key, query] = (location.hash.slice(1) || document.body.dataset.start || '').split('?')
  const params = new URLSearchParams(query)
  forcedVariant = ['tall', 'wide'].includes(params.get('variant')) ? params.get('variant') : null
  let index = Math.max(
    0,
    scenes.findIndex((s) => key === s.key)
  )
  scene = scenes[index]
  $('#editLab').hidden = !scene.project
  const last = !query && states.get(scene.key)
  selected = last?.selected ?? scene.choice
  value = last?.value ?? scene.initial
  if (/^(?:100|[0-9]{1,2})$/.test(params.get('value'))) value = +params.get('value')
  const chosen = params.get('selected')
  if (scene.project && chosen) {
    const artboard =
      forcedVariant || (page.clientWidth / page.clientHeight < 1.06 ? 'tall' : 'wide')
    const i = scene.project[artboard].layers
      .filter((l) => l.type === 'control')
      .findIndex((l) => l.key === chosen)
    if (i >= 0) selected = i
  } else if (!scene.project && /^[0-9]{1,2}$/.test(chosen)) selected = +chosen
  document.title = scene.title + ' · Playroom Wireframes'
  page.setAttribute('aria-label', scene.title)
  $('#status').textContent = scene.title
  $('#counter').textContent = n2(index + 1) + ' / ' + n2(scenes.length)
  $('#prev').href = '#' + scenes[(index + scenes.length - 1) % scenes.length].key
  $('#next').href = '#' + scenes[(index + 1) % scenes.length].key
  $('#name').textContent = scene.title
  syncHearts()
  $('#control label').textContent = scene.slider
  dial.value = value
  rebuild(true)
  if (browse) $('#browseAll').click()
}
dial.oninput = () => adjust(+dial.value)
$('#reset').onclick = () => {
  forcedVariant = null
  rebuild(false)
  adjust(scene.initial)
  select(scene.choice, false)
}
board.onclick = (e) => {
  const b = e.target.closest('.pr-anchor')
  if (b) select([...board.querySelectorAll('.pr-anchor')].indexOf(b))
}
guides.onclick = () => {
  guides.setAttribute('aria-pressed', String(document.body.classList.toggle('show')))
  paint()
}
if (!document.fullscreenEnabled) expand.remove()
expand.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    expand.remove()
  }
}
document.addEventListener('fullscreenchange', () => {
  expand.innerHTML = icon(document.fullscreenElement ? 'shrink' : 'expand')
  expand.title = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
  expand.setAttribute('aria-label', expand.title)
})
addEventListener('keydown', (e) => {
  if (
    catalog.open ||
    $('#shareBox').open ||
    e.target === dial ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey
  )
    return
  if (e.key === 'ArrowRight') $('#next').click()
  if (e.key === 'ArrowLeft') $('#prev').click()
  if (e.key.toLowerCase() === 'g') guides.click()
  if (e.key.toLowerCase() === 'b') $('#browseAll').click()
})
addEventListener('hashchange', openPage)
setupPicker()
openPage()
new ResizeObserver(() => rebuild(false)).observe(page)
