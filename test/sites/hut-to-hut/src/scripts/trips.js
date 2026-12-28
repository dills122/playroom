import { defineDialog } from 'playroom-theme/elements'
import { places, day, addDays, money, today } from '../lib/data.mjs'
import { bookings, plan, log, cost, uid, firstDate } from '../lib/store.js'
import { $, h, url, hutUrl, plural, undo, toast } from '../lib/dom.js'
defineDialog()
const host = $('#cancel'), box = host.querySelector('dialog')
const lastDay = (b) => addDays(b.start, b.nights.length)
let target

function pass(b) {
  const past = lastDay(b) < today()
  const written = b.nights.every((n, i) => log.data.entries.some((e) => e.hut === n.hut && e.date === addDays(b.start, i)))
  return h('article', { class: 'pass', id: b.id, 'aria-labelledby': b.id + '-t' },
    h('header', {}, h('div', {}, h('h2', { class: 'pr-heading sub', id: b.id + '-t' }, `${places[b.from].name} to ${places[b.to].name}`), h('p', {}, `${day(b.start, true)}, ${plural(b.nights.length, 'night')}, ${plural(b.people, 'walker')}`)), h('p', { class: 'ref' }, h('small', {}, 'Hut pass'), h('strong', {}, b.id))),
    h('ol', { class: 'stay' }, b.nights.map((n, i) => h('li', {}, h('span', {}, h('small', {}, day(addDays(b.start, i))), h('a', { href: hutUrl(n.hut) }, places[n.hut].name)), h('span', {}, n.supper ? 'Bunk and supper' : 'Bunk only')))),
    h('dl', { class: 'review' }, h('dt', {}, 'Name'), h('dd', {}, b.lead), h('dt', {}, 'First arrival'), h('dd', {}, b.arrive), b.wish && [h('dt', {}, 'Note'), h('dd', {}, b.wish)], h('dt', {}, 'To pay at the huts'), h('dd', {}, money(cost(b)))),
    h('footer', { class: 'pr-cluster' },
      past ? h('button', { type: 'button', class: 'pr-button', disabled: written, onclick: () => write(b) }, written ? 'In your logbook' : 'Add nights to logbook')
        : h('a', { class: 'pr-button', href: url('packing.html') }, 'Pack for this trip'),
      h('button', { type: 'button', class: 'pr-button', 'data-tone': 'paper', onclick: () => print(b.id) }, 'Print pass'),
      h('button', { type: 'button', class: 'pr-button', 'data-tone': 'paper', onclick: () => again(b) }, 'Plan it again'),
      !past && h('button', { type: 'button', class: 'link', 'data-action': 'cancel', onclick: () => ask(b) }, 'Cancel trip')))
}
function print(id) {
  document.querySelectorAll('.pass').forEach((el) => el.toggleAttribute('data-print', el.id === id))
  window.print()
}
function again(b) {
  const old = plan.data.plan
  if (old.nights.length) sessionStorage.setItem('hut-to-hut.replaced', JSON.stringify(old))
  plan.data.plan = { start: b.start > today() ? addDays(lastDay(b), 1) : firstDate(), people: b.people, from: b.from, nights: b.nights.map((n) => n.hut), to: b.to }
  plan.save(); location.assign(url('plan.html'))
}
function write(b) {
  for (const [i, n] of b.nights.entries()) {
    const date = addDays(b.start, i)
    if (!log.data.entries.some((e) => e.hut === n.hut && e.date === date)) log.data.entries.push({ id: uid(), hut: n.hut, date, weather: 'Not noted', note: '' })
  }
  if (log.save()) toast(plural(b.nights.length, 'night') + ' added to your logbook')
  paint()
}
function ask(b) {
  target = b
  $('#cancel-text').textContent = `${plural(b.nights.length, 'night')} from ${day(b.start, true)} for ${plural(b.people, 'walker')}. The bunks go to other walkers.`
  host.controller.open()
}
box.addEventListener('close', () => {
  if (box.returnValue !== 'cancel') return
  box.returnValue = ''
  const b = target, at = bookings.data.list.findIndex((x) => x.id === b.id)
  bookings.data.list.splice(at, 1)
  bookings.save(); paint()
  $('h1').tabIndex = -1; $('h1').focus()
  undo('Trip cancelled', () => { bookings.data.list.splice(at, 0, b); bookings.save(); paint(); document.getElementById(b.id)?.querySelector('a, button').focus() })
})
function paint() {
  const list = [...bookings.data.list].sort((a, b) => a.start.localeCompare(b.start))
  const old = list.filter((b) => lastDay(b) < today()), now = list.filter((b) => lastDay(b) >= today())
  $('#list').replaceChildren(...(list.length ? [...now.map(pass), old.length && h('h2', { class: 'pr-heading sub' }, 'Walked'), ...old.reverse().map(pass)].filter(Boolean)
    : [h('div', { class: 'pr-card pr-stack empty' }, h('p', {}, 'No bunks booked yet. When you book a route, its hut pass is kept here.'), h('p', {}, h('a', { class: 'pr-button', href: url('plan.html') }, plan.data.plan.nights.length ? 'Go on with your route' : 'Plan a route')))]))
  dispatchEvent(new Event('hth:change'))
}
paint()
const id = location.hash.slice(1), fresh = bookings.data.list.find((b) => b.id === id)
if (new URLSearchParams(location.search).has('new') && fresh) {
  const note = $('#fresh')
  note.hidden = false
  note.append(h('strong', {}, 'Your bunks are held. '), `${fresh.lead}, your pass is ${fresh.id}. The first warden expects you on ${day(fresh.start, true)}.`)
  history.replaceState(null, '', location.pathname)
  note.focus({ preventScroll: true })
} else if (fresh) document.getElementById(id).scrollIntoView()
addEventListener('storage', (e) => { if (e.key === 'hut-to-hut.bookings') { bookings.refresh(); paint() } })
