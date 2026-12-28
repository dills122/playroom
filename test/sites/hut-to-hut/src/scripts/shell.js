import { defineNav, defineToast } from 'playroom-theme/elements'
import { plan, bookings, upcoming } from '../lib/store.js'
defineNav()
defineToast()
function paint() {
  for (const [key, n] of [['plan', plan.data.plan.nights.length], ['trips', upcoming().length]]) {
    const el = document.querySelector(`[data-count="${key}"]`)
    el.hidden = !n
    el.textContent = n
    el.setAttribute('aria-label', key === 'plan' ? `${n} night${n > 1 ? 's' : ''} planned` : `${n} booked`)
  }
}
paint()
addEventListener('hth:change', paint)
addEventListener('storage', (e) => {
  if (e.key === 'hut-to-hut.plan') plan.refresh()
  else if (e.key === 'hut-to-hut.bookings') bookings.refresh()
  else return
  dispatchEvent(new Event('hth:change'))
})
