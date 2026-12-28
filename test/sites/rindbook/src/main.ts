import { on } from 'playroom-theme/playroom'
import { pages } from 'playroom-theme/progress'
import { commands } from 'playroom-theme/studio'
import { defineDialog, defineNav, defineTabs, defineToast, type PlayroomTags } from 'playroom-theme/elements'
import { book, commit, inCave, note, onChange, startAgain, wheel } from './store'
import { age, canSell, caveOf, caves, cheeseOf, cheeses, day, emptyDraft, expected, isDue, kilos, money, plural, plusDays, round2, shops, spotName, SPOTS, stageOf, today, weight, type CaveId, type Cheese, type Order, type Wheel } from './domain'
import { $, art, chip, closeDialog, esc, num, openDialog, say, showErrors } from './ui'
import { clearFilters, csv, enterLedger, picked, refreshLedger } from './ledger'
import * as view from './views'

defineDialog(); defineNav(); defineTabs(); defineToast()

/* ---------- Pages ---------- */
let here = { name: '', arg: '', query: new URLSearchParams() }
const parse = (hash: string) => {
  const [path, query = ''] = hash.split('?')
  const [name, arg = ''] = path.split('/')
  return { name: name || 'today', arg: decodeURIComponent(arg), query: new URLSearchParams(query) }
}
const section: Record<string, string> = { wheel: 'ledger', order: 'orders', build: 'orders' }
const tabNames = ['cheese', 'cave', 'journal']
const tabs = $('#yield-tabs') as unknown as PlayroomTags['pr-tabs']

function draw() {
  document.body.dataset.playroom = book.theme === 'cave' ? 'midnight' : 'rind'
  $('#theme').setAttribute('aria-pressed', String(book.theme === 'cave'))
  // Another tab may have sold or removed a wheel that is in this draft.
  if (book.draft.wheels.some((id) => !wheel(id) || !canSell(wheel(id)!))) book.draft.wheels = book.draft.wheels.filter((id) => wheel(id) && canSell(wheel(id)!))
  switch (here.name) {
    case 'today': return view.drawToday()
    case 'ledger': return void refreshLedger()
    case 'weigh': return view.drawWeigh()
    case 'orders': return view.drawOrders()
    case 'build': return view.drawBuild()
    case 'yield': return view.drawYield()
    case 'make': return drawMake()
    case 'wheel': view.resetChart(); return view.drawWheel(here.arg)
    case 'order': return view.drawOrder(here.arg)
  }
}
onChange(draw)

const urlForYield = () => {
  const q = new URLSearchParams()
  const tab = tabNames[[...tabs.querySelectorAll('[role=tab]')].findIndex((t) => t.getAttribute('aria-selected') === 'true')]
  if (tab && tab !== 'cheese') q.set('tab', tab)
  if (tab === 'journal') { if (view.page > 1) q.set('page', String(view.page)); if (view.kind) q.set('kind', view.kind) }
  history.replaceState(null, '', '#yield' + (q.size ? '?' + q : ''))
}
tabs.addEventListener('pr-ready', () => {
  if (here.name === 'yield') tabs.controller!.select(Math.max(0, tabNames.indexOf(here.query.get('tab') ?? '')))
  tabs.addEventListener('pr-change', () => { if (here.name === 'yield' && location.hash.startsWith('#yield')) urlForYield() })
}, { once: true })

$('#skip').addEventListener('click', (e) => { e.preventDefault(); $('#main').focus() })

