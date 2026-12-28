// Booking fields shared by the class page and the "change" dialog on the dance card.
;(() => {
  const { $, el } = Floor
  let uid = 0

  function field(label, name, control, hint) {
    const id = `f${++uid}-${name}`
    control.id = id
    control.name = name
    control.className = 'pr-input'
    control.setAttribute('aria-describedby', id + '-e' + (hint ? ` ${id}-h` : ''))
    return el('div', { cls: 'pr-field' }, el('label', { for: id }, label), control,
      hint ? el('span', { id: id + '-h', cls: 'hint' }, hint) : null, el('span', { id: id + '-e', cls: 'pr-error', 'data-error': name }))
  }
  const select = (options, value) => {
    const node = el('select', {}, options.map(([v, text]) => el('option', { value: v }, text)))
    if (value != null) node.value = String(value)
    return node
  }

  Floor.bookingFields = function (root, c, now) {
    root.replaceChildren(
      el('div', { cls: 'pr-notice summary', 'data-tone': 'danger', tabindex: '-1', hidden: true }),
      el('fieldset', {}, el('legend', {}, 'Which date?'), el('div', { cls: 'dates' }), el('span', { cls: 'pr-error', 'data-error': 'date', id: `d${++uid}` })),
      el('fieldset', {}, el('legend', {}, 'You will dance as'), el('div', { cls: 'pr-cluster roles' },
        [['lead', 'Leader'], ['follow', 'Follower'], ['either', 'Happy to swap']].map(([v, t]) =>
          el('label', { cls: 'pr-choice' }, el('input', { type: 'radio', name: 'role', value: v, checked: v === now.role }), t)))),
      field('Name for the door', 'name', el('input', { type: 'text', autocomplete: 'name', maxlength: 60, value: now.name || '' })),
      el('div', { cls: 'pair' },
        field('Places', 'places', select([[1, 'Just me'], [2, 'Two of us']], now.places)),
        field('Hire shoes', 'shoes', select([[0, 'No thanks'], [1, `1 pair, ${Floor.money(Floor.SHOES)}`], [2, `2 pairs, ${Floor.money(Floor.SHOES * 2)}`]], now.shoes))),
      el('p', { cls: 'due', role: 'status' }))
    const form = root.closest('form')
    form.noValidate = true
    form.booking = now
    form.oninput = () => due(form, c)
    Floor.refreshDates(form, c)
    due(form, c)
  }
  const read = (form) => {
    const f = new FormData(form)
    return { date: f.get('date') || '', role: f.get('role'), name: String(f.get('name')).trim().replace(/\s+/g, ' '), places: Number(f.get('places')), shoes: Number(f.get('shoes')) }
  }
  function due(form, c) {
    $('.due', form).textContent = `To pay at the door: ${Floor.money(Floor.cost({ ...read(form), classId: c.id }))}`
  }

  // Redrawn whenever the card changes, here or in another tab, keeping the visitor's choice.
  Floor.refreshDates = function (form, c) {
    const chosen = new FormData(form).get('date') || form.booking.date
    const focused = document.activeElement?.name === 'date' && document.activeElement.value
    const except = form.booking.id
    $('.dates', form).replaceChildren(...Floor.dates(c).map((date) => {
      const left = Floor.left(c, date, except)
      const label = el('label', { cls: 'pr-choice' },
        el('input', { type: 'radio', name: 'date', value: date, checked: date === chosen && left > 0, disabled: left < 1 }),
        el('span', {}, el('b', {}, Floor.say(date, 'short')), left > 0 ? `${left} ${left === 1 ? 'place' : 'places'} left` : 'Full'))
      return label
    }))
    if (focused) $(`[value="${focused}"]`, form)?.focus()
  }

  Floor.showErrors = function (form, errors) {
    for (const slot of form.querySelectorAll('[data-error]')) {
      const hit = errors.find(([name]) => name === slot.dataset.error)
      slot.textContent = hit ? hit[1] : ''
      const inputs = [...form.elements].filter((i) => i.name === slot.dataset.error)
      for (const input of inputs) hit ? input.setAttribute('aria-invalid', 'true') : input.removeAttribute('aria-invalid')
      if (slot.dataset.error === 'date') for (const input of inputs) input.setAttribute('aria-describedby', slot.id)
    }
    const box = $('.summary', form), general = errors.find(([name]) => !name)
    box.hidden = !general
    box.replaceChildren(...(general ? general.slice(1) : []))
    if (general) box.focus()
    else if (errors.length) [...form.elements].find((i) => i.name === errors[0][0] && !i.disabled)?.focus()
  }

  // Returns clean values, or shows what is wrong and returns null.
  Floor.checkBooking = function (form, c) {
    const v = read(form), errors = [], except = form.booking.id
    if (!v.date) errors.push(['date', 'Choose a date.'])
    if (v.name.length < 2) errors.push(['name', 'Enter the name we should look for at the door.'])
    if (v.date) {
      const left = Floor.left(c, v.date, except)
      if (v.places > left) errors.push(['places', left === 1 ? 'Only one place is left on that date.' : 'That date has just filled up. Choose another.'])
    }
    if (c.solo === 'no' && v.places < 2) errors.push(['places', 'Couples stay together in this class, so book two places.'])
    if (v.shoes > v.places) errors.push(['shoes', 'That is more shoes than dancers.'])
    const other = !errors.length && Floor.clash(c, v.date, except)
    if (other) {
      const o = Floor.byId(other.classId)
      errors.push(['', o === c ? 'You already have a booking for this date. ' : `This overlaps ${o.name} at ${Floor.clock(o.start)}, which is already on your card. `,
        el('a', { href: 'card.html' }, 'Change it on your card')])
    }
    Floor.showErrors(form, errors)
    return errors.length ? null : v
  }
})()
