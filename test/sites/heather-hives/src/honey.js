import { defineTabs } from 'playroom-theme/elements'
import { grid } from 'playroom-theme/playroom'
import { sortable } from 'playroom-theme/table'
import { $, el, esc, toast, showErrors } from './ui.js'
import { db, watch, commit, uid } from './store.js'
import { HIVES, hiveBy, day, nice } from './data.js'
import { jar, hive as hiveArt, bee } from './art.js'

const TABS = ['shelf', 'extractor', 'labels'], q = new URLSearchParams(location.search)
const tabs = $('pr-tabs')
tabs.addEventListener('pr-update', (e) => {
  if (e.target !== tabs) return
  const name = TABS[e.detail.value]
  document.body.dataset.tab = name
  if (name === 'shelf') q.delete('tab'); else q.set('tab', name)
  history.replaceState(null, '', location.pathname + (q.size ? '?' + q : ''))
})
tabs.options = { active: Math.max(0, TABS.indexOf(q.get('tab'))) }
defineTabs()

const kg = (id) => db.harvests.filter((h) => h.hive === id).reduce((n, h) => n + h.kg, 0)

// The shelf
const weigh = $('#weigh')
let editing = ''
const blank = () => { editing = ''; weigh.reset(); weigh.elements.date.value = weigh.elements.date.max = day(); weigh.elements.hive.value = hiveBy(q.get('hive')) ? q.get('hive') : ''; $('#weigh-title').textContent = 'Weigh in a harvest'; $('#weigh-go').textContent = 'Put it on the shelf'; $('#weigh-stop').hidden = true; showErrors(weigh, {}) }
blank()
$('#weigh-stop').onclick = blank
weigh.onsubmit = async (e) => {
  e.preventDefault()
  const v = Object.fromEntries(new FormData(weigh)), n = Number(v.kg.replace(',', '.'))
  if (!showErrors(weigh, { ...(!v.hive && { hive: 'Choose the hive it came from.' }), ...(!(n > 0 && n <= 60) && { kg: v.kg.trim() ? 'Use a number between 0.1 and 60.' : 'Weigh it first, then enter the kilos.' }), ...((!v.date || v.date > day()) && { date: v.date ? 'That day has not happened yet.' : 'Choose a day.' }) })) return
  const row = { id: editing || uid(), hive: v.hive, kind: v.kind, date: v.date, kg: Math.round(n * 10) / 10 }
  const saved = commit((d) => { const i = d.harvests.findIndex((h) => h.id === row.id); if (i < 0) d.harvests.push(row); else d.harvests[i] = row })
  blank()
  if (await saved) toast(`${row.kg} kg from ${hiveBy(row.hive).name} is on the shelf.`)
}
function drawShelf() {
  $('#shelf-art').innerHTML = HIVES.map((h) => {
    const t = kg(h.id), n = Math.floor(t / 2), rest = (t % 2) / 2
    return `<div class="bay"><div class="jars" aria-hidden="true">${Array.from({ length: Math.min(n, 11) }, () => jar(1, h.id === 'gorse' || h.id === 'bracken' ? '#ffd45e' : '#d9822b')).join('')}${rest > 0.05 && n < 11 ? jar(rest, h.id === 'gorse' || h.id === 'bracken' ? '#ffd45e' : '#d9822b') : ''}</div><p><a href="hive.html?id=${h.id}">${h.name}</a> <b>${t ? t.toFixed(1) + ' kg' : 'none yet'}</b></p></div>`
  }).join('')
  if (!db.harvests.length) return $('#log').replaceChildren(el('<p class="empty">The shelf is bare. Weigh something in.</p>'))
  const old = $('#log th[aria-sort]'), sort = old ? [old.cellIndex, old.getAttribute('aria-sort')] : [0, 'descending']
  const box = el('<div class="pr-data-scroll" tabindex="0" role="region" aria-label="Harvests"><table class="pr-data"><thead><tr><th data-sort>Date</th><th data-sort>Hive</th><th data-sort>Honey</th><th data-sort="number">Kg</th><th><span class="sr">Actions</span></th></tr></thead><tbody></tbody><tfoot><tr><th scope="row" colspan="3">Total</th><td colspan="2"></td></tr></tfoot></table></div>')
  $('tfoot td', box).textContent = db.harvests.reduce((n, h) => n + h.kg, 0).toFixed(1) + ' kg'
  for (const h of db.harvests) {
    const what = `${h.kg} kg from ${hiveBy(h.hive).name}`
    const row = $('tr', el(`<table><tbody><tr><td data-sort-value="${h.date}">${nice(h.date)}</td><td>${hiveBy(h.hive).name}</td><td>${esc(h.kind)}</td><td>${h.kg.toFixed(1)}</td><td><span class="row-tools"><button type="button" class="pr-button" data-tone="paper" aria-label="Edit ${what}">Edit</button><button type="button" class="pr-button" data-tone="paper" aria-label="Delete ${what}">Delete</button></span></td></tr></tbody></table>`))
    const [edit, del] = row.querySelectorAll('button')
    edit.onclick = () => { blank(); editing = h.id; for (const k of ['hive', 'kind', 'kg', 'date']) weigh.elements[k].value = h[k]; $('#weigh-title').textContent = 'Correct a harvest'; $('#weigh-go').textContent = 'Save changes'; $('#weigh-stop').hidden = false; weigh.elements.kg.focus() }
    del.onclick = async () => {
      const gone = { ...h }
      if (editing === h.id) blank()
      const ok = await commit((d) => d.harvests.splice(d.harvests.findIndex((x) => x.id === gone.id), 1))
      const to = $('#log button.pr-button') || weigh.elements.hive
      to.focus()
      if (ok) toast(`Took ${what} off the shelf.`, { action: { label: 'Undo', run: () => commit((d) => d.harvests.push(gone)) } })
    }
    $('tbody', box).append(row)
  }
  $('#log').replaceChildren(box)
  sortable($('table', box)).sort(...sort)
}

