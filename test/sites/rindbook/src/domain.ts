// Cheeses, caves and the sums that both the ledger and the orders rely on.
export type CheeseId = 'fellstone' | 'marrow' | 'hush' | 'cinder' | 'vesper' | 'goatsgate'
export type CaveId = 'north' | 'long' | 'crypt'
export type Stage = 'Young' | 'Ripening' | 'Ready' | 'Past best' | 'On hold' | 'Reserved' | 'Sent'

export interface Cheese {
  id: CheeseId; code: string; name: string; milk: string; rind: string
  target: number; turn: number; loss: number; start: number; price: number; blurb: string
}
export interface Weighing { d: string; kg: number }
export interface Note { d: string; text: string }
export interface Wheel {
  id: string; cheese: CheeseId; cave: CaveId; spot: number; made: string; turned: string
  weights: Weighing[]; notes: Note[]; hold: boolean; order: number | null; sent: boolean
}
export interface OrderLine { wheel: string; kg: number; price: number }
export interface Order { id: number; shop: string; date: string; status: 'packed' | 'sent'; discount: number; note: string; lines: OrderLine[] }
export interface Entry { d: string; kind: 'Turned' | 'Weighed' | 'Made' | 'Order' | 'Moved' | 'Edited' | 'Removed' | 'Tasted'; text: string }
export interface Draft { shop: string; date: string; discount: string; note: string; wheels: string[]; prices: Record<string, string> }

export const SPOTS = 24
export const CRATE = 6.5

export const cheeses: Cheese[] = [
  { id: 'fellstone', code: 'F', name: 'Fellstone', milk: 'Raw cow', rind: 'Natural, brushed', target: 270, turn: 7, loss: 0.13, start: 8.4, price: 27.5, blurb: 'Hard and nutty. Brush the rind when it turns grey.' },
  { id: 'marrow', code: 'M', name: 'Marrow Red', milk: 'Cow', rind: 'Annatto wax', target: 180, turn: 14, loss: 0.03, start: 4.6, price: 21, blurb: 'Sealed in annatto wax, so it barely loses weight.' },
  { id: 'hush', code: 'H', name: 'Blue Hush', milk: 'Ewe', rind: 'Pierced, blue mould', target: 75, turn: 4, loss: 0.09, start: 3.2, price: 34, blurb: 'Creamy blue. Check the piercings are still open.' },
  { id: 'cinder', code: 'C', name: 'Cinder Tomme', milk: 'Raw goat', rind: 'Ash and grey mould', target: 110, turn: 3, loss: 0.16, start: 2.9, price: 31, blurb: 'Ash-rubbed tomme with a chalky middle.' },
  { id: 'vesper', code: 'V', name: 'Little Vesper', milk: 'Cow', rind: 'Washed in perry', target: 42, turn: 2, loss: 0.12, start: 1.35, price: 36.5, blurb: 'Sticky, loud and small. Wash as you turn.' },
  { id: 'goatsgate', code: 'G', name: 'Goatsgate', milk: 'Goat', rind: 'White bloom', target: 30, turn: 2, loss: 0.11, start: 1.1, price: 33, blurb: 'Soft and lemony under a white coat.' },
]
export const caves: { id: CaveId; name: string; short: string; climate: string }[] = [
  { id: 'north', name: 'North Vault', short: 'North', climate: '10°C, 92% humidity' },
  { id: 'long', name: 'Long Cellar', short: 'Long', climate: '12°C, 88% humidity' },
  { id: 'crypt', name: 'The Crypt', short: 'Crypt', climate: '8°C, 96% humidity' },
]
export const shops = ['Quillfeather Deli', 'The Copper Larder', 'Old Ferry Stores', 'Hob & Thistle', 'Saltway Wine Bar', 'Mossop’s Market Stall']
export const stages: Stage[] = ['Young', 'Ripening', 'Ready', 'Past best', 'On hold', 'Reserved', 'Sent']

export const cheeseOf = (id: CheeseId) => cheeses.find((c) => c.id === id)!
export const caveOf = (id: CaveId) => caves.find((c) => c.id === id)!
export const spotName = (n: number) => 'ABCD'[Math.floor(n / 6)] + ((n % 6) + 1)

/* Days are plain local dates, so a round logged at 11pm stays on that day. */
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => iso(new Date())
const serial = (d: string) => { const [y, m, day] = d.split('-').map(Number); return Date.UTC(y, m - 1, day) / 864e5 }
export const between = (a: string, b: string) => serial(b) - serial(a)
export const plusDays = (d: string, n: number) => new Date((serial(d) + n) * 864e5).toISOString().slice(0, 10)
export const day = (d: string, year = false) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(serial(d) * 864e5))
export const longDay = (d: string) =>
  new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(serial(d) * 864e5))

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100
export const money = (n: number) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }).format(n)
export const kilos = (n: number) => n.toFixed(2) + ' kg'
export const pct = (n: number) => (n * 100).toFixed(1) + '%'
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

export const weight = (w: Wheel) => w.weights[w.weights.length - 1].kg
export const age = (w: Wheel) => between(w.made, today())
export const loss = (w: Wheel) => 1 - weight(w) / w.weights[0].kg
export const expected = (c: Cheese, start: number, days: number) =>
  start * (1 - c.loss * ((1 - Math.exp((-2.2 * days) / c.target)) / (1 - Math.exp(-2.2))))