/* ---------- Jobs ---------- */
const freeSpots = (cave: CaveId, except = '') => {
  const used = new Set(inCave().filter((w) => w.cave === cave && w.id !== except).map((w) => w.spot))
  return [...Array(SPOTS).keys()].filter((n) => !used.has(n))
}
/** Put a wheel back where it was, or in the nearest gap if someone has filled it. */
function reshelve(w: Wheel) {
  if (freeSpots(w.cave, w.id).includes(w.spot)) return
  for (const c of [caveOf(w.cave), ...caves]) { const f = freeSpots(c.id, w.id); if (f.length) { w.cave = c.id; w.spot = f[0]; return } }
}
function turn(ids: string[], where: string) {
  const before = new Map(ids.map((id) => [id, wheel(id)!.turned]))
  for (const id of ids) wheel(id)!.turned = today()
  note('Turned', where)
  const entry = book.log[0]
  void commit()
  if (here.name === 'today') view.spin(ids)
  say(`${where} turned`, () => {
    for (const [id, d] of before) { const w = wheel(id); if (w) w.turned = d }
    book.log = book.log.filter((e) => e !== entry && !(e.d === entry.d && e.text === entry.text && e.kind === 'Turned'))
    void commit()
  })
}
function toggleOrder(id: string) {
  const d = book.draft, at = d.wheels.indexOf(id)
  if (at < 0) d.wheels.push(id)
  else { d.wheels.splice(at, 1); delete d.prices[id] }
  void commit()
  say(at < 0 ? `${id} added to the order` : `${id} taken out of the order`)
}
const go = (hash: string) => { location.hash = hash }

on(document.body, 'act', (act: string, el: HTMLElement) => {
  const id = el.dataset.id ?? ''
  const w = wheel(id)
  switch (act) {
    case 'find': return openFinder()
    case 'close-find': return $<HTMLDialogElement>('#finder').close()
    case 'theme': book.theme = book.theme === 'cave' ? 'day' : 'cave'; return void commit()
    case 'open': return go('#wheel/' + id)
    case 'fill': return go('#make?cave=' + el.dataset.cave)
    case 'only-due': view.toggleDue(); return draw()
    case 'turn-cave': {
      const ids = inCave().filter((x) => x.cave === el.dataset.cave && isDue(x)).map((x) => x.id)
      return turn(ids, `${plural(ids.length, 'wheel')} in ${caveOf(el.dataset.cave as CaveId).name}`)
    }
    case 'turn-one': return turn([id], id)
    case 'turn-picked': { const ids = [...picked]; picked.clear(); return turn(ids, plural(ids.length, 'wheel') + ' picked from the ledger') }
    case 'order-picked': {
      const add = [...picked].filter((x) => canSell(wheel(x)!) && !book.draft.wheels.includes(x))
      book.draft.wheels.push(...add); picked.clear(); void commit(false); return go('#build')
    }
    case 'unpick': picked.clear(); refreshLedger(); return $('#pick-all').focus()
    case 'clear-filters': return clearFilters()
    case 'csv': return say(`${plural(csv(), 'wheel')} saved to rindbook-ledger.csv`)
    case 'to-order': return toggleOrder(id)
    case 'hold': if (w) { w.hold = !w.hold; note('Edited', `${id} ${w.hold ? 'put on hold' : 'taken off hold'}`); void commit() } return
    case 'edit': return startEdit(id)
    case 'close-edit': return closeDialog('edit')
    case 'remove': {
      if (!w) return
      const at = book.wheels.indexOf(w), copy = structuredClone(w)
      const inDraft = book.draft.wheels.includes(id)
      book.wheels.splice(at, 1); note('Removed', `${id} ${cheeseOf(w.cheese).name}`)
      void commit(false)
      say(`${id} removed`, () => {
        if (!wheel(id)) { book.wheels.splice(at, 0, copy); reshelve(copy) }
        if (inDraft) book.draft.wheels.push(id)
        note('Edited', `${id} put back`); void commit(); go('#wheel/' + id)
      })
      return go('#ledger')
    }
    case 'drop-note': {
      if (!w) return
      const [gone] = w.notes.splice(Number(el.dataset.at), 1)
      void commit()
      return say('Note deleted', () => { wheel(id)?.notes.unshift(gone); void commit() })
    }
    case 'clear-weigh': { for (const x of view.weighRows()) delete book.weighing[x.id]; return void commit() }
    case 'drop-draft': {
      const old = structuredClone(book.draft)
      book.draft = emptyDraft(); showErrors('order', {}, ['shop', 'date', 'discount']); void commit()
      return say('Draft discarded', () => { book.draft = old; void commit() })
    }
    case 'send': case 'cancel-order': {
      const o = book.orders.find((x) => String(x.id) === id)
      if (!o) return
      const mine = () => o.lines.map((l) => wheel(l.wheel)).filter((x): x is Wheel => !!x)
      if (act === 'send') {
        const plan = o.date
        o.status = 'sent'; o.date = today(); for (const x of mine()) x.sent = true
        note('Order', `Order ${o.id} sent to ${o.shop}`); void commit()
        return say(`Order ${o.id} is on its way`, () => { const again = book.orders.find((x) => x.id === o.id); if (!again) return; again.status = 'packed'; again.date = plan; for (const x of mine()) { x.sent = false; reshelve(x) } note('Order', `Order ${o.id} is back in the caves`); void commit() })
      }
      const copy: Order = structuredClone(o)
      for (const x of mine()) x.order = null
      book.orders = book.orders.filter((x) => x !== o); note('Order', `Order ${o.id} cancelled`); void commit(false)
      say(`Order ${o.id} cancelled. Its wheels are back on sale.`, () => {
        if (copy.lines.some((l) => { const x = wheel(l.wheel); return !x || x.order })) return say('Some of those wheels have gone. Start a new order instead.')
        for (const l of copy.lines) wheel(l.wheel)!.order = copy.id
        book.orders.push(copy); note('Order', `Order ${copy.id} restored`); void commit(); go('#order/' + copy.id)
      })
      return go('#orders')
    }
    case 'print': return print()
    case 'page': view.setJournal(Number(el.dataset.to)); view.drawYield(); return urlForYield()
    case 'goto': return document.getElementById(el.dataset.to!)?.focus()
    case 'ask-reset': return openDialog('reset')
    case 'close-reset': return closeDialog('reset')
    case 'reset': closeDialog('reset'); picked.clear(); return void startAgain().then((ok) => say(ok ? 'Sample stock restored' : 'The book could not be reset. Try again.'))
  }
})

