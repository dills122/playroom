import { defineFavorite, defineData } from 'playroom-theme/elements'
import { places, leg, day, addDays, isDate, today, hoursText, gates } from '../lib/data.mjs'
import { plan, saved, log, night, firstDate, way, stops } from '../lib/store.js'
import { $, h, url, mark, plural, undo } from '../lib/dom.js'

const id = $('[data-hut]').dataset.hut, hut = places[id]
const p = () => plan.data.plan
const star = $('#save')
star.setAttribute('aria-pressed', String(saved.has(id)))
star.parentElement.options = { change: (on) => (on ? saved.add(id) : saved.remove(id)) }
defineFavorite(); defineData()

// ---- bunks
const from = $('#from'), party = $('#party')
from.min = today()
const mineAt = p().nights.indexOf(id)
from.value = p().start ? addDays(p().start, Math.max(0, mineAt)) : firstDate()
party.value = p().people
function bunks() {
  const ok = mark(from, !isDate(from.value) ? 'Choose a date.' : from.value < today() ? 'That date has passed.' : '')
  $('#nights').replaceChildren(...(ok ? Array.from({ length: 14 }, (_, i) => {
    const date = addDays(from.value, i), n = night(hut, date, Number(party.value))
    const planned = p().start && p().nights.some((x, j) => x === id && addDays(p().start, j) === date)
    return h('li', { 'data-state': n.state, 'data-planned': planned }, h('span', {}, day(date)), h('strong', {}, n.state === 'closed' ? 'Closed' : n.text), planned && h('small', {}, 'On your route'))
  }) : []))
}
from.onchange = bunks
party.onchange = () => { plan.data.plan = { ...p(), people: Number(party.value) }; plan.save(); bunks(); panel() }

// ---- add to route
function panel() {
  const box = $('#add'), now = p(), at = stops({ ...now, to: '' }).at(-1)
  const add = (nights, first, clearEnd) => {
    const old = structuredClone(now)
    plan.data.plan = { ...now, start: now.start || from.value || firstDate(), from: first || now.from, nights: [...now.nights, ...nights], to: clearEnd ? '' : now.to }
    plan.save(); done()
    undo(`${hut.name} added to your route`, () => { plan.data.plan = old; plan.save(); done() })
  }
  const done = () => { panel(); bunks(); dispatchEvent(new Event('hth:change')) }
  const see = h('a', { class: 'pr-button', 'data-tone': 'paper', href: url('plan.html') }, 'Open your route')
  if (now.nights.includes(id)) {
    return box.replaceChildren(h('p', {}, `${hut.name} is night ${now.nights.indexOf(id) + 1} of your route.`), see)
  }
  if (!now.nights.length) {
    const starts = (now.from ? [now.from] : gates.map((g) => g.id)).map((g) => ({ g, path: way(g, id) })).sort((a, b) => a.path.length - b.path.length)
    const { g, path } = starts[0]
    const walk = path.length === 1 ? `${hoursText(leg(g, id).hours)} on foot from ${places[g].name}.` : `From ${places[g].name}, sleeping at ${path.slice(0, -1).map((x) => places[x].name).join(' and ')} on the way.`
    return box.replaceChildren(h('p', {}, path.length === 1 ? 'Make this your first night. ' : 'You need more than one day to get here. ', walk),
      h('button', { type: 'button', class: 'pr-button', id: 'add-hut', onclick: () => add(path, g) }, `Start in ${places[g].name}`))
  }
  const path = way(at, id)
  if (now.nights.length + path.length > 10) return box.replaceChildren(h('p', {}, 'Your route already has as many nights as one booking can hold.'), see)
  const date = now.start && addDays(now.start, now.nights.length + path.length - 1)
  const via = path.slice(0, -1).map((x) => places[x].name)
  box.replaceChildren(
    h('p', {}, via.length ? `${plural(path.length, 'day')} on from ${places[at].name}, sleeping at ${via.join(' and ')} first.` : `${hoursText(leg(at, id).hours)} on from ${places[at].name}, your last stop.`),
    now.to && h('p', { class: 'small' }, `This moves your finish on from ${places[now.to].name}. Choose a new way down afterwards.`),
    h('button', { type: 'button', class: 'pr-button', id: 'add-hut', onclick: () => add(path, '', true) }, `Add for ${date ? day(date) : 'night ' + (now.nights.length + path.length)}`), see)
}

// ---- notes
const mine = log.data.entries.filter((e) => e.hut === id).sort((a, b) => b.date.localeCompare(a.date))
$('#entries').replaceChildren(...(mine.length
  ? mine.map((e) => h('article', { class: 'pr-list-item' }, h('span', {}, h('strong', {}, day(e.date, true)), e.weather === 'Not noted' ? '' : ', ' + e.weather.toLowerCase()), e.note && h('p', {}, e.note)))
  : [h('p', {}, 'Nothing yet. After a stay, ', h('a', { href: url('logbook.html?hut=' + id) }, 'write it in your logbook'), ' and it will show here.')]))
bunks(); panel()
addEventListener('storage', (e) => { if (e.key === 'hut-to-hut.plan') { plan.refresh(); bunks(); panel() } })
