;(() => {
  const { $, el, slot, stars } = Floor
  const tabs = ['booked', 'starred', 'footwork']
  const bar = $('pr-tabs')
  const wanted = () => Math.max(0, tabs.indexOf(location.hash.slice(1)))
  bar.options = { active: wanted(), change(i) {
    const url = location.pathname + location.search + (i ? '#' + tabs[i] : '')
    if (tabs[i] !== (location.hash.slice(1) || 'booked')) history.replaceState(null, '', url)
  } }
  addEventListener('hashchange', () => bar.controller?.select(wanted()))

  const just = new URLSearchParams(location.search).get('booked')
  const roles = { lead: 'Leading', follow: 'Following', either: 'Lead or follow' }

  Floor.onPaint(() => {
    const list = Floor.upcoming(), fresh = list.find((b) => b.id === just)
    const ok = $('#confirmed')
    ok.hidden = !fresh
    if (fresh) {
      const c = Floor.byId(fresh.classId)
      $('#confirmed-text').textContent = `${c.name}, ${Floor.say(fresh.date)} at ${Floor.clock(c.start)} in the ${c.room.toLowerCase()}. Give the name ${fresh.name} at the door and bring ${Floor.money(Floor.cost(fresh))}.`
    }
    $('#none').hidden = !!list.length
    $('#some').hidden = !list.length
    $('#n-booked').textContent = list.length
    const total = list.reduce((n, b) => n + Floor.cost(b), 0), places = list.reduce((n, b) => n + b.places, 0)
    $('#totals').replaceChildren(
      ...[[list.length, list.length === 1 ? 'class' : 'classes'], [places, places === 1 ? 'place' : 'places'], [Floor.money(total), 'to pay at the door']]
        .map(([n, t]) => el('li', {}, el('b', {}, n), t)))
    $('#rows').replaceChildren(...list.map((b) => {
      const c = Floor.byId(b.classId)
      return el('tr', { 'data-id': b.id },
        el('td', { 'data-sort-value': b.date + c.start }, el('b', {}, b.date === Floor.today() ? 'Tonight' : Floor.say(b.date, 'short')), el('span', {}, Floor.clock(c.start))),
        el('td', { 'data-sort-value': c.name }, el('a', { href: 'class.html?id=' + c.id }, c.name),
          el('span', {}, `${roles[b.role]}, ${b.places === 1 ? 'one place' : 'two places'}${b.shoes ? `, ${b.shoes} ${b.shoes === 1 ? 'pair' : 'pairs'} of shoes` : ''}`)),
        el('td', { 'data-sort-value': Floor.cost(b) }, Floor.money(Floor.cost(b))),
        el('td', {}, el('div', { cls: 'actions' },
          el('button', { type: 'button', cls: 'pr-button', 'data-tone': 'paper', 'aria-label': `Change ${c.name}`, onclick: () => change(b.id) }, 'Change'),
          el('button', { type: 'button', cls: 'pr-button', 'data-tone': 'paper', 'aria-label': `Cancel ${c.name}`, onclick: () => cancel(b) }, 'Cancel'))))
    }))
    const past = slot.data.bookings.filter((b) => b.date < Floor.today()).length
    $('#past').hidden = !past
    $('#past').textContent = `${past} earlier ${past === 1 ? 'class' : 'classes'} danced here.`
  })

  async function cancel(b) {
    const ok = await Floor.edit((d) => {
      const i = d.bookings.findIndex((x) => x.id === b.id)
      if (i >= 0) d.bookings.splice(i, 1)
    })
    $('#booked-title').focus()
    if (!ok) return
    Floor.toast(`${Floor.byId(b.classId).name} cancelled.`, { dismiss: true, action: { label: 'Undo', run: () => {
      if (Floor.left(Floor.byId(b.classId), b.date) < b.places || Floor.clash(Floor.byId(b.classId), b.date))
        return Floor.toast('That date is taken now, so it could not be put back.')
      Floor.edit((d) => { if (!d.bookings.some((x) => x.id === b.id)) d.bookings.push(b) })
    } } })
  }

  const dialog = $('#change'), form = $('#change-form')
  let editing
  function change(id) {
    const b = slot.data.bookings.find((x) => x.id === id)
    if (!b) return
    editing = b
    $('#change-title').textContent = Floor.byId(b.classId).name
    Floor.bookingFields($('#change-fields'), Floor.byId(b.classId), b)
    dialog.controller.open()
  }
  $('#keep').onclick = () => dialog.controller.close()
  form.onsubmit = async (event) => {
    event.preventDefault()
    const v = Floor.checkBooking(form, Floor.byId(editing.classId))
    if (!v) return
    const { id } = editing
    dialog.controller.close()
    const ok = await Floor.edit((d) => {
      const i = d.bookings.findIndex((x) => x.id === id)
      if (i >= 0) d.bookings[i] = { ...d.bookings[i], ...v }
    })
    // Rows are redrawn, so return to the same booking's button.
    $(`[data-id="${id}"] button`)?.focus()
    Floor.toast(ok ? 'Booking changed.' : 'This browser would not save the change.')
  }

  Floor.onPaint(() => {
    const mine = Floor.classes.filter((c) => stars.has(c.id))
    $('#n-starred').textContent = mine.length
    $('#no-stars').hidden = !!mine.length
    $('#stars').replaceChildren(...mine.map((c) => el('li', { cls: 'starred' },
      el('span', { cls: 'mini', html: Floor.diagram(c.dance) }),
      el('span', { cls: 'what' }, el('a', { href: 'class.html?id=' + c.id }, c.name), `${c.night}s, ${Floor.clock(c.start)}, ${Floor.money(c.price)}`),
      el('button', { type: 'button', cls: 'pr-button', 'data-tone': 'paper', 'aria-label': `Remove star from ${c.name}`, async onclick() {
        await stars.removeAsync(c.id)
        drawAgain()
        $('#starred-title').focus()
      } }, 'Remove'))))
  })
  // Stars live outside the save slot, so repaint through an empty edit's painters.
  const drawAgain = () => Floor.repaint()

  Floor.onPaint(() => {
    $('#feet').replaceChildren(...Object.entries(Floor.dances).map(([id, d]) => {
      const n = slot.data.steps.filter((s) => s.startsWith(id + ':')).length, known = slot.data.learned.includes(id)
      return el('li', { cls: 'starred' }, el('span', { cls: 'mini', html: Floor.diagram(id) }),
        el('span', { cls: 'what' }, el('a', { href: 'steps.html?dance=' + id }, d.name),
          el('progress', { cls: 'pr-progress', max: d.steps.length, value: known ? d.steps.length : n, 'aria-label': `${d.name} steps walked` })),
        el('span', { cls: 'pr-chip', 'data-tone': known ? 'mint' : 'sky' }, known ? 'Learned' : n ? `${n} of ${d.steps.length}` : 'Not yet'))
    }))
    $('#n-feet').textContent = slot.data.learned.length
  })
})()