/* ---------- Weigh-in ---------- */
const weighForm = $<HTMLFormElement>('#weigh-form')
weighForm.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  if (!input.dataset.weigh) return
  if (input.value.trim()) book.weighing[input.dataset.weigh] = input.value; else delete book.weighing[input.dataset.weigh]
  view.drawWeighTotals()
  void commit(false)
})
weighForm.addEventListener('keydown', (e) => {
  const input = e.target as HTMLInputElement
  if (e.key !== 'Enter' || !input.dataset.weigh) return
  e.preventDefault() // Enter moves down the shelf, as a scale operator expects.
  const all = [...weighForm.querySelectorAll<HTMLInputElement>('[data-weigh]')]
  ;(all[all.indexOf(input) + 1] ?? weighForm.querySelector<HTMLElement>('[type=submit]'))?.focus()
})
weighForm.addEventListener('submit', (e) => {
  e.preventDefault()
  const { n, bad } = view.drawWeighTotals()
  if (bad) { weighForm.querySelector<HTMLElement>('[aria-invalid]')?.focus(); return say(`${plural(bad, 'weight')} to fix before saving`) }
  if (!n) { weighForm.querySelector<HTMLElement>('[data-weigh]')?.focus(); return say('Enter at least one weight first') }
  for (const w of view.weighRows()) {
    const { kg } = view.weighCheck(w)
    if (kg === undefined) continue
    const last = w.weights[w.weights.length - 1]
    if (last.d === today() && w.weights.length > 1) last.kg = kg; else w.weights.push({ d: today(), kg })
    delete book.weighing[w.id]
  }
  const cave = caveOf(view.weighCave).name
  note('Weighed', `${plural(n, 'wheel')} in ${cave}`)
  void commit()
  say(`${plural(n, 'weight')} saved for ${cave}`)
})

