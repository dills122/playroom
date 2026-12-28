import { defineData, defineDialog } from 'playroom-theme/elements'
import { collection } from 'playroom-theme/collection'
import { huts, places, day, today, isDate, isOpen, season } from '../lib/data.mjs'
import { log, uid } from '../lib/store.js'
import { $, $$, h, hutUrl, mark, undo, toast } from '../lib/dom.js'

const owned = []
const stamps = collection(huts.map((x) => x.id), { owned, total: $('#count'), unit: 'huts', rewards: $('#badges') })
const hut = $('#hut'), date = $('#date'), weather = $('#weather'), note = $('#note')
let editing
date.max = today()

function paint() {
  const list = [...log.data.entries].sort((a, b) => b.date.localeCompare(a.date))
  owned.splice(0, owned.length, ...new Set(list.map((e) => e.hut)))
  stamps.refresh()
  for (const li of $$('#stamps li')) {
    const nights = list.filter((e) => e.hut === li.dataset.hut)
    li.toggleAttribute('data-earned', nights.length > 0)
    $('small', li).textContent = nights.length ? nights.at(-1).date.slice(0, 4) : 'Not yet'
  }
  $('#blank').hidden = !!list.length; $('#book').hidden = !list.length
  $('#rows').replaceChildren(...list.map((e) => h('tr', {}, h('td', { 'data-sort-value': e.date }, day(e.date, true)), h('th', { scope: 'row' }, h('a', { href: hutUrl(e.hut) }, places[e.hut].name)), h('td', {}, e.weather), h('td', { class: 'note' }, e.note || '–'),
    h('td', { class: 'acts' }, h('button', { type: 'button', class: 'link', 'aria-label': `Edit ${places[e.hut].name}, ${day(e.date)}`, onclick: () => edit(e.id) }, 'Edit'), ' ', h('button', { type: 'button', class: 'link', 'aria-label': `Delete ${places[e.hut].name}, ${day(e.date)}`, onclick: () => remove(e.id) }, 'Delete')))))
}
function edit(id) {
  const e = log.data.entries.find((x) => x.id === id)
  editing = id
  hut.value = e.hut; date.value = e.date; weather.value = e.weather; note.value = e.note
  $('#form-title').textContent = 'Edit your entry'; $('#save-entry').textContent = 'Save changes'; $('#stop').hidden = false
  hut.focus()
}
function stop() {
  editing = undefined; $('#entry').reset(); mark(hut); mark(date)
  $('#form-title').textContent = 'Write an entry'; $('#save-entry').textContent = 'Add entry'; $('#stop').hidden = true
}
function remove(id) {
  const at = log.data.entries.findIndex((x) => x.id === id), [e] = log.data.entries.splice(at, 1)
  if (editing === id) stop()
  log.save(); paint(); $('#form-title').focus({ preventScroll: true })
  undo('Entry deleted', () => { log.data.entries.splice(at, 0, e); log.save(); paint() })
}
const okHut = () => mark(hut, hut.value ? '' : 'Choose the hut you slept in.')
const okDate = () => mark(date, !isDate(date.value) ? 'Choose the date.' : date.value > today() ? 'That night has not happened yet.'
  : hut.value && !isOpen(places[hut.value], date.value) ? `${places[hut.value].name} is only open ${season(places[hut.value])}.`
    : log.data.entries.some((e) => e.id !== editing && e.date === date.value) ? 'You already have an entry for that night.' : '')
$('#entry').onsubmit = (ev) => {
  ev.preventDefault()
  const a = okHut(), b = okDate()
  if (!a) return hut.focus()
  if (!b) return date.focus()
  const had = stamps.has(hut.value), name = places[hut.value].name
  const values = { hut: hut.value, date: date.value, weather: weather.value, note: note.value.trim() }
  const was = !!editing
  if (editing) Object.assign(log.data.entries.find((e) => e.id === editing), values)
  else log.data.entries.push({ id: uid(), ...values })
  if (log.save()) toast(had || was ? 'Logbook saved' : `${name} stamped`)
  stop(); paint(); hut.focus({ preventScroll: true })
}
$('#stop').onclick = stop
const words = { 3: ['Three huts', 'You know where the slippers live and which bunk creaks.'], 6: ['Half the range', 'Six huts slept in. Wardens start to remember your soup order.'], '*': ['Full traverse', 'Every hut in the High Varn. There is no thirteenth. We checked.'] }
for (const b of $$('#badges button')) b.onclick = () => {
  const [title, text] = words[b.dataset.unlockCount || b.dataset.unlock]
  $('#badge-title').textContent = title; $('#badge-text').textContent = text
  $('#badge').controller.open()
}
const want = new URLSearchParams(location.search).get('hut')
if (places[want]?.features) hut.value = want
paint(); defineData(); defineDialog()
