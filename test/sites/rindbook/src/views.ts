import { grid, picker } from 'playroom-theme/playroom'
import { sortable } from 'playroom-theme/table'
import { book, inCave, wheel } from './store'
import { age, between, canSell, caveOf, caves, cheeseOf, cheeses, day, dueIn, expected, isDue, kilos, longDay, loss, money, pct, plural, plusDays, round2, spotName, SPOTS, stageOf, today, totals, value, weight, type CaveId, type Order, type Wheel } from './domain'
import { $, art, chip, esc, num, paint, wheelLink } from './ui'

const heading = (title: string, extra = '') => `<div class="flex flex-wrap items-end justify-between gap-4 mb-5"><h1 class="pr-heading">${title}</h1>${extra}</div>`
const sumKg = (ws: Wheel[]) => round2(ws.reduce((n, w) => n + weight(w), 0))
const status = (o: Order) => `<span class="pr-chip" data-tone="${o.status === 'sent' ? 'success' : 'primary'}">${o.status === 'sent' ? 'Sent' : 'Packed'}</span>`

/* ---------- Today ---------- */
let grids: { destroy(): void }[] = []
let onlyDue = false
export const toggleDue = () => { onlyDue = !onlyDue }

function vault(id: CaveId) {
  const cave = caveOf(id)
  const here = inCave().filter((w) => w.cave === id)
  const due = here.filter(isDue)
  const at = new Map(here.map((w) => [w.spot, w]))
  const spots = [...Array(SPOTS).keys()].map((n) => {
    const w = at.get(n)
    if (!w) return `<button type="button" class="spot" data-empty data-act="fill" data-cave="${id}" data-key="${id}-${n}" aria-label="Shelf ${spotName(n)}, empty. Add wheels here."></button>`
    const label = `${w.id}, ${cheeseOf(w.cheese).name}, shelf ${spotName(n)}, ${stageOf(w).toLowerCase()}${isDue(w) ? ', due a turn' : ''}`
    return `<button type="button" class="spot" data-act="open" data-id="${w.id}" data-key="${id}-${n}" title="${esc(label)}" aria-label="${esc(label)}" ${isDue(w) ? 'data-due' : onlyDue ? 'data-faded' : ''}>${art(w.cheese, '')}</button>`
  })
  const planks = [0, 1, 2, 3].map((p) => `<div class="plank grid grid-cols-6 pt-2">${spots.slice(p * 6, p * 6 + 6).join('')}</div>`).join('')
  return `<section aria-labelledby="cave-${id}" class="flex flex-col">
    <div class="vault px-4 pt-6 pb-3 grow">
      <h2 id="cave-${id}" class="font-pr-display text-2xl text-center leading-tight">${cave.name}</h2>
      <p class="text-center mb-2 opacity-85">${cave.climate}</p>
      <div data-shelves role="group" aria-label="${cave.name} shelves. Use the arrow keys to move between wheels.">${planks}</div>
    </div>
    <div class="pr-cluster justify-between mt-3">
      <span class="tabular-nums">${here.length} of ${SPOTS} spots, ${kilos(sumKg(here))}</span>
      <button type="button" class="pr-button" data-act="turn-cave" data-cave="${id}" data-key="turn-${id}" ${due.length ? '' : 'disabled'}>${due.length ? `Turn ${due.length} due` : 'All turned'}</button>
    </div>
  </section>`
}
export function drawToday() {
  const here = inCave()
  const due = here.filter(isDue)
  const ready = here.filter(canSell).sort((a, b) => age(b) / cheeseOf(b.cheese).target - age(a) / cheeseOf(a.cheese).target)
  const next = book.orders.filter((o) => o.status === 'packed').sort((a, b) => a.date.localeCompare(b.date))
  grids.forEach((g) => g.destroy())
  paint($('#view-today'), `
    <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <p class="font-bold text-pr-text-muted">${longDay(today())}</p>
        <h1 class="pr-heading">${due.length ? `${plural(due.length, 'wheel')} to turn` : 'Everything is turned'}</h1>
      </div>
      <button type="button" class="pr-button" data-tone="paper" data-act="only-due" data-key="only-due" aria-pressed="${onlyDue}">Show only due</button>
    </div>
    <div class="grid gap-6 lg:grid-cols-3">${caves.map((c) => vault(c.id)).join('')}</div>
    <ul class="flex flex-wrap gap-x-5 gap-y-1 mt-5 pt-3 border-t-2 border-pr-border" aria-label="Cheeses">
      ${cheeses.map((c) => `<li><a class="inline-flex items-center gap-2 py-1 link" href="#ledger?cheese=${encodeURIComponent(c.name)}">${art(c.id, 'size-6')}${c.name}</a></li>`).join('')}
      <li class="inline-flex items-center gap-2 py-1"><span class="size-3 rounded-full bg-[#ffd34d] border-2 border-[#0e2329]"></span>Due a turn</li>
    </ul>
    <div class="grid gap-6 mt-8 lg:grid-cols-3">
      <section class="lg:col-span-2">
        <div class="flex flex-wrap items-baseline justify-between gap-3 mb-2"><h2 class="font-pr-display text-2xl text-pr-navy">Ready to leave</h2><a class="link" href="#ledger?stage=Ready">All ready wheels</a></div>
        ${ready.length ? `<ul class="border-t-2 border-pr-navy">${ready.slice(0, 6).map((w) => `<li class="pr-list-item">${art(w.cheese)}<span class="grow basis-40"><strong>${cheeseOf(w.cheese).name}</strong> ${wheelLink(w.id)}<br><span class="text-pr-text-muted">${age(w)} days old, ${kilos(weight(w))}, ${money(value(w))}</span></span>${chip(stageOf(w))}
          <button type="button" class="pr-button" data-tone="paper" data-act="to-order" data-id="${w.id}" data-key="order-${w.id}" aria-label="${book.draft.wheels.includes(w.id) ? 'Remove' : 'Add'} ${w.id} ${book.draft.wheels.includes(w.id) ? 'from' : 'to'} order">${book.draft.wheels.includes(w.id) ? 'In order' : 'Add to order'}</button></li>`).join('')}</ul>` : '<p class="pr-notice" data-tone="hint">Nothing is ripe today.</p>'}
      </section>
      <section>
        <h2 class="font-pr-display text-2xl text-pr-navy mb-2">Leaving soon</h2>
        ${book.draft.wheels.length ? `<p class="pr-notice mb-3" data-tone="hint">You have ${plural(book.draft.wheels.length, 'wheel')} in an unfinished order. <a class="link" href="#build">Finish it</a></p>` : ''}
        ${next.length ? `<ul class="border-t-2 border-pr-navy">${next.slice(0, 5).map((o) => `<li><a class="pr-list-item" href="#order/${o.id}"><span class="grow">${esc(o.shop)}</span><span class="font-normal">${day(o.date)}</span></a></li>`).join('')}</ul>` : '<p>No orders are packed. <a class="link" href="#build">Start one</a></p>'}
        <h2 class="font-pr-display text-2xl text-pr-navy mt-6 mb-2">Latest in the journal</h2>
        <ul class="border-t-2 border-pr-navy">${book.log.slice(0, 4).map((e) => `<li class="pr-list-item"><span class="font-bold">${e.kind}</span><span class="grow basis-32">${esc(e.text)}</span><span class="text-pr-text-muted">${e.d === today() ? 'Today' : day(e.d)}</span></li>`).join('')}</ul>
        <a class="link inline-block mt-2" href="#yield?tab=journal">Whole journal</a>
      </section>
    </div>`)
  grids = [...document.querySelectorAll<HTMLElement>('[data-shelves]')].map((el) => grid(el, 6))
}
/** Spin the wheels that were just turned. */
export function spin(ids: string[]) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const id of ids) $('#view-today').querySelector(`[data-id="${id}"] svg`)?.animate([{ transform: 'rotate(-180deg)' }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' })
}

/* ---------- Wheel ---------- */
const chartBox = new ResizeObserver(() => drawChart())
let charted: Wheel | undefined
export function drawWheel(id: string) {
  const root = $('#view-wheel')
  const w = wheel(id)
  charted = w
  if (!w) { paint(root, `${heading('No such wheel')}<p class="mb-4">${esc(id)} isn’t in the book. It may have been removed.</p><a class="pr-button" href="#ledger">Open the ledger</a>`); return }
  const c = cheeseOf(w.cheese)
  const stage = stageOf(w)
  const next = dueIn(w)
  const inDraft = book.draft.wheels.includes(id)
  const facts: [string, string][] = [
    ['Shelf', w.sent ? 'Left the cave' : `${caveOf(w.cave).name}, ${spotName(w.spot)}`],
    ['Made', `${day(w.made, true)}, ${plural(age(w), 'day')} ago`],
    ['Ready from', day(plusDays(w.made, c.target), true)],
    ['Weight now', `${kilos(weight(w))}, down ${pct(loss(w))}`],
    ['Worth', `${money(value(w))} at ${money(c.price)}/kg`],
    ['Last turned', w.sent ? day(w.turned) : `${day(w.turned)}, ${next > 0 ? `next in ${plural(next, 'day')}` : 'due now'}`],
  ]
  if (w.order) facts.push(['Order', `<a class="link" href="#order/${w.order}">${w.order}</a>`])
  paint(root, `
    <nav class="pr-crumbs mb-4" aria-label="Breadcrumb"><a href="#ledger">Ledger</a><a href="#ledger?cheese=${encodeURIComponent(c.name)}">${c.name}</a><span aria-current="page">${id}</span></nav>
    <div class="grid gap-6 lg:grid-cols-[22rem_1fr] items-start">
      <div class="vault px-6 pt-10 pb-4 text-center">${art(w.cheese, 'w-52 max-w-full mx-auto')}<div class="plank -mt-1 mb-3"></div>
        <p>${c.milk} milk. ${c.rind}.</p><p class="opacity-85">${c.blurb}</p></div>
      <div class="pr-stack">
        <div class="flex flex-wrap items-center gap-3"><h1 class="pr-heading">${c.name} ${id}</h1>${chip(stage)}</div>
        <dl class="grid sm:grid-cols-2 gap-x-6 border-t-2 border-pr-navy">${facts.map(([k, v]) => `<div class="flex justify-between gap-3 py-2 border-b border-pr-border"><dt class="text-pr-text-muted">${k}</dt><dd class="font-bold text-end">${v}</dd></div>`).join('')}</dl>
        ${w.sent ? '' : `<div class="pr-cluster">
          <button type="button" class="pr-button" data-act="turn-one" data-id="${id}" data-key="turn" ${w.turned === today() ? 'disabled' : ''}>${w.turned === today() ? 'Turned today' : 'Mark turned'}</button>
          ${canSell(w) ? `<button type="button" class="pr-button" data-tone="secondary" data-act="to-order" data-id="${id}" data-key="order">${inDraft ? 'Take out of order' : 'Add to order'}</button>` : ''}
          <button type="button" class="pr-button" data-tone="paper" data-act="edit" data-id="${id}" data-key="edit">Edit</button>
          ${w.order ? '' : `<button type="button" class="pr-button" data-tone="paper" data-act="hold" data-id="${id}" data-key="hold" aria-pressed="${w.hold}">On hold</button>
          <button type="button" class="pr-button" data-tone="danger" data-act="remove" data-id="${id}">Remove</button>`}
        </div>`}
        ${w.order && !w.sent ? `<p class="pr-notice" data-tone="hint">This wheel is promised to order ${w.order}. Cancel that order before you remove the wheel.</p>` : ''}
      </div>
    </div>
    <div class="grid gap-8 mt-8 lg:grid-cols-[1fr_22rem] items-start">
      <section class="min-w-0"><h2 class="font-pr-display text-2xl text-pr-navy">Weight since it was made</h2>
        <div id="wheel-chart" class="relative mt-2"></div>
        <details class="mt-2"><summary class="cursor-pointer font-bold py-2">Every weighing</summary>
          <table class="pr-data"><thead><tr><th scope="col">Date</th><th scope="col">Weight</th><th scope="col">Lost since start</th></tr></thead><tbody>${[...w.weights].reverse().map((x) => `<tr><td>${day(x.d, true)}</td><td>${kilos(x.kg)}</td><td>${pct(1 - x.kg / w.weights[0].kg)}</td></tr>`).join('')}</tbody></table></details></section>
      <section><h2 class="font-pr-display text-2xl text-pr-navy mb-2">Tasting notes</h2>
        <form id="note-form" data-id="${id}" class="pr-stack items-start" novalidate>
          <label class="pr-field w-full">New note <textarea class="pr-input" name="text" id="note-text" rows="2" maxlength="240" aria-describedby="note-text-error"></textarea><small class="pr-error" id="note-text-error"></small></label>
          <button type="submit" class="pr-button" data-tone="paper" data-key="add-note">Add note</button></form>
        ${w.notes.length ? `<ul class="mt-4 border-t-2 border-pr-navy">${w.notes.map((n, i) => `<li class="pr-list-item"><span class="grow basis-40"><span class="text-pr-text-muted">${n.d === today() ? 'Today' : day(n.d)}</span><br>${esc(n.text)}</span><button type="button" class="link p-2 cursor-pointer" data-act="drop-note" data-id="${id}" data-at="${i}" aria-label="Delete note from ${day(n.d)}">Delete</button></li>`).join('')}</ul>` : '<p class="mt-4 text-pr-text-muted">Nobody has tasted this one yet.</p>'}
      </section>
    </div>`)
  chartBox.disconnect()
  chartBox.observe($('#wheel-chart'))
}

let chartWidth = 0
function drawChart() {
  const box = document.querySelector<HTMLElement>('#wheel-chart')
  const w = charted
  if (!box || !w || !box.clientWidth) return
  const W = box.clientWidth, H = 240, L = 44, R = 88, T = 14, B = 30
  if (W === chartWidth && box.firstChild) return
  chartWidth = W
  const c = cheeseOf(w.cheese), start = w.weights[0].kg
  const end = Math.max(age(w), c.target)
  const pts = w.weights.map((p) => ({ ...p, t: between(w.made, p.d) }))
  const low = Math.min(...pts.map((p) => p.kg), expected(c, start, end)), room = Math.max(0.08, (start - low) * 0.12)
  const lo = low - room, hi = start + room
  const x = (t: number) => L + (t / end) * (W - L - R), y = (kg: number) => T + ((hi - kg) / (hi - lo)) * (H - T - B)
  const line = (ps: { t: number; kg: number }[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.kg).toFixed(1)}`).join('')
  const plan = [...Array(41).keys()].map((i) => ({ t: (i / 40) * end, kg: expected(c, start, (i / 40) * end) }))
  const last = pts[pts.length - 1], planEnd = plan[40]
  const ticks = [0, 1, 2, 3].map((i) => lo + room / 2 + ((hi - lo - room) * i) / 3)
  let ly = y(last.kg), py = y(planEnd.kg)
  if (Math.abs(ly - py) < 18 && x(last.t) > W - R - 70) { const m = (ly + py) / 2, up = ly <= py ? -1 : 1; ly = m + up * 9; py = m - up * 9 }
  box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Weight fell from ${kilos(start)} to ${kilos(last.kg)} over ${last.t} days. The plan for ${c.name} at ${end} days is ${kilos(planEnd.kg)}." class="block text-pr-text-muted" font-size="13">
    ${ticks.map((k) => `<path d="M${L} ${y(k)}H${W - R}" stroke="var(--pr-border)" stroke-opacity=".4"/><text x="${L - 6}" y="${y(k) + 4}" text-anchor="end" fill="currentColor">${k.toFixed(2)}</text>`).join('')}
    <text x="${L}" y="${H - 8}" fill="currentColor">Made</text><text x="${W - R}" y="${H - 8}" text-anchor="end" fill="currentColor">Day ${end}</text>
    <path d="${line(plan)}" fill="none" stroke="var(--pr-text-muted)" stroke-width="2" stroke-dasharray="5 5"/>
    <path d="${line(pts)}" fill="none" stroke="var(--measured)" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map((p) => `<circle cx="${x(p.t)}" cy="${y(p.kg)}" r="${pts.length > 14 ? 2.5 : 4}" fill="var(--measured)" stroke="var(--pr-canvas)" stroke-width="1.5"/>`).join('')}
    <text x="${x(last.t) + 9}" y="${ly + 4}" font-weight="700" fill="var(--pr-ink)">Scales</text>
    <text x="${W - R + 9}" y="${py + 4}" fill="currentColor">Plan</text>
    <g id="cursor" visibility="hidden"><path d="M0 ${T}V${H - B}" stroke="var(--pr-ink)"/></g></svg>
    <output class="absolute top-0 pointer-events-none bg-pr-secondary text-pr-on-secondary font-bold px-2 py-1 whitespace-nowrap" hidden></output>`
  const tip = box.querySelector('output')!, cursor = box.querySelector('#cursor')!
  box.onpointermove = (e) => {
    const at = e.clientX - box.getBoundingClientRect().left
    const p = pts.reduce((a, b) => (Math.abs(x(b.t) - at) < Math.abs(x(a.t) - at) ? b : a))
    cursor.setAttribute('visibility', 'visible'); cursor.setAttribute('transform', `translate(${x(p.t)} 0)`)
    tip.hidden = false; tip.textContent = `${day(p.d)}: ${kilos(p.kg)}`
    tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x(p.t) - tip.offsetWidth / 2)) + 'px'
  }
  box.onpointerleave = () => { tip.hidden = true; cursor.setAttribute('visibility', 'hidden') }
}
export const resetChart = () => { chartWidth = 0 }

