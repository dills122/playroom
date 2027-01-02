// Run the real site in its own viewport. Only the test parent has extra controls.
// Never install a test hook in the shipped page or substitute a Playroom controller.
const frame = $('iframe')
const doc = () => frame.contentDocument
const win = () => frame.contentWindow
const find = selector => doc().querySelector(selector)
const nodes = selector => [...doc().querySelectorAll(selector)]
const style = el => win().getComputedStyle(el)
const paint = () => new Promise(requestAnimationFrame)
const rooms = ['lookout', 'command', 'bunks', 'hangar', 'workshop', 'base']
const findings = []
const check = (...row) => findings.push(row)

async function until(predicate, message) {
  const end = performance.now() + 4000
  while (!predicate()) {
    if (performance.now() > end) throw Error(message)
    await paint()
  }
}

async function visit(go, onArrival) {
  const before = doc()
  go()
  await until(() => {
    if (!doc() || doc() === before) return false
    onArrival?.()
    return doc().readyState === 'complete' && find('html.online') && !find('dialog[open], html.arriving, html.revealing')
  }, 'Navigation did not settle')
  win().addEventListener('error', e => errors.push(e.message))
  doc().addEventListener('pr-error', e => errors.push(e.detail.error.message), true)
  await doc().fonts.ready
  await paint()
}

function motion(enabled) {
  if (find('#motion').ariaPressed !== String(enabled)) find('#motion').click()
}
function select(i, map) {
  const key = rooms[i]
  find((map ? '#pins' : '.rooms') + ' [data-key="' + key + '"]').click()
  for (const area of ['#pins', '.rooms']) {
    check('selection', area, find(area + ' [aria-pressed=true]')?.dataset.key, key)
  }
  for (const a of nodes('.enter-pin, .enter-room')) {
    check('targets', a.className, !a.hidden && a.pathname.endsWith('/' + key + '.html'), true)
  }
}
function resetChecks(link) {
  check('travel', 'cover retired', !!find('dialog[open], .diving, .sealed, .revealing'), false)
  check('focus', 'focus restored to ' + link.className + ' for ' + link.dataset.trip,
    doc().activeElement === link ? 'restored' : doc().activeElement.outerHTML.slice(0, 130), 'restored')
  check('motion', 'retired effects', nodes('.camera,.passage,.transit').flatMap(el => el.getAnimations()).length, 0)
}

function hatches() {
  motion(true)
  const leaves = nodes('.flap')
  const effects = () => leaves.flatMap(el => el.getAnimations()).filter(a => a.transitionProperty === 'transform')
  const pose = () => leaves.flatMap(el => {
    const { a, d, e, f } = new DOMMatrix(style(el).transform.replace('none', ''))
    return [a, d, e, f]
  })
  const start = pose()
  const delta = from => Math.max(...pose().map((v, i) => Math.abs(v - from[i])))
  const view = inside => find(inside ? '[data-view=inside]' : '[data-view=outside]').click()
  async function reverse(ms, twice = false) {
    view(true)
    const active = effects()
    check('motion', 'six hatches and both split pairs', active.length, 8)
    for (const a of active) {
      a.pause()
      a.currentTime = Math.min(ms, a.effect.getComputedTiming().endTime - .01)
    }
    await paint()
    await paint()
    const before = pose()
    view(false)
    if (fault) leaves[0].style.setProperty('transform', 'translateX(310px)', 'important')
    check('motion', 'continuous reversal at ' + ms, delta(before) < 1, true)
    if (twice) {
      // Seek both legs before comparing poses. A running transition can
      // advance during style resolution between the two measurements.
      for (const a of effects()) {
        a.pause()
        a.currentTime = Math.min(70, a.effect.getComputedTiming().endTime - .01)
      }
      await paint()
      await paint()
      const midway = pose()
      view(true)
      check('motion', 'second reversal', delta(midway) < 1, true)
      for (const a of effects()) a.finish()
      await paint()
      check('motion', 'reopened', nodes('.door.open').length, 6)
      view(false)
    }
    for (const a of effects()) a.finish()
    await paint()
    check('motion', 'flush exterior', delta(start) < .01 && !find('.door.open'), true)
  }
  return {
    'Early': () => reverse(22),
    'Midway': () => reverse(423),
    'Last latch': () => reverse(812),
    'Reverse twice': () => reverse(310, true),
  }
}