/* ---------- New order ---------- */
const orderForm = $<HTMLFormElement>('#order-form')
$('#order-shop').append(...shops.map((s) => new Option(s, s)))
const orderFields = ['shop', 'date', 'discount']
function orderErrors() {
  const d = book.draft, off = num(d.discount || '0')
  const errors: Record<string, string> = {}
  if (!d.shop) errors.shop = 'Choose a shop'
  if (!d.date) errors.date = 'Pick the day it leaves'
  else if (d.date < today()) errors.date = 'Pick today or a later day'
  if (!(off >= 0 && off <= 40)) errors.discount = 'Use a discount from 0 to 40'
  if (!d.wheels.length) errors.wheels = 'Add at least one wheel'
  for (const id of d.wheels) { const p = num(view.priceOf(id)); if (!(p > 0 && p < 200)) errors['price-' + id] = `Check the price for ${id}` }
  return errors
}
const allOrderFields = () => [...orderFields, ...book.draft.wheels.map((id) => 'price-' + id)]
orderForm.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement
  if (input.dataset.price) book.draft.prices[input.dataset.price] = input.value
  else if (input.name) book.draft[input.name as 'shop'] = input.value
  view.drawBuildTotals()
  if (!$('#order-errors').hidden) showErrors('order', orderErrors(), allOrderFields(), false)
  void commit(false)
})
orderForm.addEventListener('submit', (e) => {
  e.preventDefault()
  if (!showErrors('order', orderErrors(), allOrderFields())) return
  const d = book.draft
  const id = Math.max(1039, ...book.orders.map((o) => o.id)) + 1
  book.orders.push({ id, shop: d.shop, date: d.date, status: 'packed', discount: num(d.discount || '0'), note: d.note.trim(), lines: d.wheels.map((w) => ({ wheel: w, kg: weight(wheel(w)!), price: num(view.priceOf(w)) })) })
  for (const w of d.wheels) wheel(w)!.order = id
  book.draft = emptyDraft()
  note('Order', `Order ${id} packed for ${d.shop}`)
  void commit(false).then((ok) => say(ok ? `Order ${id} packed` : `Order ${id} is not saved yet. See the message above.`))
  go('#order/' + id)
})

