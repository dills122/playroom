import { catalog } from 'playroom-theme/collection'
import { sortable } from 'playroom-theme/table'
import { book, wheel } from './store'
import { age, canSell, caveOf, caves, cheeseOf, cheeses, dueIn, isDue, kilos, loss, money, pct, plural, round2, spotName, stageOf, stages, value, weight, type Wheel } from './domain'
import { $, art, chip, paint, wheelLink } from './ui'

/* catalog() searches every own field, so numbers live in getters where a search can't hit them. */
class Row {
  id: string; cheese: string; milk: string; cave: string; stage: string
  constructor(w: Wheel) {
    const c = cheeseOf(w.cheese)
    this.id = w.id; this.cheese = c.name; this.milk = c.milk; this.cave = caveOf(w.cave).name; this.stage = stageOf(w)
  }
  get wheel() { return wheel(this.id)! }
  get due() { return isDue(this.wheel) ? 'yes' : '' }
}
const columns = ['', 'wheel', 'cheese', 'shelf', 'age', 'weight', 'lost', 'stage', 'turn', 'value']
const table = $<HTMLTableElement>('#ledger-table')
const form = $<HTMLFormElement>('#filters')
const field = <T extends HTMLElement>(n: string) => form.elements.namedItem(n) as unknown as T
const all = $<HTMLInputElement>('#pick-all')
export const picked = new Set<string>()
let shown: Row[] = []
let params = new URLSearchParams()
let list: ReturnType<typeof catalog<Row>> | undefined

const option = (v: string, label = v) => new Option(label, v)
field<HTMLSelectElement>('cheese').append(...cheeses.map((c) => option(c.name)))
field<HTMLSelectElement>('cave').append(...caves.map((c) => option(c.name)))
field<HTMLSelectElement>('stage').options[0].value = 'caves'
field<HTMLSelectElement>('stage').append(...stages.map((s) => option(s)), option('all', 'Every wheel'))

const order = sortable(table)

function row({ wheel: w }: Row) {
  const c = cheeseOf(w.cheese)
  const stage = stageOf(w)
  const next = dueIn(w)
  const tr = document.createElement('tr')
  tr.innerHTML = `
    <td><input type="checkbox" class="size-5 align-middle accent-pr-primary" data-pick="${w.id}" aria-label="Select ${w.id}" ${picked.has(w.id) ? 'checked' : ''} ${w.sent ? 'disabled' : ''}></td>
    <th scope="row" class="whitespace-nowrap">${wheelLink(w.id)}</th>
    <td><span class="flex items-center gap-2 whitespace-nowrap">${art(w.cheese, 'size-7 shrink-0')}${c.name}</span></td>
    <td class="whitespace-nowrap" data-sort-value="${w.sent ? '' : w.cave + ' ' + spotName(w.spot)}">${w.sent ? 'Left the cave' : `${caveOf(w.cave).short} ${spotName(w.spot)}`}</td>
    <td class="num whitespace-nowrap" data-sort-value="${age(w)}">${plural(age(w), 'day')}</td>
    <td class="num whitespace-nowrap" data-sort-value="${weight(w)}">${kilos(weight(w))}</td>
    <td class="num" data-sort-value="${loss(w)}">${pct(loss(w))}</td>
    <td data-sort-value="${stages.indexOf(stage)}">${chip(stage)}</td>
    <td class="whitespace-nowrap" data-sort-value="${w.sent ? '' : next}">${w.sent ? '' : next > 0 ? `in ${plural(next, 'day')}` : `<strong class="text-pr-warning">${next === 0 ? 'Today' : plural(-next, 'day') + ' late'}</strong>`}</td>
    <td class="num" data-sort-value="${value(w)}">${money(value(w))}</td>`
  return tr
}

const sum = (ws: Wheel[]) => ({
  kg: round2(ws.reduce((n, w) => n + weight(w), 0)),
  start: ws.reduce((n, w) => n + w.weights[0].kg, 0),
  worth: ws.reduce((n, w) => n + value(w), 0),
})