function flight() {
  motion(true)
  let pin = true, index = 0
  async function interrupt(ms) {
    select(index, pin)
    index = (index + 1) % rooms.length
    const link = find(pin ? '.enter-pin' : '.enter-room')
    link.focus()
    link.click()
    const [camera, passage, doors] = ['.camera', '.passage', '.transit'].map(find)
    const effects = [camera, passage, doors].map(el => el.getAnimations().find(a => a.effect.target === el))
    for (const a of effects) {
      a.pause()
      a.currentTime = Math.min(ms, a.effect.getComputedTiming().endTime - .01)
    }
    await paint()
    await paint()
    if (fault) passage.style.setProperty('opacity', '0', 'important')
    const shade = +style(passage).opacity
    const light = +style(doors).opacity
    const [top, bottom] = nodes('.transit > div').map(el => el.getBoundingClientRect())
    check('motion', 'tree in shadow at ' + ms, ms < 540 ? shade < 1 : shade > .999, true)
    check('motion', 'door light at ' + ms, ms < 600 ? light === 0 : light > 0 && shade > .999, true)
    check('motion', 'no early opening', bottom.top <= top.bottom, true)
    check('motion', 'camera moving', new DOMMatrix(style(camera).transform).a > 1, true)
    const cancel = find('dialog[open] button')
    check('focus', 'cancel receives focus', doc().activeElement === cancel, true)
    cancel.click()
    await paint()
    resetChecks(link)
  }
  return {
    'Approach': () => interrupt(180),
    'Blackout': () => interrupt(570),
    'Door light': () => interrupt(670),
    'Cancel late': () => interrupt(759),
    'Switch entry': () => { pin = !pin; return interrupt(420) },
  }
}

function layout() {
  let index = 0
  select(index, false)
  async function size(width, height) {
    frame.width = width
    frame.height = height
    await paint()
    await paint()
    await paint()
    const entry = find('.enter-pin')
    if (fault) entry.style.setProperty('translate', '200vw 0', 'important')
    const rect = el => el.getBoundingClientRect()
    const link = rect(entry)
    const room = rooms[index]
    check('geometry', 'entry on drawing', link.left >= 0 && link.right <= width && link.height >= 44, true)
    check('geometry', 'document width', doc().documentElement.scrollWidth <= width, true)
    for (const pin of nodes('#pins button')) {
      // The flag can sit on its own room if that room's center stays usable.
      if (pin.dataset.key === room) continue
      const r = rect(pin)
      const overlap = r.left < link.right && r.right > link.left && r.top < link.bottom && r.bottom > link.top
      check('geometry', 'covers ' + pin.dataset.key, overlap, false)
    }
    for (const el of [find('#pins [data-key="' + room + '"]'), entry, find('.enter-room')]) {
      // Scroll just the site. Scrolling the parent can hide the next test action.
      win().scrollBy({ top: rect(el).top + rect(el).height / 2 - win().innerHeight / 2, behavior: 'instant' })
      const r = rect(el)
      const hit = doc().elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      check('geometry', el.className + ' receives click', el.contains(hit), true)
    }
    check('targets', 'selection survives resizing', entry.dataset.trip, room)
  }
  function change(step) {
    index = (index + step + rooms.length) % rooms.length
    select(index, step > 0)
    return size(frame.width, frame.height)
  }
  return {
    'Narrow': () => size(320, 568),
    'Wide': () => size(1080, 730),
    'Rotate': () => +frame.width === 844 ? size(390, 844) : size(844, 390),
    'Next room': () => change(1),
    'Previous room': () => change(-1),
  }
}