/* ---------- Add wheels ---------- */
const makeForm = $<HTMLFormElement>('#make-form')
const makeField = (n: string) => makeForm.elements.namedItem(n) as HTMLInputElement
$('#make-cheeses').innerHTML = cheeses.map((c, i) => `<label class="pr-choice"><input type="radio" name="cheese" value="${c.id}" ${i ? '' : 'checked'}>${art(c.id)}<span>${c.name}<br><span class="font-normal">${c.milk}, ripe at ${c.target} days</span></span></label>`).join('')
const makeCheese = (): Cheese => cheeseOf((new FormData(makeForm).get('cheese') as Cheese['id']) ?? 'fellstone')
function startMake(cave: CaveId | null) {
  makeForm.reset()
  makeField('made').value = makeField('made').max = today()
  makeField('count').value = '4'
  makeField('kg').value = makeCheese().start.toFixed(2)
  drawMake()
  if (caves.some((c) => c.id === cave)) makeField('cave').value = cave!
  showErrors('make', {}, ['made', 'cave', 'count', 'kg'])
  preview()
}
function drawMake() {
  const cave = makeForm.elements.namedItem('cave') as HTMLSelectElement, keep = cave.value
  cave.innerHTML = caves.map((c) => `<option value="${c.id}">${c.name} (${freeSpots(c.id).length} free)</option>`).join('')
  if (keep) cave.value = keep
  preview()
}
function preview() {
  const c = makeCheese(), n = Number(makeField('count').value) || 0, kg = num(makeField('kg').value) || 0, made = makeField('made').value
  const end = expected(c, kg, c.target)
  $('#make-preview').innerHTML = `<h2 class="font-pr-display text-2xl text-pr-navy">${n > 0 ? plural(n, 'wheel') : 'No wheels'} of ${c.name}</h2>
    <div class="flex flex-wrap my-4 gap-1">${[...Array(Math.min(12, Math.max(0, Math.floor(n)))).keys()].map(() => art(c.id, 'size-10')).join('')}</div>
    <dl class="pr-stack gap-2">${([['Ready from', made ? day(plusDays(made, c.target), true) : 'Pick a day'], ['Turn every', plural(c.turn, 'day')], ['Milk weight in', kilos(round2(kg * n))], ['Weight when ripe', kilos(round2(end * n))], ['Worth when ripe', money(end * n * c.price)]] as const).map(([k, v]) => `<div class="flex justify-between gap-3"><dt>${k}</dt><dd class="font-bold">${v}</dd></div>`).join('')}</dl>`
}
function makeErrors() {
  const errors: Record<string, string> = {}
  const made = makeField('made').value, count = Number(makeField('count').value), kg = num(makeField('kg').value)
  const cave = makeField('cave').value as CaveId, free = freeSpots(cave).length
  if (!made) errors.made = 'Pick the day it was made'
  else if (made > today()) errors.made = 'Pick today or an earlier day'
  if (!Number.isInteger(count) || count < 1 || count > 12) errors.count = 'Add from 1 to 12 wheels at a time'
  else if (count > free) errors.cave = `${caveOf(cave).name} has room for ${free}. Choose another cave or add fewer.`
  if (!(kg >= 0.2 && kg <= 40)) errors.kg = 'Enter a weight from 0.2 to 40 kg'
  return errors
}
makeForm.addEventListener('input', (e) => {
  if ((e.target as HTMLInputElement).name === 'cheese') makeField('kg').value = makeCheese().start.toFixed(2)
  if (!$('#make-errors').hidden) showErrors('make', makeErrors(), ['made', 'cave', 'count', 'kg'], false)
  preview()
})
makeForm.addEventListener('submit', (e) => {
  e.preventDefault()
  if (!showErrors('make', makeErrors(), ['made', 'cave', 'count', 'kg'])) return
  const c = makeCheese(), made = makeField('made').value, cave = makeField('cave').value as CaveId, count = Number(makeField('count').value), kg = round2(num(makeField('kg').value))
  let no = Math.max(200, ...book.wheels.map((w) => Number(w.id.split('-')[1])))
  const spots = freeSpots(cave), ids: string[] = []
  for (let i = 0; i < count; i++) {
    const id = `${c.code}-${++no}`
    ids.push(id)
    book.wheels.push({ id, cheese: c.id, cave, spot: spots[i], made, turned: made, weights: [{ d: made, kg }], notes: [], hold: false, order: null, sent: false })
  }
  note('Made', `${plural(count, 'wheel')} of ${c.name}, ${ids[0]}${count > 1 ? ' to ' + ids[count - 1] : ''}`)
  void commit(false)
  say(`${plural(count, 'wheel')} on the shelf in ${caveOf(cave).name}`, () => {
    book.wheels = book.wheels.filter((w) => !ids.includes(w.id) || w.order)
    note('Removed', `${plural(count, 'new wheel')} of ${c.name}`); void commit()
  })
  go(`#ledger?search=&cheese=${encodeURIComponent(c.name)}&by=age`)
})

/* ---------- Edit ---------- */
const editForm = $<HTMLFormElement>('#edit-form')
const editField = (n: string) => editForm.elements.namedItem(n) as HTMLInputElement
let editing = ''
function spotOptions(keep: number) {
  const free = freeSpots(editField('cave').value as CaveId, editing)
  editField('spot').innerHTML = free.map((n) => `<option value="${n}" ${n === keep ? 'selected' : ''}>${spotName(n)}</option>`).join('')
}
function startEdit(id: string) {
  const w = wheel(id)
  if (!w) return
  editing = id
  $('#edit-title').textContent = `Edit ${id}`
  editField('made').value = w.made; editField('made').max = w.weights[1]?.d ?? today()
  editField('kg').value = w.weights[0].kg.toFixed(2)
  editField('cave').innerHTML = caves.map((c) => `<option value="${c.id}" ${c.id === w.cave ? 'selected' : ''} ${freeSpots(c.id, id).length ? '' : 'disabled'}>${c.name}</option>`).join('')
  spotOptions(w.spot)
  showErrors('edit', {}, ['made', 'kg'])
  openDialog('edit')
}
editField('cave').addEventListener('change', () => spotOptions(-1))
editForm.addEventListener('submit', (e) => {
  e.preventDefault()
  const w = wheel(editing)
  if (!w) return closeDialog('edit')
  const made = editField('made').value, kg = num(editField('kg').value), next = w.weights[1]
  const errors: Record<string, string> = {}
  if (!made) errors.made = 'Pick the day it was made'
  else if (made > (next?.d ?? today())) errors.made = next ? `Must be before the ${day(next.d)} weighing` : 'Pick today or an earlier day'
  if (!(kg >= 0.2 && kg <= 40)) errors.kg = 'Enter a weight from 0.2 to 40 kg'
  else if (next && kg < next.kg) errors.kg = `Can’t be lighter than the next weighing, ${next.kg.toFixed(2)} kg`
  if (!showErrors('edit', errors, ['made', 'kg'])) return
  w.made = made; w.weights[0] = { d: made, kg: round2(kg) }
  if (w.turned < made) w.turned = made
  w.cave = editField('cave').value as CaveId; w.spot = Number(editField('spot').value)
  note('Edited', `${w.id}, now on ${caveOf(w.cave).short} ${spotName(w.spot)}`)
  closeDialog('edit')
  void commit()
  say(`${w.id} saved`)
})
document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement
  if (form.id !== 'note-form') return
  e.preventDefault()
  const text = (form.elements.namedItem('text') as HTMLTextAreaElement).value.trim(), w = wheel(form.dataset.id!)
  if (!showErrors('note', text ? {} : { text: 'Write something before you add it' }, ['text']) || !w) return
  w.notes.unshift({ d: today(), text }); note('Tasted', `${w.id}: ${text}`)
  void commit()
  say('Note added')
})
document.addEventListener('change', (e) => {
  const el = e.target as HTMLSelectElement
  if (el.id === 'journal-kind') { view.setJournal(1, el.value); view.drawYield(); urlForYield() }
})