export function drawPicked() {
  for (const id of picked) if (!wheel(id) || wheel(id)!.sent) picked.delete(id)
  const ws = [...picked].map((id) => wheel(id)!)
  const bar = $('#picked')
  const active = document.activeElement
  if (!ws.length && bar.contains(active)) all.focus()
  bar.hidden = !ws.length
  const s = sum(ws)
  const sell = ws.filter(canSell).length
  paint(bar, ws.length ? `
    <strong class="tabular-nums">${plural(ws.length, 'wheel')}, ${kilos(s.kg)}, ${money(s.worth)}</strong>
    <span class="pr-cluster sm:ms-auto">
      <button type="button" class="pr-button" data-act="turn-picked" data-key="turn-picked">Mark turned</button>
      <button type="button" class="pr-button" data-tone="paper" data-act="order-picked" data-key="order-picked" ${sell ? '' : 'disabled'}>Add ${sell} to order</button>
      <button type="button" class="pr-button" data-tone="paper" data-act="unpick" data-key="unpick">Clear selection</button>
    </span>` : '')
  const free = shown.filter((r) => !r.wheel.sent)
  all.checked = !!free.length && free.every((r) => picked.has(r.id))
  all.indeterminate = !all.checked && free.some((r) => picked.has(r.id))
}

function changed(rows: Row[]) {
  shown = rows
  const ws = rows.map((r) => r.wheel)
  const s = sum(ws)
  table.tFoot!.innerHTML = ws.length ? `<tr><td></td><th scope="row" colspan="4">${plural(ws.length, 'wheel')} shown</th>
    <td class="num whitespace-nowrap">${kilos(s.kg)}</td><td class="num">${pct(1 - s.kg / s.start)}</td>
    <td colspan="2" class="whitespace-nowrap">${plural(ws.filter(isDue).length, 'turn')} due</td><td class="num">${money(s.worth)}</td></tr>` : ''
  drawPicked()
  remember()
}
function remember() {
  if (!location.hash.startsWith('#ledger')) return
  const q = params.toString()
  history.replaceState(history.state, '', '#ledger' + (q ? '?' + q : ''))
}

export function enterLedger(query: string) {
  list?.destroy()
  form.reset()
  params = new URLSearchParams(query)
  const at = Math.max(1, columns.indexOf(params.get('by') ?? 'wheel'))
  order.sort(at, params.get('dir') === 'desc' ? 'descending' : 'ascending')
  list = catalog(book.wheels.map((w) => new Row(w)), {
    search: field<HTMLInputElement>('search'),
    filters: { cheese: field<HTMLSelectElement>('cheese'), cave: field<HTMLSelectElement>('cave'), stage: field<HTMLSelectElement>('stage'), due: field<HTMLInputElement>('due') },
    predicates: { stage: (r, v) => (v === 'all' ? true : v === 'caves' ? !r.wheel.sent : r.stage === v) },
    plurals: true, params, list: table.tBodies[0], render: row, empty: $('#ledger-empty'), change: changed,
  })
  list.update()
}
export const refreshLedger = () => list?.replace(book.wheels.map((w) => new Row(w)))
export const clearFilters = () => { list?.reset(); field<HTMLInputElement>('search').focus() }

// sortable() has no change event, so read the heading after its own click handler has run.
table.tHead!.addEventListener('click', () => {
  const heads = [...table.tHead!.rows[0].cells]
  const i = heads.findIndex((h) => h.hasAttribute('aria-sort'))
  if (i < 1) return
  const desc = heads[i].getAttribute('aria-sort') === 'descending'
  if (i > 1 || desc) params.set('by', columns[i]); else params.delete('by')
  if (desc) params.set('dir', 'desc'); else params.delete('dir')
  remember()
})
table.addEventListener('change', (e) => {
  const box = e.target as HTMLInputElement
  if (box === all) for (const r of shown) { if (!r.wheel.sent) all.checked ? picked.add(r.id) : picked.delete(r.id) }
  else if (box.dataset.pick) box.checked ? picked.add(box.dataset.pick) : picked.delete(box.dataset.pick)
  for (const b of table.querySelectorAll<HTMLInputElement>('[data-pick]')) b.checked = picked.has(b.dataset.pick!)
  drawPicked()
})

export function csv() {
  const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`
  const byRow = new Map(shown.map((r) => [r.id, r]))
  const ids = [...table.querySelectorAll<HTMLElement>('[data-pick]')].map((b) => b.dataset.pick!).filter((id) => byRow.has(id))
  const lines = [['Wheel', 'Cheese', 'Cave', 'Shelf', 'Made', 'Days', 'Weight kg', 'Lost %', 'Stage', 'Value GBP'], ...ids.map((id) => {
    const w = wheel(id)!
    return [id, cheeseOf(w.cheese).name, w.sent ? '' : caveOf(w.cave).name, w.sent ? '' : spotName(w.spot), w.made, age(w), weight(w), (loss(w) * 100).toFixed(1), stageOf(w), value(w).toFixed(2)]
  })]
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  a.download = 'rindbook-ledger.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return ids.length
}