function historyTrips() {
  let index = 0, moving = true, pin = false
  motion(moving)
  select(index, pin)
  const entry = () => find(pin ? '.enter-pin' : '.enter-room')
  async function roundTrip() {
    const key = rooms[index]
    const start = entry()
    start.focus()
    if (fault) start.href = rooms[(index + 1) % rooms.length] + '.html'
    let gap = -Infinity
    await visit(() => start.click(), () => {
      if (!find('dialog[open] .transit')) return
      const [top, bottom] = nodes('.transit > div').map(el => el.getBoundingClientRect())
      const next = bottom.top - top.bottom
      if (find('html.revealing')) {
        check('motion', 'doors open in one direction', next >= gap - 1, true)
      } else {
        check('motion', 'covered while loading', next <= 0 && top.top <= 0 && bottom.bottom >= win().innerHeight, true)
      }
      gap = next
    })
    check('travel', 'destination', doc().body.dataset.page, key)
    check('travel', 'motion preference', !!find('html.enabled'), moving)
    check('travel', 'current room', find('nav [aria-current=page]')?.dataset.room, key)
    check('travel', 'no self-link', !!find('nav [aria-current=page][href]'), false)
    await visit(() => win().history.back())
    // The destination can be complete before pageshow restores the opener.
    // Never mistake focus on some other control for a successful return.
    const end = performance.now() + 500
    while (doc().activeElement === doc().body && performance.now() < end) await paint()
    check('travel', 'returned to map', doc().body.dataset.page, 'tree')
    check('travel', 'restored URL', new URL(doc().URL).searchParams.get('room'), key)
    check('travel', 'restored selection', find('#pins [aria-pressed=true]')?.dataset.key, key)
    resetChecks(entry())
  }
  return {
    'Enter and back': roundTrip,
    'Change room': () => {
      index = (index + 1) % rooms.length
      pin = !pin
      select(index, pin)
    },
    'Cancel trip': async () => {
      motion(true)
      const link = entry()
      link.focus()
      link.click()
      await paint()
      find('dialog[open] button').click()
      await paint()
      resetChecks(link)
      motion(moving)
    },
    'Toggle motion': () => {
      moving = !moving
      find('#motion').click()
      check('travel', 'motion toggled', !!find('html.enabled'), moving)
    },
  }
}

async function fieldFile() {
  motion(false)
  select(1, false)
  await visit(() => find('.enter-room').click())
  const titles = ['Deep Freeze', 'Lunch Rush', 'Extra Minute']
  let choice = 0, saved = null
  function verify() {
    check('persistence', 'mission', find('#name').textContent, titles[choice])
    check('persistence', 'packed', find('.kit span').textContent, saved === null ? '0/5' : '1/5')
    check('persistence', 'briefing', new URL(find('.read').href).searchParams.get('op'), String(choice))
  }
  return {
    'Choose mission': () => {
      choice = (choice + 1) % titles.length
      find('[data-step="1"]').click()
      verify()
    },
    'Save mission': () => {
      saved = choice
      find('#save').click()
      verify()
    },
    'Field file': async () => {
      await visit(() => find('.kit').click())
      const edit = nodes('.edits a').find(a => a.pathname.endsWith('/command.html'))
      if (fault) edit.querySelector('strong').textContent = 'Lost'
      check('persistence', 'saved, not previewed', edit.querySelector('strong').textContent, (titles[saved] || 'Choose') + ' ›')
      check('persistence', 'file progress', find('progress').value, saved === null ? 0 : 1)
      check('targets', 'no duplicate field file link', !!find('.kit, nav [aria-current=page][href]'), false)
      await visit(() => edit.click())
      choice = saved ?? 0
      verify()
    },
    'Reload': async () => {
      await visit(() => win().location.reload())
      verify()
    },
  }
}

const suites = { hatches, flight, layout, history: historyTrips, file: fieldFile }
const suite = Object.keys(suites).find(key => params.has(key))
await visit(() => { frame.src = '../../after-school/sector-v/' })
const actions = await suites[suite]()
const act = observe(report => {
  for (const row of findings) report(...row)
  // A child resize must never strand the generator on an inaccessible toolbar.
  for (const button of all('#tools button')) {
    const r = button.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    report('geometry', button.id + ' reachable', button.contains(hit), true)
  }
})
for (const [label, run] of Object.entries(actions)) {
  const button = document.createElement('button')
  button.textContent = label
  button.id = label.toLowerCase().replaceAll(' ', '-')
  button.onclick = () => {
    if (document.body.dataset.settled !== 'yes') return
    findings.length = 0
    act(label, Promise.resolve().then(run))
  }
  $('#tools').append(button)
}