/* ---------- Finder ---------- */
const finder = commands($<HTMLDialogElement>('#finder'), { run: (hash) => go(hash) })
function openFinder() {
  const item = (hash: string, html: string) => `<button type="button" data-command="${hash}"><span class="flex items-center gap-2">${html}</span></button>`
  $('#finder-list').innerHTML = [...document.querySelectorAll<HTMLAnchorElement>('.pr-nav a')].map((a) => item(a.hash, esc(a.textContent!))).join('') +
    book.orders.map((o) => item('#order/' + o.id, `Order ${o.id}, ${esc(o.shop)}`)).join('') +
    book.wheels.map((w) => item('#wheel/' + w.id, `${art(w.cheese, 'size-6 shrink-0')}<span>${w.id} ${cheeseOf(w.cheese).name}, ${age(w)} days</span><span class="ms-auto">${chip(stageOf(w))}</span>`)).join('')
  finder.open()
}
addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) { e.preventDefault(); openFinder() }
})

// Last, once every form and list above is ready to be drawn.
pages($('#app'), {
  resolve: (hash) => {
    const { name } = parse(hash)
    return document.querySelector(`[data-page="${CSS.escape(name)}"]`) ? name : 'lost'
  },
  change(name, hash) {
    here = { ...parse(hash), name }
    // Back can be pressed with a dialog open. Don't leave it over the next page.
    for (const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) d.close()
    // The nav link is #ledger, but filtered addresses are #ledger?cave=…, so set the mark here.
    for (const a of document.querySelectorAll('.pr-nav a')) {
      if (a.getAttribute('href') === '#' + (section[name] ?? name)) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    }
    if (name === 'ledger') enterLedger(here.query.toString())
    if (name === 'weigh') view.drawWeigh(caves.find((c) => c.id === here.arg)?.id ?? 'north')
    if (name === 'yield') {
      view.setJournal(Number(here.query.get('page')) || 1, here.query.get('kind') ?? '')
      tabs.controller?.select(Math.max(0, tabNames.indexOf(here.query.get('tab') ?? '')))
    }
    if (name === 'make') startMake(here.query.get('cave') as CaveId | null)
    if (name !== 'ledger' && name !== 'weigh' && name !== 'make') draw()
    const title = { today: 'Today', ledger: 'Ledger', weigh: 'Weigh-in', orders: 'Orders', build: 'New order', yield: 'Yield', make: 'Add wheels', wheel: here.arg, order: 'Order ' + here.arg, lost: 'Not found' }[name]
    document.title = `${title} | Rindbook`
    scrollTo(0, 0)
  },
})
