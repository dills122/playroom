import { places, next, leg, day, addDays, isDate, today, hoursText, money, GRADES } from '../lib/data.mjs'
import { plan, stages, totals, night, problems, firstDate, lastDate, stops, blank } from '../lib/store.js'
import { $, h, s, url, hutUrl, mark, plural, undo } from '../lib/dom.js'

const MAX = 10
const start = $('#start'), people = $('#people'), gate = $('#gate')
const p = () => plan.data.plan
if (!p().start) p().start = firstDate()
start.min = addDays(today(), 1); start.max = lastDate()
const way = (g) => h('span', { class: 'way', 'data-grade': g }, GRADES[g].label)
const short = (id) => places[id].name.replace(/ (Hut|Shelter|House|Bivouac)$/, '')

function set(changes, message) {
  const old = structuredClone(p())
  plan.data.plan = { ...p(), ...changes }
  plan.save(); paint()
  if (message) undo(message, () => { plan.data.plan = old; plan.save(); paint(); $('#route').querySelector('button, a')?.focus() })
}
function drop(i) {
  const now = p(), all = stops({ ...now }), at = i + 1, name = places[now.nights[i]].name
  const before = all[at - 1], after = all[at + 1]
  const nights = now.nights.filter((_, j) => j !== i)
  const joins = !after || after === before && nights.length || leg(before, after)
  if (joins && !(after && !nights.length)) return set({ nights }, `${name} dropped`)
  set({ nights: now.nights.slice(0, i), to: '' }, `No trail skips ${name}, so the days after it went too`)
}
function row(st) {
  const place = places[st.to], n = st.night
  const walk = st.rest ? h('p', { class: 'small' }, 'Rest day. Leave the big bag on your bunk.')
    : h('p', { class: 'pr-cluster small' }, way(st.walk.grade), h('span', {}, hoursText(st.walk.hours)), h('span', {}, st.walk.km + ' km'), h('span', {}, `up ${st.walk.up} m`), h('span', {}, `down ${st.walk.down} m`))
  return h('li', { 'data-state': n?.state, 'data-end': st.end },
    h('div', { class: 'when' }, day(st.date)),
    h('div', { class: 'pr-stack' },
      h('h3', {}, st.end ? `Down to ${place.name}` : h('a', { href: hutUrl(st.to) }, place.name)),
      walk,
      n && h('p', { class: 'bunk' }, n.state === 'ok' ? `${n.text} of ${place.bunks} bunks` : `${n.text}. Move your dates or choose another hut.`),
      st.end ? h('p', { class: 'pr-cluster' }, h('button', { type: 'button', class: 'link', 'data-action': 'reopen', onclick: () => { set({ to: '' }); $('#options button')?.focus() } }, 'Keep walking instead'))
        : h('p', { class: 'pr-cluster' },
          p().nights.length < MAX && h('button', { type: 'button', class: 'link', 'aria-label': `Stay another night at ${place.name}`, onclick: () => { const nights = [...p().nights]; nights.splice(st.i, 0, st.to); set({ nights }, `Two nights at ${place.name}`) } }, 'Stay another night'),
          h('button', { type: 'button', class: 'link', 'aria-label': `Drop ${place.name}`, onclick: () => { drop(st.i); refocus() } }, 'Drop'))))
}
const refocus = () => ($('#route').querySelector('button') || gate).focus()
function choices() {
  const now = p(), at = stops({ ...now, to: '' }).at(-1), box = $('#options')
  $('#choices').hidden = !!now.to
  if (!at) { $('#choices-title').textContent = 'Where next?'; return box.replaceChildren(h('p', {}, 'Choose a way in and the huts within a day’s walk will appear here.')) }
  $('#choices-title').textContent = `Where next from ${places[at].name}?`
  const full = now.nights.length >= MAX, date = addDays(now.start, now.nights.length)
  const legs = next(at).filter((l) => places[l.to].features ? !full : now.nights.length)
  box.replaceChildren(...(full ? [h('p', {}, 'Ten nights is the most one booking can hold. Choose a way down.')] : []),
    h('ul', { class: 'options' }, legs.map((l) => {
      const place = places[l.to], n = place.features && night(place, date, now.people), off = n && n.state !== 'ok'
      return h('li', {}, h('button', {
        type: 'button', class: 'pr-list-item', disabled: off, 'data-to': l.to,
        onclick: () => {
          if (place.features) set({ nights: [...now.nights, l.to] }); else set({ to: l.to })
          const to = p().to ? $('#finish a, #finish [tabindex]') : $('#options button:enabled')
          if (to) to.focus({ preventScroll: true }); else refocus()
        },
      }, h('span', { class: 'opt' }, h('strong', {}, place.features ? place.name : `Finish at ${place.name}`), h('span', { class: 'small' }, `${hoursText(l.hours)}, up ${l.up} m, down ${l.down} m`)), way(l.grade), n && h('span', { class: 'small free', 'data-state': n.state }, n.text)))
    })),
    legs.length ? '' : h('p', {}, 'No trail leads down from here. Drop this night to finish.'))
}
function finish() {
  const now = p(), box = $('#finish'), bad = problems(now)
  if (!now.nights.length) return box.replaceChildren()
  if (bad.length) {
    return box.replaceChildren(h('div', { class: 'pr-notice', 'data-tone': 'danger', tabindex: '-1' },
      h('strong', {}, plural(bad.length, 'night') + (bad.length > 1 ? ' need' : ' needs') + ' another look. '), bad.map((b) => `${short(b.to)} on ${day(b.date)}: ${b.night.text.toLowerCase()}`).join('; ') + '.'))
  }
  if (!now.to) return box.replaceChildren(h('p', { class: 'pr-notice', 'data-tone': 'hint' }, 'Add another night, or choose a village with a station or bus to finish.'))
  box.replaceChildren(h('div', { class: 'pr-notice pr-stack', 'data-tone': 'success' },
    h('p', {}, h('strong', {}, 'Every bunk is free. '), `${plural(now.nights.length, 'night')} for ${plural(now.people, 'walker')} comes to ${money(totals(now).bunks)} before suppers.`),
    h('p', {}, h('a', { class: 'pr-button', href: url('book.html') }, 'Book these bunks'))))
}
function chart(list) {
  const now = p(), pts = list.filter((x) => x.walk).map((x) => x.walk.points)
  const d = pts.map((q) => 'M' + q.map((o) => o.x.toFixed(1) + ' ' + o.y.toFixed(1)).join('L')).join('')
  const at = stops({ ...now, to: '' }).at(-1), ends = !now.to && at ? next(at) : []
  const marks = [now.from, ...new Set(now.nights), now.to].filter(Boolean)
  $('#overlay').replaceChildren(
    s('path', { d: ends.map((l) => 'M' + l.points.map((o) => o.x.toFixed(1) + ' ' + o.y.toFixed(1)).join('L')).join(''), class: 'maybe' }),
    s('path', { d, class: 'casing' }), s('path', { d, class: 'walked' }),
    ...marks.map((id, i) => {
      const q = places[id], n = now.nights.indexOf(id), left = q.x > 820
      const text = s('text', { x: q.x + (left ? -17 : 17), y: q.y + 6, 'text-anchor': left ? 'end' : 'start', class: 'lbl' }); text.textContent = short(id)
      const no = s('text', { x: q.x, y: q.y + 6, class: 'no' }); no.textContent = n < 0 ? (i ? '×' : '•') : n + 1
      return s('g', {}, s('circle', { cx: q.x, cy: q.y, r: 13 }), no, text)
    }))
  $('#map').setAttribute('aria-label', marks.length > 1 ? 'Map of your route: ' + stops(now).map(short).join(', then ') : 'Map of the High Varn. Your route will be drawn here.')
}
function profile(list) {
  const legs = list.filter((x) => x.walk)
  $('#profile').hidden = !legs.length
  if (!legs.length) return
  const km = legs.reduce((n, l) => n + l.walk.km, 0), all = legs.flatMap((l) => l.walk.profile)
  const lo = Math.floor((Math.min(...all) - 60) / 250) * 250, hi = Math.ceil((Math.max(...all) + 60) / 250) * 250
  const X = (v) => 44 + (v / km) * 740, Y = (v) => 150 - ((v - lo) / (hi - lo)) * 122
  let x = 0; const pts = [], marks = []
  const label = (id, v, height) => marks.push([X(v), Y(height), short(id)])
  label(legs[0].from, 0, legs[0].walk.profile[0])
  for (const l of legs) {
    l.walk.profile.forEach((v, i, a) => pts.push([X(x + (i / (a.length - 1)) * l.walk.km), Y(v)]))
    x += l.walk.km; label(l.to, x, l.walk.profile.at(-1))
  }
  const line = pts.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')
  const t = (cls, x, y, text, anchor = 'middle') => { const e = s('text', { x, y, class: cls, 'text-anchor': anchor }); e.textContent = text; return e }
  const levels = []; for (let v = lo; v <= hi; v += hi - lo > 1200 ? 500 : 250) levels.push(v)
  const crowded = marks.length > 7
  $('#graph').replaceChildren(
    ...levels.flatMap((v) => [s('path', { class: 'rule', d: `M44 ${Y(v)}H784` }), t('ax', 38, Y(v) + 4, v, 'end')]),
    s('path', { class: 'land', d: `M44 150L${line}L784 150z` }), s('path', { class: 'edge', d: 'M' + line }),
    ...marks.flatMap(([mx, my, name], i) => [s('path', { class: 'post', d: `M${mx} ${my}V150` }), t('ax', mx, crowded && i % 2 ? 184 : 167, name, i === 0 ? 'start' : i === marks.length - 1 ? 'end' : 'middle')]))
  $('#graph').setAttribute('aria-label', `Height profile, ${Math.min(...all)} to ${Math.max(...all)} metres over ${Math.round(km)} kilometres`)
}
function paint() {
  const now = p(), list = stages(now), t = totals(now)
  start.value = now.start; people.value = now.people; gate.value = now.from
  $('#route').replaceChildren(...list.map(row))
  $('#route').hidden = !list.length
  $('#totals').replaceChildren(...[['Nights', t.nights], ['Walking', hoursText(t.hours)], ['Distance', t.km + ' km'], ['Climb', t.up.toLocaleString('en-GB') + ' m']].map(([k, v]) => h('div', { class: 'pr-stat' }, h('dt', {}, k), h('dd', {}, v))))
  $('#clear').disabled = !now.nights.length && !now.from
  choices(); finish(); chart(list); profile(list)
  dispatchEvent(new Event('hth:change'))
}
start.onchange = () => {
  const v = start.value
  if (mark(start, !isDate(v) ? 'Choose the day you set out.' : v < start.min ? 'Choose a day from tomorrow on.' : v > start.max ? 'Wardens take bookings up to 18 months ahead.' : '')) set({ start: v })
}
people.onchange = () => set({ people: Number(people.value) })
gate.onchange = () => {
  const now = p(), to = gate.value
  if (now.nights.length && !(to && leg(to, now.nights[0]))) set({ from: to, nights: [], to: '' }, to ? `No trail from ${places[to].name} to ${places[now.nights[0]].name}, so the route starts again` : 'Route cleared')
  else set({ from: to })
}
$('#basics').addEventListener('submit', (e) => e.preventDefault())
$('#clear').onclick = () => { set({ ...blank(), start: p().start, people: p().people }, 'Route cleared'); gate.focus() }
paint()
const replaced = sessionStorage.getItem('hut-to-hut.replaced')
if (replaced) {
  sessionStorage.removeItem('hut-to-hut.replaced')
  undo('This trip replaced your draft route', () => { plan.data.plan = JSON.parse(replaced); plan.save(); paint() })
}
addEventListener('storage', (e) => { if (e.key === 'hut-to-hut.plan') { plan.refresh(); paint() } })