/* ---------- Weigh-in ---------- */
export let weighCave: CaveId = 'north'
const caveButtons = $('#weigh-caves')
caveButtons.innerHTML = caves.map((c) => `<button type="button" class="pr-button" data-tone="paper">${c.name}</button>`).join('')
const pickCave = picker(caveButtons, 0, (i) => { history.pushState(null, '', '#weigh/' + caves[i].id); drawWeigh(caves[i].id) })
export function weighCheck(w: Wheel): { kg?: number; error?: string; warn?: string } {
  const raw = book.weighing[w.id]?.trim()
  if (!raw) return {}
  const kg = num(raw)
  if (!Number.isFinite(kg) || kg <= 0) return { error: 'Enter a weight such as 4.25' }
  if (kg > weight(w)) return { error: `Heavier than last time (${weight(w).toFixed(2)})` }
  if (1 - kg / weight(w) > 0.08) return { kg: round2(kg), warn: 'Big drop. Check the scales.' }
  return { kg: round2(kg) }
}
export const weighRows = () => inCave().filter((w) => w.cave === weighCave).sort((a, b) => a.spot - b.spot)
export function drawWeigh(cave: CaveId = weighCave) {
  weighCave = cave
  pickCave(caves.findIndex((c) => c.id === cave))
  const rows = weighRows()
  paint($('#weigh-form'), rows.length ? `
    <div class="pr-data-scroll bg-pr-surface border-2 border-pr-navy" tabindex="0" role="region" aria-label="Weights in ${caveOf(cave).name}">
    <table class="pr-data ledger"><thead><tr><th scope="col">Shelf</th><th scope="col">Wheel</th><th scope="col">New weight, kg</th><th scope="col" class="num">Last time</th><th scope="col">Cheese</th></tr></thead>
    <tbody>${rows.map((w) => `<tr><td>${spotName(w.spot)}</td><th scope="row" class="whitespace-nowrap">${wheelLink(w.id)}</th>
      <td><input class="pr-input w-24 text-end" inputmode="decimal" autocomplete="off" id="weigh-${w.id}" data-weigh="${w.id}" value="${esc(book.weighing[w.id] ?? '')}" aria-label="New weight for ${w.id} in kilograms" aria-describedby="weigh-${w.id}-out"><span class="block" id="weigh-${w.id}-out"></span></td>
      <td class="num whitespace-nowrap">${kilos(weight(w))}<br><span class="text-pr-text-muted">${day(w.weights[w.weights.length - 1].d)}</span></td>
      <td><span class="flex items-center gap-2 whitespace-nowrap">${art(w.cheese, 'size-7 shrink-0')}${cheeseOf(w.cheese).name}</span></td></tr>`).join('')}</tbody></table></div>
    <div class="flex flex-wrap items-center justify-between gap-4 mt-4"><p id="weigh-sum" role="status" class="font-bold tabular-nums"></p>
      <div class="pr-cluster"><button type="button" class="pr-button" data-tone="paper" data-act="clear-weigh" data-key="clear-weigh">Clear this cave</button><button type="submit" class="pr-button" data-key="save-weigh">Save weights</button></div></div>`
    : `<p class="pr-notice" data-tone="hint">${caveOf(cave).name} is empty. <a class="link" href="#make">Add wheels</a> to start weighing.</p>`)
  drawWeighTotals()
}
export function drawWeighTotals() {
  let n = 0, drop = 0, bad = 0
  const rows = weighRows()
  for (const w of rows) {
    const r = weighCheck(w), input = document.getElementById('weigh-' + w.id), out = document.getElementById(`weigh-${w.id}-out`)
    if (!input || !out) continue
    if (r.error) { input.setAttribute('aria-invalid', 'true'); bad++ } else input.removeAttribute('aria-invalid')
    if (r.kg !== undefined) { n++; drop += weight(w) - r.kg }
    out.className = 'block max-w-44 ' + (r.error ? 'text-pr-danger font-bold' : r.warn ? 'text-pr-warning font-bold' : '')
    out.textContent = r.error ?? (r.kg === undefined ? '' : `−${pct(1 - r.kg / weight(w))}${r.warn ? '. ' + r.warn : ''}`)
  }
  const sum = document.querySelector('#weigh-sum')
  if (sum) sum.textContent = `${n} of ${rows.length} weighed, ${kilos(round2(drop))} lost${bad ? `, ${bad} to fix` : ''}`
  return { n, bad }
}

