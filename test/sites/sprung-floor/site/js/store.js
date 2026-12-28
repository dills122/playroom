// One Playroom save slot owns bookings, footwork and preferences. Stars are a separate keyed collection.
;(() => {
  const $ = (selector, root = document) => root.querySelector(selector)
  const KEY = 'sprung-floor.card', STARS = 'sprung-floor.stars'
  const okBooking = (b) => b && typeof b.id === 'string' && Floor.byId(b.classId) && /^\d{4}-\d\d-\d\d$/.test(b.date) &&
    ['lead', 'follow', 'either'].includes(b.role) && [1, 2].includes(b.places) && [0, 1, 2].includes(b.shoes) && typeof b.name === 'string'

  const slot = Playroom.saveSlot(KEY,
    { bookings: [], steps: [], learned: [], role: 'lead', name: '', recent: '' },
    { sets: ['steps', 'learned'], latest: ['role', 'name', 'recent'], notice: $('#storage'), validate: (d) => d.bookings.every(okBooking) })

  const stars = Playroom.collection(Floor.classes.map((c) => c.id), { key: STARS, notice: $('#star-storage') })

  let saving = 0, behind = false
  const painters = []
  const paint = () => painters.forEach((draw) => draw())

  // Runs an edit and saves it. If another tab changed the bookings meanwhile, repeat the same edit on its copy.
  async function edit(change) {
    change(slot.data)
    paint()
    saving++
    let ok = await slot.saveAsync()
    for (let tries = 0; !ok && slot.conflicts.bookings && tries < 3; tries++) {
      slot.data.bookings.splice(0, Infinity, ...slot.conflicts.bookings)
      change(slot.data)
      slot.keep('bookings')
      ok = await slot.saveAsync()
      paint()
    }
    saving--
    if (behind) follow()
    return ok
  }
  function follow() {
    behind = saving > 0
    if (behind || !['saved', 'empty'].includes(slot.status)) return
    slot.refresh()
    paint()
  }
  addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) follow()
    if (event.key === STARS || event.key === null) { stars.refresh(); paint() }
  })
  // Pages restored by Back keep their old memory, so read the latest copy again.
  addEventListener('pageshow', (event) => { if (event.persisted) { stars.refresh(); follow(); paint() } })

  const today = () => Floor.iso(new Date())
  const upcoming = () => slot.data.bookings.filter((b) => b.date >= today())
    .sort((a, b) => (a.date + Floor.byId(a.classId).start).localeCompare(b.date + Floor.byId(b.classId).start))
  const left = (c, date, except) => c.size - Floor.taken(c, date) -
    slot.data.bookings.filter((b) => b.classId === c.id && b.date === date && b.id !== except).reduce((n, b) => n + b.places, 0)

  // Two classes that overlap on the same night can't both be danced.
  function clash(c, date, except) {
    const from = Floor.minutes(c.start), to = from + c.mins
    return slot.data.bookings.find((b) => {
      if (b.id === except || b.date !== date) return false
      const other = Floor.byId(b.classId), start = Floor.minutes(other.start)
      return start < to && from < start + other.mins
    })
  }

  const el = (tag, props = {}, ...children) => {
    const node = document.createElement(tag)
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue
      if (key === 'html') node.innerHTML = value
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value)
      else node.setAttribute(key === 'cls' ? 'class' : key, value === true ? '' : value)
    }
    node.append(...children.flat().filter((c) => c != null))
    return node
  }
  const say = (message, options) => $('pr-toast')?.controller?.push(message, options)

  const count = $('#card-count')
  painters.push(() => {
    const n = upcoming().length
    count.textContent = n || ''
    count.hidden = !n
    count.nextElementSibling.textContent = n ? `, ${n} booked` : ''
  })
  Object.assign(Floor, { $, el, slot, stars, edit, upcoming, left, clash, today, toast: say, repaint: paint, onPaint(draw) { painters.push(draw); draw() } })
  paint()
})()
