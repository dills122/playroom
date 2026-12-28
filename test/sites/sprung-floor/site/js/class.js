;(() => {
  const { $, el, slot, stars } = Floor
  const c = Floor.byId(new URLSearchParams(location.search).get('id'))
  if (!c) {
    document.title = 'Class not found · The Sprung Floor'
    $('#missing').hidden = false
    return
  }
  $('#found').hidden = false
  document.title = c.name + ' · The Sprung Floor'
  $('#crumb').textContent = $('#name').textContent = c.name
  $('#plate').innerHTML = Floor.diagram(c.dance, { title: `Footsteps for the ${c.danceName.toLowerCase()}, ${Floor.dances[c.dance].figure.toLowerCase()}` })
  $('#blurb').textContent = c.blurb
  $('#when').textContent = `${c.night}s at ${Floor.clock(c.start)}, ${c.mins} minutes`
  $('#where').textContent = c.room
  $('#who').textContent = c.teacher
  $('#price').textContent = `${Floor.money(c.price)} a person, paid at the door`
  $('#level').textContent = c.level + (c.solo === 'yes' ? '. Come alone or together, we swap partners' : '. Come with a partner, couples stay together')
  $('#learn').replaceChildren(...c.learn.map((t) => el('li', {}, t)))
  $('#bring').textContent = c.bring
  $('#practise').href = 'steps.html?dance=' + c.dance
  $('#practise').textContent = `Practise the ${c.danceName.toLowerCase()} at home`

  const star = $('#star'), button = star.querySelector('button')
  const face = () => { stars.mark(button, c.id) }
  button.setAttribute('aria-label', 'Star ' + c.name)
  // Setting options binds the star again and puts back its original aria-pressed, so paint once it is ready.
  star.addEventListener('pr-ready', face)
  star.options = { change: async () => {
    await stars.toggleAsync(c.id)
    face()
    Floor.toast(stars.has(c.id) ? 'Starred. Find it on your card.' : 'Star removed.')
  } }
  Floor.onPaint(face)

  const form = $('#book')
  Floor.bookingFields($('#fields'), c, { role: slot.data.role, name: slot.data.name, places: c.solo === 'yes' ? 1 : 2, shoes: 0 })
  Floor.onPaint(() => {
    Floor.refreshDates(form, c)
    const mine = Floor.upcoming().filter((b) => b.classId === c.id)
    $('#already').hidden = !mine.length
    $('#already').replaceChildren('You are booked for ' + mine.map((b) => Floor.say(b.date)).join(' and ') + '. ', el('a', { href: 'card.html' }, 'See your card'))
  })

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    const values = Floor.checkBooking(form, c)
    if (!values) return
    const submit = $('#submit')
    submit.disabled = true
    const booking = { id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), classId: c.id, ...values }
    const ok = await Floor.edit((d) => {
      if (!d.bookings.some((b) => b.id === booking.id)) d.bookings.push(booking)
      d.role = values.role
      d.name = values.name
    })
    submit.disabled = false
    if (ok) location.assign('card.html?booked=' + booking.id)
    else Floor.showErrors(form, [['', 'This browser would not save the booking. Keep the page open, free some storage and try again.']])
  })
})()