export const dueIn = (w: Wheel) => cheeseOf(w.cheese).turn - between(w.turned, today())
export const isDue = (w: Wheel) => !w.sent && dueIn(w) <= 0
export const value = (w: Wheel) => round2(weight(w) * cheeseOf(w.cheese).price)
export function stageOf(w: Wheel): Stage {
  if (w.sent) return 'Sent'
  if (w.order) return 'Reserved'
  if (w.hold) return 'On hold'
  const part = age(w) / cheeseOf(w.cheese).target
  return part < 0.35 ? 'Young' : part < 1 ? 'Ripening' : part <= 1.45 ? 'Ready' : 'Past best'
}
export const canSell = (w: Wheel) => ['Ready', 'Past best'].includes(stageOf(w))

export interface Totals { kg: number; goods: number; off: number; crates: number; total: number }
export function totals(lines: { kg: number; price: number }[], discount: number): Totals {
  const kg = round2(lines.reduce((n, l) => n + l.kg, 0))
  const goods = round2(lines.reduce((n, l) => n + round2(l.kg * l.price), 0))
  const off = round2((goods * discount) / 100)
  const crates = Math.ceil(kg / 20) * CRATE
  return { kg, goods, off, crates, total: round2(goods - off + crates) }
}

/* The same demo stock every time, dated back from the day you first open the book. */
export function seed() {
  let s = 90417
  const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  const now = today()
  const wheels: Wheel[] = []
  const free: Record<CaveId, number[]> = { north: [], long: [], crypt: [] }
  const shuffle = <T>(a: T[]) => a.map((v) => [rnd(), v] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1])
  for (const c of caves) free[c.id] = shuffle([...Array(SPOTS).keys()])
  const home: Record<CheeseId, CaveId[]> = { fellstone: ['north', 'north', 'long'], marrow: ['long', 'north'], hush: ['crypt'], cinder: ['north', 'long'], vesper: ['long', 'crypt'], goatsgate: ['crypt', 'long', 'crypt'] }
  const plan: [CheeseId, number][] = [['fellstone', 14], ['marrow', 9], ['hush', 12], ['cinder', 11], ['vesper', 9], ['goatsgate', 8]]
  const tasting = ['Clean paste, a little salt at the edge.', 'Smells of cellar and hay. Leave it another fortnight.', 'Soft spot near the hoop mark. Press lightly.', 'Best of the batch so far.', 'Rind is drying quickly. Move away from the door.']
  let no = 201
  for (const [id, count] of plan) {
    const c = cheeseOf(id)
    for (let i = 0; i < count; i++) {
      const days = Math.max(3, Math.round(c.target * (0.12 + (1.4 * (i + rnd() * 0.7)) / count)))
      const start = round2(c.start * (0.95 + rnd() * 0.1))
      const every = Math.max(6, Math.round(days / 7))
      const speed = 0.85 + rnd() * 0.4
      const weights: Weighing[] = []
      for (let t = 0; t <= days; t += every) {
        const kg = round2(Math.min(weights.at(-1)?.kg ?? 99, start - (start - expected(c, start, t)) * speed))
        weights.push({ d: plusDays(now, t - days), kg })
      }
      const caveId = home[id][i % home[id].length]
      const late = rnd() < 0.36
      wheels.push({
        id: `${c.code}-${no++}`, cheese: id, cave: caveId, spot: free[caveId].pop()!, made: plusDays(now, -days),
        turned: plusDays(now, -Math.min(days, late ? c.turn + Math.floor(rnd() * 2) : Math.floor(rnd() * c.turn))),
        weights, notes: rnd() < 0.3 ? [{ d: plusDays(now, -Math.floor(rnd() * 3) - 1), text: tasting[Math.floor(rnd() * tasting.length)] }] : [],
        hold: false, order: null, sent: false,
      })
    }
  }
  const ready = shuffle(wheels.filter(canSell))
  ready.pop()!.hold = true
  const make = (id: number, shop: string, offset: number, status: Order['status'], n: number, discount: number, note: string): Order => {
    const picked = ready.splice(0, n)
    for (const w of picked) { w.order = id; w.sent = status === 'sent' }
    return { id, shop, date: plusDays(now, offset), status, discount, note, lines: picked.map((w) => ({ wheel: w.id, kg: weight(w), price: cheeseOf(w.cheese).price })) }
  }
  const orders = [
    make(1040, 'The Copper Larder', -9, 'sent', 3, 0, ''),
    make(1041, 'Hob & Thistle', -4, 'sent', 2, 5, 'Regular order, usual five per cent.'),
    make(1042, 'Quillfeather Deli', 2, 'packed', 3, 0, 'Ring the bell at the side door.'),
  ]
  const log: Entry[] = []
  for (let d = 0; d < 9; d++) {
    const on = plusDays(now, -d - 1)
    for (const c of shuffle(caves).slice(0, 2 + (d % 2))) log.push({ d: on, kind: 'Turned', text: `${plural(4 + Math.floor(rnd() * 9), 'wheel')} in ${c.name}` })
    if (d % 3 === 1) log.push({ d: on, kind: 'Weighed', text: `${plural(6 + Math.floor(rnd() * 12), 'wheel')} in ${shuffle(caves)[0].name}` })
    if (d === 3) log.push({ d: on, kind: 'Order', text: 'Order 1041 sent to Hob & Thistle' })
    if (d === 8) log.push({ d: on, kind: 'Order', text: 'Order 1040 sent to The Copper Larder' })
  }
  return { wheels, orders, log }
}
export const emptyDraft = (): Draft => ({ shop: '', date: '', discount: '0', note: '', wheels: [], prices: {} })
