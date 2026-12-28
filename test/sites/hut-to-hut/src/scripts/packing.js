import { places, day, leg } from '../lib/data.mjs'
import { pack, upcoming, plan, uid } from '../lib/store.js'
import { $, h, mark, plural, undo } from '../lib/dom.js'

const trip = upcoming()[0]
const source = trip ? { ...trip, nights: trip.nights.map((n) => n.hut), suppers: trip.nights.map((n) => n.supper) } : plan.data.plan.nights.length ? plan.data.plan : null
const base = [
  ['On you', [['boots', 'Walking boots', 0], ['shell', 'Waterproof jacket', 420], ['trousers', 'Waterproof trousers', 280], ['fleece', 'Warm layer', 340], ['hat', 'Hat and gloves', 130], ['spare', 'Spare socks and shirt', 260]]],
  ['For the night', [['liner', 'Sheet liner (huts provide blankets)', 240], ['clogs', 'Hut slippers', 210], ['torch', 'Head torch', 90], ['plugs', 'Ear plugs', 5], ['wash', 'Toothbrush and small towel', 180]]],
  ['For the day', [['water', 'Water, one litre full', 1080], ['lunch', 'Lunch and something sweet', 450], ['aid', 'First aid kit', 220], ['sun', 'Sun cream and glasses', 140], ['map', 'Paper map, sheet 14', 75], ['cash', 'Cash for the wardens', 60]]],
]
const extra = []
if (source) {
  const all = [source.from, ...source.nights, source.to].filter(Boolean)
  const blue = all.some((id, i) => i && id !== all[i - 1] && leg(all[i - 1], id)?.grade === 'blue')
  const cook = source.nights.filter((id, i) => !places[id].features.includes('meals') || source.suppers?.[i] === false)
  if (blue) extra.push(['helmet', 'Helmet, for the blue trail', 330], ['sling', 'Harness and two slings', 610], ['spikes', 'Light crampons', 480])
  if (cook.length) extra.push(['stove', `Supper and breakfast for ${plural(cook.length, 'night')}`, 520 * cook.length], ['lighter', 'Lighter and a spare', 30])
  if (source.nights.includes('brennboden')) extra.push(['sauna', 'Towel for the sauna at Brennboden', 190])
  if (source.nights.some((id) => ['karrsee', 'stillwasser'].includes(id))) extra.push(['swim', 'Swimming things for the lakes', 110])
  const first = places[source.nights[0]].name
  $('#for').textContent = trip ? `For your trip on ${day(trip.start, true)}, first night at ${first}.` : `For your draft route, first night at ${first}. The list follows it as it changes.`
}
const groups = [...(extra.length ? [['Because of your route', extra]] : []), ...base]
const ticked = pack.data.ticked
const kg = (g) => (g / 1000).toFixed(1) + ' kg'
let editing

function line([id, name, grams], own) {
  return h('li', {}, h('label', { class: 'pr-choice' }, h('input', { type: 'checkbox', checked: ticked.includes(id), 'data-item': id, onchange: (e) => {
    if (e.target.checked) ticked.push(id); else ticked.splice(ticked.indexOf(id), 1)
    pack.save(); sum()
  } }), h('span', {}, name), h('small', {}, grams ? grams + ' g' : 'worn')),
  own && h('span', { class: 'pr-cluster' }, h('button', { type: 'button', class: 'link', 'aria-label': `Edit ${name}`, onclick: () => edit(id) }, 'Edit'), h('button', { type: 'button', class: 'link', 'aria-label': `Remove ${name}`, onclick: () => remove(id) }, 'Remove')))
}
function paint() {
  const own = pack.data.extra
  $('#groups').replaceChildren(...[...groups.map(([t, items]) => [t, items.map((i) => line(i))]), own.length && ['Your own things', own.map((o) => line([o.id, o.name, o.grams], true))]].filter(Boolean)
    .map(([title, items]) => h('section', { class: 'pr-window' }, h('h2', { class: 'pr-window-title' }, title), h('ul', { class: 'pr-window-body kit' }, items))))
  sum()
}
function sum() {
  const items = [...groups.flatMap(([, i]) => i), ...pack.data.extra.map((o) => [o.id, o.name, o.grams])]
  const total = items.reduce((n, i) => n + i[2], 0), done = items.filter((i) => ticked.includes(i[0])), packed = done.reduce((n, i) => n + i[2], 0)
  $('#weight').textContent = kg(packed)
  $('#of').textContent = ` packed of ${kg(total)}`
  $('#bar').max = items.length; $('#bar').value = done.length
  $('#bar-label').textContent = `${done.length} of ${items.length} things`
  $('#unpack').disabled = !done.length
  $('#advice').textContent = done.length === items.length ? 'All packed. Tell someone where you are going.' : total > 9000 ? 'The full list is over 9 kg. Share the heavy things round the party.' : 'Under 9 kg is comfortable for most people.'
}
function edit(id) {
  const o = pack.data.extra.find((x) => x.id === id)
  editing = id
  $('#own-title').textContent = 'Edit ' + o.name
  $('#own-save').textContent = 'Save changes'; $('#own-stop').hidden = false
  $('#thing').value = o.name; $('#grams').value = o.grams; $('#thing').focus()
}
function stop() {
  editing = undefined; $('#own').reset()
  $('#own-title').textContent = 'Add your own'; $('#own-save').textContent = 'Add to list'; $('#own-stop').hidden = true
  mark($('#thing')); mark($('#grams'))
}
function remove(id) {
  const at = pack.data.extra.findIndex((x) => x.id === id), [o] = pack.data.extra.splice(at, 1), was = ticked.indexOf(id)
  if (was >= 0) ticked.splice(was, 1)
  if (editing === id) stop()
  pack.save(); paint(); $('#thing').focus({ preventScroll: true })
  undo(`${o.name} removed`, () => { pack.data.extra.splice(at, 0, o); if (was >= 0) ticked.push(id); pack.save(); paint() })
}
$('#own').onsubmit = (e) => {
  e.preventDefault()
  const name = $('#thing').value.trim(), grams = Number($('#grams').value)
  const ok = [mark($('#grams'), $('#grams').value.trim() && Number.isInteger(grams) && grams > 0 && grams <= 9999 ? '' : 'Whole grams, from 1 to 9999.'),
    mark($('#thing'), !name ? 'What are you bringing?' : pack.data.extra.some((x) => x.id !== editing && x.name.toLowerCase() === name.toLowerCase()) ? 'That is already on your list.' : '')]
  if (!ok[1]) return $('#thing').focus()
  if (!ok[0]) return $('#grams').focus()
  if (editing) Object.assign(pack.data.extra.find((x) => x.id === editing), { name, grams })
  else pack.data.extra.push({ id: 'own-' + uid(), name, grams })
  pack.save(); stop(); paint(); $('#thing').focus()
}
$('#own-stop').onclick = stop
$('#unpack').onclick = () => {
  const old = [...ticked]
  ticked.length = 0; pack.save(); paint(); $('#groups input').focus({ preventScroll: true })
  undo('Everything is back on the floor', () => { ticked.push(...old); pack.save(); paint() })
}
paint()
