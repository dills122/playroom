import { defineScene } from 'playroom-theme/elements'
import { plan, upcoming, firstDate, cost } from '../lib/store.js'
import { $, $$, h, url, plural } from '../lib/dom.js'
import { places, day, money } from '../lib/data.mjs'
defineScene()

const [trip] = upcoming()
const box = $('#next-trip')
if (trip) {
  box.hidden = false
  box.href = url('trips.html#' + trip.id)
  box.append(h('span', {}, h('small', {}, 'Your next trip'), h('strong', {}, `${day(trip.start, true)}, ${plural(trip.nights.length, 'night')}`), h('small', {}, `First bunk at ${places[trip.nights[0].hut].name}. ${money(cost(trip))}, paid at the huts.`)))
} else if (plan.data.plan.nights.length) {
  box.hidden = false
  box.href = url('plan.html')
  box.append(h('span', {}, h('small', {}, 'Your draft route'), h('strong', {}, plan.data.plan.nights.map((id) => places[id].name).join(', ')), h('small', {}, 'Carry on planning')))
}
for (const button of $$('[data-trip]')) {
  button.disabled = false
  button.onclick = () => {
    const old = structuredClone(plan.data.plan)
    if (old.nights.length) sessionStorage.setItem('hut-to-hut.replaced', JSON.stringify(old))
    plan.data.plan = { ...old, start: old.start || firstDate(), ...JSON.parse(button.dataset.trip) }
    plan.save()
    location.assign(url('plan.html'))
  }
}
