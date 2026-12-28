import { path, saveSlot } from 'playroom-theme/progress'
import { places, day, addDays, money, MEAL } from '../lib/data.mjs'
import { plan, bookings, problems, ready, cost, blank, uid, stops } from '../lib/store.js'
import { $, $$, h, url, mark, plural } from '../lib/dom.js'

const now = plan.data.plan
// A half-filled form survives a reload, for this tab only.
const draft = saveSlot('hut-to-hut.form', { step: 0, lead: '', arrive: '', wish: '', skip: [] }, { storage: sessionStorage, validate: (d) => d.step >= 0 && d.step < 3 })
const f = draft.data
const canEat = (id) => places[id].features.includes('meals')
const nights = () => now.nights.map((hut, i) => ({ hut, price: places[hut].price, supper: canEat(hut) && !f.skip.includes(i) }))

if (!ready(now)) {
  const bad = problems(now), box = $('#blocked')
  box.hidden = false
  box.append(h('p', {}, !now.nights.length ? 'There is no route to book yet. Plan at least one night first.' : bad.length ? `${places[bad[0].to].name} cannot take you on ${day(bad[0].date)} any more (${bad[0].night.text.toLowerCase()}). Change the route, then come back.` : 'Your route has no finish yet. Choose a village to walk down to.'),
    h('p', {}, h('a', { class: 'pr-button', 'data-tone': 'secondary', href: url('plan.html') }, now.nights.length ? 'Go to your route' : 'Plan a route')))
} else begin()

function begin() {
  $('#desk').hidden = false
  const steps = $$('[data-step]'), names = ['party', 'suppers', 'check']
  const lead = $('#lead'), arrive = $('#arrive'), wish = $('#wish'), rules = $('#rules')
  lead.value = f.lead; arrive.value = f.arrive; wish.value = f.wish
  const trail = path($('#steps'), { ordered: true, done: Array.from({ length: f.step }, (_, i) => i), onSelect: (i) => { if (i <= f.step || check(f.step)) show(i) } })
  const nameOk = () => mark(lead, lead.value.trim().length < 2 ? 'Enter a name so the warden can find you.' : '')
  const timeOk = () => mark(arrive, arrive.value ? '' : 'Choose a rough time. It does not have to be exact.')
  const rulesOk = () => mark(rules, rules.checked ? '' : 'Tick this before you book.')
  function check(step) {
    const checks = step === 0 ? [[lead, nameOk()], [arrive, timeOk()]] : step === 2 ? [[rules, rulesOk()]] : []
    const bad = checks.find(([, ok]) => !ok)
    bad?.[0].focus()
    return !bad
  }
  function show(i, focus = true) {
    f.step = i; draft.save()
    steps.forEach((el, j) => (el.hidden = j !== i))
    trail.select(i)
    $('#back').hidden = !i
    $('#forward').textContent = i < 2 ? 'Next: ' + names[i + 1] : 'Book the bunks'
    if (i === 2) review()
    if (focus) steps[i].querySelector('legend').focus()
  }
  function summary() {
    const b = { people: now.people, nights: nights() }
    $('#summary').replaceChildren(
      h('ol', { class: 'stay' }, b.nights.map((n, i) => h('li', {}, h('span', {}, h('strong', {}, places[n.hut].name), h('small', {}, day(addDays(now.start, i)))), h('span', {}, money(b.people * (n.price + (n.supper ? MEAL : 0))))))),
      h('p', { class: 'pr-stat total' }, h('span', {}, `${plural(b.people, 'walker')}, ${plural(b.nights.length, 'night')}`), h('strong', { id: 'sum' }, money(cost(b)))),
      h('p', { class: 'small' }, 'You pay each warden on the night. Nothing is charged here.'),
      h('a', { href: url('plan.html') }, 'Change the route'))
  }
  function review() {
    const fed = nights().filter((n) => n.supper).length
    $('#review').replaceChildren(...[
      ['Name', f.lead], ['Party', plural(now.people, 'walker')], ['Dates', `${day(now.start, true)} to ${day(addDays(now.start, now.nights.length), true)}`],
      ['Way', stops(now).map((id) => places[id].name).join(' → ')], ['First arrival', f.arrive], ['Suppers', fed ? `${fed} of ${plural(now.nights.length, 'night')}` : 'None'], f.wish && ['Note', f.wish],
    ].filter(Boolean).flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))
  }
  $('#suppers').append(...now.nights.map((id, i) => {
    const eats = canEat(id)
    return h('label', { class: 'pr-choice' }, h('input', { type: 'checkbox', checked: eats && !f.skip.includes(i), disabled: !eats, onchange: (e) => { f.skip = f.skip.filter((x) => x !== i); if (!e.target.checked) f.skip.push(i); draft.save(); summary() } }),
      h('span', {}, `${places[id].name}, ${day(addDays(now.start, i))}`, h('small', {}, eats ? ` ${money(MEAL)} each` : ' No kitchen staff. Bring supper.')))
  }))
  lead.oninput = () => { f.lead = lead.value.trim(); draft.save(); if (lead.hasAttribute('aria-invalid')) nameOk() }
  arrive.onchange = () => { f.arrive = arrive.value; draft.save(); timeOk() }
  wish.oninput = () => { f.wish = wish.value.trim(); draft.save() }
  rules.onchange = rulesOk
  $('#back').onclick = () => show(f.step - 1)
  $('#booking').onsubmit = (e) => {
    e.preventDefault()
    if (!check(f.step)) return
    if (f.step < 2) { trail.complete(f.step); return show(f.step + 1) }
    // Another tab may have taken the bunks since this page opened.
    bookings.refresh()
    if (!ready(now)) return location.reload()
    const id = 'HV-' + uid()
    bookings.data.list.push({ id, start: now.start, people: now.people, from: now.from, to: now.to, nights: nights(), lead: f.lead, arrive: f.arrive, wish: f.wish })
    if (!bookings.save()) return
    plan.data.plan = { ...blank(), people: now.people }
    plan.save(); draft.reset()
    location.replace(url('trips.html?new=1#' + id))
  }
  summary(); show(f.step, false)
}
