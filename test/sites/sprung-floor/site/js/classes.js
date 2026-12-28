;(() => {
  const { $, el, stars } = Floor
  const only = $('#only-starred')
  const params = new URLSearchParams(location.search)
  only.checked = params.get('starred') === '1'

  function star(c) {
    const button = el('button', { type: 'button', cls: 'pr-favorite', 'data-action': 'star', 'data-position': 'corner',
      'aria-label': `Star ${c.name}`, 'data-on': '★', 'data-off': '☆' })
    stars.mark(button, c.id)
    button.onclick = async () => {
      const saving = stars.toggleAsync(c.id)
      await saving
      if (only.checked) {
        list.update()
        if (!button.isConnected) $('#found').focus()
      } else stars.mark(button, c.id)
    }
    return button
  }
  function render(c) {
    const date = Floor.dates(c)[0], left = Floor.left(c, date)
    return el('li', { cls: 'pr-card poster' },
      el('div', { cls: 'plate', html: Floor.diagram(c.dance) }), star(c),
      el('div', { cls: 'pr-cluster tags' }, el('span', { cls: 'pr-chip', 'data-tone': c.solo === 'yes' ? 'mint' : 'rose' }, c.solo === 'yes' ? 'Come alone' : 'Bring a partner'),
        el('span', { cls: 'pr-chip', 'data-tone': 'sky' }, c.level)),
      el('h2', {}, el('a', { href: 'class.html?id=' + c.id,
        // Not awaited: Playroom holds this link until the save lands.
        onclick: () => { Floor.edit((d) => { d.recent = c.id }) } }, c.name)),
      el('p', {}, `${c.night}s, ${Floor.clock(c.start)} with ${c.teacher}`),
      el('p', { cls: 'foot' }, el('b', {}, Floor.money(c.price)),
        el('span', { cls: left > 0 ? '' : 'full' }, left > 0 ? `${left} left on ${Floor.say(date, 'short')}` : `Full on ${Floor.say(date, 'short')}`)))
  }
  const list = Playroom.catalog(Floor.classes, {
    list: $('#list'), empty: $('#empty'), search: $('#search'), sort: $('#sort'),
    filters: { dance: $('#dance'), night: $('#night'), level: $('#level'), solo: $('#solo') },
    rankBy: 'name', plurals: true, saved: stars, only: () => only.checked, params, render,
    change(found) {
      $('#found').textContent = `${found.length} of ${Floor.classes.length} classes`
      if (only.checked) params.set('starred', '1')
      else params.delete('starred')
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''))
    },
  })
  list.update()
  only.onchange = () => list.update()
  $('#clear').onclick = () => { $('#filters').reset(); $('#search').focus() }
  let first = true
  Floor.onPaint(() => { if (!first) list.update(); first = false })
})()