/* ---------- Orders ---------- */
let orderSort: { destroy(): void } | undefined
let orderBy: [number, 'ascending' | 'descending'] = [2, 'descending']
export function drawOrders() {
  const os = book.orders
  const t = os.map((o) => ({ o, t: totals(o.lines, o.discount) }))
  const old = document.querySelector('#orders-table thead')
  if (old) { const i = [...old.querySelectorAll('th')].findIndex((h) => h.hasAttribute('aria-sort')); if (i >= 0) orderBy = [i, old.querySelectorAll('th')[i].getAttribute('aria-sort') as 'ascending'] }
  orderSort?.destroy()
  paint($('#view-orders'), `${heading('Orders', `<a class="pr-button" href="#build">${book.draft.wheels.length ? `Finish draft (${book.draft.wheels.length})` : 'New order'}</a>`)}
    ${os.length ? `<div class="pr-data-scroll bg-pr-surface border-2 border-pr-navy" tabindex="0" role="region" aria-label="Orders"><table class="pr-data ledger" id="orders-table">
      <thead><tr><th scope="col" data-sort="number">Order</th><th scope="col" data-sort>Shop</th><th scope="col" data-sort>Leaves</th><th scope="col" data-sort>Status</th><th scope="col" data-sort="number" class="num">Wheels</th><th scope="col" data-sort="number" class="num">Weight</th><th scope="col" data-sort="number" class="num">Total</th></tr></thead>
      <tbody>${t.map(({ o, t }) => `<tr><th scope="row" data-sort-value="${o.id}"><a class="link" href="#order/${o.id}">${o.id}</a></th><td class="whitespace-nowrap">${esc(o.shop)}</td><td class="whitespace-nowrap" data-sort-value="${o.date}">${day(o.date)}</td><td>${status(o)}</td><td class="num">${o.lines.length}</td><td class="num whitespace-nowrap" data-sort-value="${t.kg}">${kilos(t.kg)}</td><td class="num" data-sort-value="${t.total}">${money(t.total)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><th scope="row" colspan="4">${plural(os.length, 'order')}</th><td class="num">${os.reduce((n, o) => n + o.lines.length, 0)}</td><td class="num whitespace-nowrap">${kilos(t.reduce((n, x) => n + x.t.kg, 0))}</td><td class="num">${money(t.reduce((n, x) => n + x.t.total, 0))}</td></tr></tfoot></table></div>` : '<p class="pr-notice" data-tone="hint">No orders yet. Pick ripe wheels and pack the first one.</p>'}`)
  if (os.length) { const s = sortable($<HTMLTableElement>('#orders-table')); s.sort(...orderBy); orderSort = s }
}

const totalRows = (t: ReturnType<typeof totals>, discount: number, before: number, after: number) => {
  const r = (label: string, v: string, strong = false) => `<tr class="${strong ? 'text-lg' : ''}"><th scope="row" colspan="${before}">${label}</th><td class="num whitespace-nowrap">${v}</td>${after ? `<td colspan="${after}"></td>` : ''}</tr>`
  return r(`Cheese, ${kilos(t.kg)}`, money(t.goods)) + (discount ? r(`Discount, ${discount}%`, '−' + money(t.off)) : '') + r(`Crates, one per 20 kg`, money(t.crates)) + r('Total', money(t.total), true)
}
export const priceOf = (id: string) => book.draft.prices[id] ?? cheeseOf(wheel(id)!.cheese).price.toFixed(2)
export const draftTotals = () => totals(book.draft.wheels.map((id) => ({ kg: weight(wheel(id)!), price: num(priceOf(id)) || 0 })), num(book.draft.discount) || 0)
export function drawBuildTotals() {
  const foot = document.querySelector('#order-lines tfoot')
  if (!foot) return
  foot.innerHTML = totalRows(draftTotals(), num(book.draft.discount) || 0, 2, 0)
  for (const id of book.draft.wheels) { const out = document.getElementById('line-' + id); if (out) out.textContent = money(round2(weight(wheel(id)!) * (num(priceOf(id)) || 0))) }
}
export function drawBuild() {
  const d = book.draft
  const form = $<HTMLFormElement>('#order-form')
  for (const f of ['shop', 'date', 'discount', 'note'] as const) {
    const input = form.elements.namedItem(f) as HTMLInputElement
    if (input !== document.activeElement) input.value = d[f]
  }
  ;(form.elements.namedItem('date') as HTMLInputElement).min = today()
  paint($('#order-lines'), d.wheels.length ? `<div class="pr-data-scroll bg-pr-surface border-2 border-pr-navy" tabindex="0" role="region" aria-label="Wheels in this order"><table class="pr-data ledger">
    <thead><tr><th scope="col">Wheel</th><th scope="col">Price, £/kg</th><th scope="col" class="num">Line</th></tr></thead>
    <tbody>${d.wheels.map((id) => { const w = wheel(id)!; return `<tr><th scope="row"><span class="flex items-center gap-2 text-start">${art(w.cheese, 'size-7 shrink-0')}<span class="font-normal">${cheeseOf(w.cheese).name}<br><span class="whitespace-nowrap">${wheelLink(id)}, ${kilos(weight(w))}</span><br><button type="button" class="link py-2 cursor-pointer" data-act="to-order" data-id="${id}" aria-label="Remove ${id}">Remove</button></span></span></th>
      <td><input class="pr-input w-20 text-end" inputmode="decimal" autocomplete="off" id="order-price-${id}" data-price="${id}" value="${esc(priceOf(id))}" aria-label="Price per kilogram for ${id}" aria-describedby="order-price-${id}-error"><small class="pr-error block" id="order-price-${id}-error"></small></td>
      <td class="num" id="line-${id}"></td></tr>` }).join('')}</tbody><tfoot></tfoot></table></div>`
    : '<p id="order-wheels" tabindex="-1" class="pr-notice" data-tone="hint">No wheels in this order yet. Choose from the ripe ones listed here.</p>')
  const ready = book.wheels.filter((w) => canSell(w) && !d.wheels.includes(w.id)).sort((a, b) => a.cheese.localeCompare(b.cheese) || age(b) - age(a))
  paint($('#order-ready'), ready.length ? ready.map((w) => `<button type="button" class="pr-list-item flex-nowrap!" data-act="to-order" data-id="${w.id}" data-key="add-${w.id}">${art(w.cheese)}<span class="grow">${cheeseOf(w.cheese).name} ${w.id}<br><span class="font-normal text-pr-text-muted">${age(w)} days, ${kilos(weight(w))}</span></span><span>Add</span></button>`).join('') : '<p class="p-4">Every ripe wheel is already spoken for.</p>')
  drawBuildTotals()
}
export function drawOrder(id: string) {
  const root = $('#view-order')
  const o = book.orders.find((x) => String(x.id) === id)
  if (!o) { paint(root, `${heading('No such order')}<p class="mb-4">Order ${esc(id)} isn’t in the book. It may have been cancelled.</p><a class="pr-button" href="#orders">See all orders</a>`); return }
  paint(root, `<nav class="pr-crumbs mb-3 no-print" aria-label="Breadcrumb"><a href="#orders">Orders</a><span aria-current="page">${o.id}</span></nav>
    <div class="flex flex-wrap items-center gap-3 mb-2"><h1 class="pr-heading">Order ${o.id}</h1>${status(o)}</div>
    <p class="text-lg mb-5"><strong>${esc(o.shop)}</strong>, ${o.status === 'sent' ? 'left' : 'leaves'} ${longDay(o.date)}</p>
    <div class="pr-data-scroll bg-pr-surface border-2 border-pr-navy" tabindex="0" role="region" aria-label="Wheels in order ${o.id}"><table class="pr-data ledger">
      <thead><tr><th scope="col">Wheel</th><th scope="col" class="num">Weight</th><th scope="col" class="num">Per kg</th><th scope="col" class="num">Line</th></tr></thead>
      <tbody>${o.lines.map((l) => { const w = wheel(l.wheel); return `<tr><th scope="row"><span class="flex items-center gap-2 text-start">${w ? art(w.cheese, 'size-7 shrink-0') : ''}<span class="font-normal">${w ? cheeseOf(w.cheese).name + '<br>' : ''}${wheelLink(l.wheel)}</span></span></th><td class="num whitespace-nowrap">${kilos(l.kg)}</td><td class="num">${money(l.price)}</td><td class="num">${money(round2(l.kg * l.price))}</td></tr>` }).join('')}</tbody>
      <tfoot>${totalRows(totals(o.lines, o.discount), o.discount, 3, 0)}</tfoot></table></div>
    ${o.note ? `<p class="mt-4"><strong>Driver:</strong> ${esc(o.note)}</p>` : ''}
    <div class="pr-cluster mt-6 no-print">${o.status === 'packed' ? `<button type="button" class="pr-button" data-act="send" data-id="${o.id}">Mark as sent</button>` : ''}
      <button type="button" class="pr-button" data-tone="paper" data-act="print" data-key="print">Print dispatch note</button>
      ${o.status === 'packed' ? `<button type="button" class="pr-button" data-tone="danger" data-act="cancel-order" data-id="${o.id}">Cancel order</button>` : ''}</div>`)
}

/* ---------- Yield ---------- */
export let page = 1
export let kind = ''
export const setJournal = (p: number, k = kind) => { page = p; kind = k }
const PER = 10
export function drawYield() {
  const here = inCave()
  const start = here.reduce((n, w) => n + w.weights[0].kg, 0), kg = sumKg(here)
  const sent = book.orders.filter((o) => o.status === 'sent').reduce((n, o) => n + totals(o.lines, o.discount).total, 0)
  const stats: [string, string][] = [['In the caves', kilos(kg)], ['Lost to the air', kilos(round2(start - kg))], ['Worth today', money(here.reduce((n, w) => n + value(w), 0))], ['Sent so far', money(sent)]]
  $('#yield-stats').innerHTML = stats.map(([k, v], i) => `<div class="p-4 border-pr-border ${i % 2 ? 'border-s' : ''} ${i > 1 ? 'max-lg:border-t' : ''} ${i ? 'lg:border-s' : ''}"><dt class="text-pr-text-muted">${k}</dt><dd class="font-pr-display text-xl sm:text-3xl text-pr-navy">${v}</dd></div>`).join('')
  const lost = cheeses.map((c) => {
    const ws = here.filter((w) => w.cheese === c.id)
    const s = ws.reduce((n, w) => n + w.weights[0].kg, 0), now = sumKg(ws)
    const plan = ws.reduce((n, w) => n + expected(c, w.weights[0].kg, between(w.made, w.weights[w.weights.length - 1].d)), 0)
    return { c, ws, s, now, real: s ? 1 - now / s : 0, plan: s ? 1 - plan / s : 0, worth: ws.reduce((n, w) => n + value(w), 0) }
  })
  const top = Math.max(0.01, ...lost.flatMap((l) => [l.real, l.plan])) * 1.08
  paint($('#by-cheese'), `<p class="mb-3 max-w-prose">Weight lost so far, against the plan for wheels of the same age. The upright mark is the plan.</p>
    <div class="pr-data-scroll bg-pr-surface border-2 border-pr-navy" tabindex="0" role="region" aria-label="Yield by cheese"><table class="pr-data ledger">
    <thead><tr><th scope="col">Cheese</th><th scope="col">Lost</th><th scope="col" class="num">Against plan</th><th scope="col" class="num">Wheels</th><th scope="col" class="num">Start</th><th scope="col" class="num">Now</th><th scope="col" class="num">Worth</th></tr></thead>
    <tbody>${lost.map((l) => { const gap = l.real - l.plan; return `<tr><th scope="row"><a class="link flex items-center gap-2 whitespace-nowrap" href="#ledger?cheese=${encodeURIComponent(l.c.name)}">${art(l.c.id, 'size-7 shrink-0')}${l.c.name}</a></th>
      <td class="min-w-60 w-full"><span class="flex items-center gap-3" title="${pct(l.real)} lost, plan ${pct(l.plan)}"><span class="relative grow h-5"><span class="absolute inset-y-0.5 start-0 rounded-e-sm bg-(--measured)" style="width:${(l.real / top) * 100}%"></span><span class="absolute -inset-y-0.5 w-0.75 bg-pr-ink outline-2 outline-pr-surface" style="left:${(l.plan / top) * 100}%"></span></span><span class="w-14 text-end whitespace-nowrap">${pct(l.real)}</span></span></td>
      <td class="num whitespace-nowrap">${l.ws.length ? (Math.abs(gap) < 0.0005 ? 'On plan' : `${(Math.abs(gap) * 100).toFixed(1)} pts ${gap > 0 ? 'over' : 'under'}`) : ''}</td><td class="num">${l.ws.length}</td><td class="num whitespace-nowrap">${kilos(l.s)}</td><td class="num whitespace-nowrap">${kilos(l.now)}</td><td class="num">${money(l.worth)}</td></tr>` }).join('')}</tbody></table></div>`)
  paint($('#by-cave'), `<div class="pr-data-scroll bg-pr-surface border-2 border-pr-navy" tabindex="0" role="region" aria-label="Yield by cave"><table class="pr-data ledger">
    <thead><tr><th scope="col">Cave</th><th scope="col">Shelves filled</th><th scope="col" class="num">Weight</th><th scope="col" class="num">Lost</th><th scope="col" class="num">Turns due</th><th scope="col" class="num">Worth</th></tr></thead><tbody>${caves.map((c) => { const ws = here.filter((w) => w.cave === c.id), s = ws.reduce((n, w) => n + w.weights[0].kg, 0), now = sumKg(ws); return `<tr><th scope="row"><a class="link whitespace-nowrap" href="#ledger?cave=${encodeURIComponent(c.name)}">${c.name}</a></th><td class="min-w-48"><progress class="pr-progress" max="${SPOTS}" value="${ws.length}" aria-label="${c.name} shelves filled"></progress><span class="text-pr-text-muted">${ws.length} of ${SPOTS}</span></td><td class="num whitespace-nowrap">${kilos(now)}</td><td class="num">${pct(s ? 1 - now / s : 0)}</td><td class="num">${ws.filter(isDue).length}</td><td class="num">${money(ws.reduce((n, w) => n + value(w), 0))}</td></tr>` }).join('')}</tbody></table></div>`)
  const rows = book.log.filter((e) => !kind || e.kind === kind)
  const pages = Math.max(1, Math.ceil(rows.length / PER))
  page = Math.min(Math.max(1, page), pages)
  const kinds = ['Turned', 'Weighed', 'Made', 'Order', 'Edited', 'Tasted', 'Removed']
  paint($('#journal'), `<label class="pr-field max-w-60 mb-4">Show <select class="pr-input" id="journal-kind"><option value="">Everything</option>${kinds.map((k) => `<option ${k === kind ? 'selected' : ''}>${k}</option>`).join('')}</select></label>
    ${rows.length ? `<table class="pr-data bg-pr-surface border-2 border-pr-navy"><thead><tr><th scope="col">Day</th><th scope="col">Job</th><th scope="col">What happened</th></tr></thead><tbody>${rows.slice((page - 1) * PER, page * PER).map((e) => `<tr><td class="whitespace-nowrap">${e.d === today() ? 'Today' : day(e.d)}</td><td>${e.kind}</td><td>${esc(e.text)}</td></tr>`).join('')}</tbody></table>
    <nav class="pr-pagination mt-4" aria-label="Journal pages"><button type="button" data-act="page" data-to="${page - 1}" data-key="prev" ${page === 1 ? 'disabled' : ''}>Newer</button>${[...Array(pages).keys()].map((i) => `<button type="button" data-act="page" data-to="${i + 1}" data-key="p${i + 1}" ${i + 1 === page ? 'aria-current="page"' : ''} aria-label="Page ${i + 1}">${i + 1}</button>`).join('')}<button type="button" data-act="page" data-to="${page + 1}" data-key="next" ${page === pages ? 'disabled' : ''}>Older</button></nav>` : '<p class="pr-notice" data-tone="hint">Nothing of that kind has been written down yet.</p>'}`)
}
