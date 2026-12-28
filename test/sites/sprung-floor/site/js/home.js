;(() => {
  const { $, el, slot, stars } = Floor
  $('#hero-floor').innerHTML = Floor.diagram('waltz', { title: 'Footstep diagram of the waltz box step, six numbered soles joined by dashed lines' })

  // Next classes in the building, soonest first.
  const next = Floor.classes.map((c) => ({ c, date: Floor.dates(c)[0] }))
    .sort((a, b) => (a.date + a.c.start).localeCompare(b.date + b.c.start)).slice(0, 5)
  Floor.onPaint(() => $('#next').replaceChildren(...next.map(({ c, date }) => {
    const left = Floor.left(c, date)
    return el('li', {}, el('a', { cls: 'pr-list-item evening', href: 'class.html?id=' + c.id },
      el('span', { cls: 'when' }, el('b', {}, date === Floor.today() ? 'Tonight' : Floor.say(date, 'short')), Floor.clock(c.start)),
      el('span', { cls: 'what' }, el('b', {}, c.name), `${c.level}, ${c.teacher}`),
      el('span', { cls: 'places' + (left > 0 ? '' : ' full') }, left > 0 ? `${left} left` : 'Full')))
  })))

  Floor.onPaint(() => {
    const mine = Floor.upcoming()[0]
    const known = slot.data.learned.length, total = Object.keys(Floor.dances).length
    const box = $('#yours')
    const recent = Floor.byId(slot.data.recent)
    box.replaceChildren(
      mine
        ? el('div', { cls: 'pr-stack' }, el('p', {}, 'Next on your card'),
            el('p', { cls: 'big' }, Floor.byId(mine.classId).name),
            el('p', {}, `${Floor.say(mine.date)}, ${Floor.clock(Floor.byId(mine.classId).start)}`),
            el('a', { cls: 'pr-button', href: 'card.html' }, 'Open your card'))
        : el('div', { cls: 'pr-stack' }, el('p', { cls: 'big' }, 'Your dance card is empty.'),
            el('p', {}, 'Every beginner class welcomes complete strangers to dancing.'),
            el('a', { cls: 'pr-button', href: 'classes.html?level=Beginner' }, 'Find a beginner class')),
      el('ul', { cls: 'tally' },
        el('li', {}, el('a', { href: 'steps.html' }, `${known} of ${total} dances learned`)),
        el('li', {}, el('a', { href: 'card.html#starred' }, `${stars.size} starred ${stars.size === 1 ? 'class' : 'classes'}`)),
        recent ? el('li', {}, 'Last looked at ', el('a', { href: 'class.html?id=' + recent.id }, recent.name)) : null))
  })

  $('#dances').replaceChildren(...Object.entries(Floor.dances).map(([id, d]) => {
    const count = Floor.classes.filter((c) => c.dance === id).length
    return el('li', {}, el('a', { cls: 'dance', href: 'steps.html?dance=' + id },
      el('span', { cls: 'mini', html: Floor.diagram(id) }), el('b', {}, d.name), el('span', {}, `${d.figure}, ${d.steps.length} steps`)),
      el('a', { cls: 'sub', href: 'classes.html?dance=' + id }, `${count} ${count === 1 ? 'class' : 'classes'} a week`))
  }))
})()