// The extractor
const SLOTS = ['Morning', 'Afternoon', 'Evening'], slots = $('#slots')
for (let i = 0; i < 7; i++) {
  slots.append(el(`<b class="slot-day">${i === 0 ? 'Today' : nice(day(i))}</b>`))
  for (const s of SLOTS) slots.append(el(`<button type="button" data-date="${day(i)}" data-slot="${s}"></button>`))
}
grid(slots, 3)
const taken = (date, slot) => db.bookings.find((b) => b.date === date && b.slot === slot)
function drawSlots() {
  for (const b of slots.querySelectorAll('button')) {
    const { date, slot } = b.dataset, hit = taken(date, slot)
    b.dataset.state = hit ? (hit.mine ? 'mine' : 'taken') : 'free'
    b.setAttribute('aria-disabled', String(!!hit && !hit.mine))
    b.innerHTML = `<span>${slot}</span><small>${hit ? (hit.mine ? 'Yours' : esc(hit.name.split(' ')[0])) : 'Free'}</small>`
    b.setAttribute('aria-label', `${nice(date)}, ${slot.toLowerCase()}, ${hit ? (hit.mine ? 'yours, press to cancel' : 'taken by ' + hit.name) : 'free'}`)
  }
  const mine = db.bookings.filter((b) => b.mine && b.date >= day()).sort((a, b) => a.date.localeCompare(b.date) || SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot))
  $('#mine').replaceChildren(...(mine.length ? mine.map((b) => {
    const row = el(`<div class="pr-list-item"><span><b>${nice(b.date)}, ${b.slot.toLowerCase()}</b> for ${esc(b.name)}</span><button type="button" class="pr-button" data-tone="paper">Cancel booking</button></div>`)
    $('button', row).onclick = () => { cancel(b); slots.querySelector('button[tabindex="0"]').focus() }
    return row
  }) : [el('<p class="empty">You have not booked a slot this week.</p>')]))
}
const book = $('#book'), bookForm = $('#book-form')
let want
slots.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const { date, slot } = b.dataset, hit = taken(date, slot)
  if (hit?.mine) return cancel(hit)
  if (hit) return toast(`${hit.name} has that slot. Pick a free one.`)
  want = { date, slot }
  $('#book-when').textContent = `${nice(date)}, ${slot.toLowerCase()}. Three hours. Bring your own buckets.`
  bookForm.elements.name.value = db.me
  showErrors(bookForm, {})
  book.showModal()
})
$('[data-close]', book).onclick = () => book.close()
bookForm.onsubmit = async (e) => {
  e.preventDefault()
  const name = bookForm.elements.name.value.trim()
  if (!showErrors(bookForm, name ? {} : { name: 'Add your name for the sheet.' })) return
  book.close()
  let clash = false
  const ok = await commit((d) => { if (taken(want.date, want.slot)) clash = true; else { d.bookings.push({ id: uid(), ...want, name, mine: true }); d.me = name } })
  if (clash) toast('Somebody took that slot in another tab.'); else if (ok) toast(`Booked: ${nice(want.date)}, ${want.slot.toLowerCase()}.`)
}
async function cancel(b) {
  const gone = { ...b }
  if (await commit((d) => d.bookings.splice(d.bookings.findIndex((x) => x.id === gone.id), 1))) toast('Booking cancelled.', { action: { label: 'Undo', run: () => commit((d) => { if (!taken(gone.date, gone.slot)) d.bookings.push(gone) }) } })
}

// Labels
const label = $('#label-form')
for (const k of ['hive', 'words', 'size', 'finish']) label.elements[k].value = db.label[k]
label.onsubmit = (e) => e.preventDefault()
label.addEventListener('input', () => { const v = Object.fromEntries(new FormData(label)); commit((d) => { d.label = { ...v, size: Number(v.size) } }) })
function drawLabel() {
  const l = db.label, h = hiveBy(l.hive), t = kg(l.hive)
  $('#left').textContent = `${44 - l.words.length} letters left`
  const last = db.harvests.filter((x) => x.hive === l.hive).sort((a, b) => b.date.localeCompare(a.date))[0]
  $('#sheet').innerHTML = `<div class="jar-label" data-finish="${l.finish}"${l.finish === 'plain' ? '' : ` data-material="${l.finish}"`}><div class="label-art">${hiveArt(h)}<svg viewBox="-34 -24 56 48" aria-hidden="true">${bee(0, 0, 1, -24)}</svg></div><p class="label-from">Harrowmoor</p><p class="label-name">${h.name}</p><p class="label-words">${esc(l.words) || '&nbsp;'}</p><p class="label-foot"><span>${last ? esc(last.kind) + ' honey' : 'Moor honey'}</span><span>${l.size} g</span></p></div>`
  const n = Math.floor((t * 1000) / l.size)
  $('#yield').textContent = t ? `${h.name} has ${t.toFixed(1)} kg on the shelf. That fills ${n} ${n === 1 ? 'jar' : 'jars'}.` : `${h.name} has no honey on the shelf yet, so there is nothing to label.`
}
$('#print').onclick = () => print()

watch(() => { drawShelf(); drawSlots(); drawLabel() })
