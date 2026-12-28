import { saveSlot } from 'playroom-theme/progress'
import { collection } from 'playroom-theme/collection'
import { huts, places, leg, isOpen, isDate, taken, addDays, today, MEAL, next } from './data.mjs'

const known = (id) => id === '' || Object.hasOwn(places, id)
const isHut = (id) => huts.some((h) => h.id === id)
const troubles = new Map()
/** One visible warning for all save slots. Each slot reports separately. */
function report(name) {
  return (status) => {
    troubles.set(name, status)
    const note = document.getElementById('save-note')
    if (!note) return
    const bad = [...troubles.values()].filter((s) => s !== 'saved' && s !== 'empty')
    note.hidden = !bad.length
    note.textContent = bad.includes('memory')
      ? 'This browser is not letting us save. Your changes last until you close this tab.'
      : bad.includes('invalid')
        ? 'Something saved earlier could not be read, so this page started fresh. Saving again replaces it.'
        : 'Another tab changed the same thing. Reload to see its version before you go on.'
  }
}
export const blank = () => ({ start: '', people: 2, from: '', nights: [], to: '' })
const okPlan = (p) => p && typeof p.start === 'string' && (p.start === '' || isDate(p.start)) && Number.isInteger(p.people) && p.people > 0 && p.people < 9 &&
  known(p.from) && known(p.to) && Array.isArray(p.nights) && p.nights.every(isHut)

export const plan = saveSlot('hut-to-hut.plan', { plan: blank() }, { validate: (d) => okPlan(d.plan), onStatus: report('plan') })
export const bookings = saveSlot('hut-to-hut.bookings', { list: [] }, {
  validate: (d) => d.list.every((b) => b && typeof b.id === 'string' && isDate(b.start) && Array.isArray(b.nights) && b.nights.every((n) => isHut(n.hut)) && known(b.from) && known(b.to)),
  onStatus: report('bookings'),
})
export const log = saveSlot('hut-to-hut.log', { entries: [] }, {
  validate: (d) => d.entries.every((e) => e && typeof e.id === 'string' && isHut(e.hut) && isDate(e.date)), onStatus: report('log'),
})
export const pack = saveSlot('hut-to-hut.packing', { ticked: [], extra: [] }, { sets: ['ticked'], onStatus: report('pack') })
export const saved = collection(huts.map((h) => h.id), { key: 'hut-to-hut.saved' })

export const stops = (p) => [p.from, ...p.nights, p.to].filter(Boolean)
export const uid = () => Math.random().toString(36).slice(2, 7).toUpperCase()
export const live = () => bookings.data.list
export const upcoming = () => live().filter((b) => addDays(b.start, b.nights.length) >= today()).sort((a, b) => a.start.localeCompare(b.start))

/** Free bunks on one night, after other walkers and this visitor's own bookings. */
export function free(hut, date) {
  const mine = live().reduce((n, b) => n + b.nights.reduce((m, night, i) => m + (night.hut === hut.id && addDays(b.start, i) === date ? b.people : 0), 0), 0)
  return Math.max(0, hut.bunks - taken(hut, date) - mine)
}
/** What a party finds at a hut on a date. */
export function night(hut, date, people) {
  if (!date) return { state: 'none', text: 'Pick a date' }
  if (!isOpen(hut, date)) return { state: 'closed', text: 'Closed for the season' }
  const n = free(hut, date)
  if (n < people) return { state: 'full', text: n ? `Only ${n} free` : 'Full' }
  return { state: 'ok', text: `${n} free`, free: n }
}
/** Every stage of a plan with dates, walking and bunk state. */
export function stages(p) {
  const all = stops(p)
  const list = []
  for (let i = 1; i < all.length; i++) {
    const isEnd = p.to && i === all.length - 1
    const date = p.start ? addDays(p.start, i - 1) : ''
    const rest = all[i] === all[i - 1]
    const walk = rest ? null : leg(all[i - 1], all[i])
    list.push({ i: i - 1, from: all[i - 1], to: all[i], date, rest, walk, end: !!isEnd, night: isEnd ? null : night(places[all[i]], date, p.people) })
  }
  return list
}
export function totals(p) {
  const t = { km: 0, up: 0, hours: 0, nights: p.nights.length, bunks: p.nights.reduce((n, id) => n + places[id].price * p.people, 0) }
  for (const s of stages(p)) if (s.walk) { t.km += s.walk.km; t.up += s.walk.up; t.hours += s.walk.hours }
  t.km = Math.round(t.km * 10) / 10
  return t
}
export const problems = (p) => stages(p).filter((s) => s.night && s.night.state !== 'ok')
export const ready = (p) => !!(p.start && p.from && p.to && p.nights.length && !problems(p).length)
export const cost = (b) => b.nights.reduce((n, x) => n + b.people * (x.price + (x.supper ? MEAL : 0)), 0)

/** Shortest walking route between two places, as a list of ids after `from`. */
export function way(from, to) {
  const best = new Map([[from, { h: 0, path: [] }]]), open = new Set([from])
  while (open.size) {
    const at = [...open].sort((a, b) => best.get(a).h - best.get(b).h)[0]
    if (at === to) return best.get(at).path
    open.delete(at)
    for (const l of next(at)) {
      if (!isHut(l.to) && l.to !== to) continue // trips do not pass through the valley
      const h = best.get(at).h + l.hours
      if (h < (best.get(l.to)?.h ?? Infinity)) { best.set(l.to, { h, path: [...best.get(at).path, l.to] }); open.add(l.to) }
    }
  }
  return []
}
/** First sensible start date: next open weekday in the walking season, from tomorrow. */
export function firstDate() {
  let d = addDays(today(), 1)
  while (d.slice(5) < '06-28' || d.slice(5) > '09-15') d = addDays(d, 1)
  return d
}
export const lastDate = () => addDays(today(), 540)
