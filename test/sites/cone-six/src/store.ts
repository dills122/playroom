import { useSyncExternalStore } from 'react'
import { saveSlot } from 'playroom-theme/progress'
import {
  addDays, firing, iso, KINDS, lastBisque, neighbours, pack, spaces, today, unloaded, upcoming,
  type Booking, type Firing, type Pot,
} from './data'

export interface Data {
  member: string
  pots: Pot[]
  bookings: Booking[]
  /** Saved glaze IDs. */
  shelf: string[]
  view: number
}

const KEY = 'cone-six-club'
const ago = (n: number) => iso(addDays(new Date(), -n))

function samples(): Data {
  const pot = (id: string, name: string, form: Pot['form'], clay: Pot['clay'], width: number, height: number, stage: number, glaze: string | null, made: number, note: string): Pot =>
    ({ id, name, form, clay, width, height, stage, glaze, made: ago(made), note })
  const pots = [
    pot('s1', 'Porridge bowl', 'Bowl', 'speckled', 16, 8, 1, null, 12, 'Third attempt. The walls are finally even.'),
    pot('s2', 'Tall reed vase', 'Vase', 'white', 11, 27, 3, 'harbour', 30, 'Two coats, waxed foot. The neck leans slightly and I have decided to like it.'),
    pot('s3', 'Morning mug', 'Mug', 'iron', 9, 10, 3, 'eggshell', 26, 'Handle pulled, not cut. Glazed inside and out.'),
    pot('s4', 'Fern planter', 'Planter', 'iron', 21, 18, 2, null, 24, 'Has a drainage hole. Needs a saucer.'),
    pot('s5', 'Sunday teapot', 'Teapot', 'speckled', 22, 15, 0, null, 3, 'Lid drying upside down on the pot so they shrink together.'),
    pot('s6', 'Supper plate', 'Plate', 'white', 26, 3, 4, 'sage', 55, 'First of a planned set of four.'),
  ]
  const old = lastBisque()
  const bookings: Booking[] = [
    { id: 'C6-1041', firing: old, pots: ['s1'], units: 2, fee: 2 * KINDS.bisque.rate, name: 'You', collected: false },
  ]
  // The vase and the mug already have a place in the first cone 6 firing with room.
  const pair = pots.filter((p) => p.id === 's2' || p.id === 's3')
  const next = upcoming().find((f) => f.kind === 'cone6' && !pack(neighbours(f.id).used, pair.map((p) => ({ item: p, units: spaces(p.width) }))).left.length)
  if (next) {
    const units = pair.reduce((n, p) => n + spaces(p.width), 0)
    bookings.push({ id: 'C6-1058', firing: next.id, pots: ['s2', 's3'], units, fee: units * KINDS.cone6.rate, name: 'You', collected: false })
  }
  return { member: '', pots, bookings, shelf: ['harbour', 'oatmeal', 'treacle'], view: 0 }
}

function valid({ pots, bookings }: Data) {
  return pots.every((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.stage >= 0 && p.stage <= 4) &&
    bookings.every((b) => b && typeof b.id === 'string' && !!firing(b.firing) && Array.isArray(b.pots))
}

const listeners = new Set<() => void>()
const slot = saveSlot<Data>(KEY, samples(), {
  sets: ['shelf'],
  latest: ['view'],
  validate: valid,
  onStatus: () => queueMicrotask(emit),
})
let snap = { ...structuredClone(slot.data), status: slot.status }

function emit() {
  snap = { ...structuredClone(slot.data), status: slot.status }
  for (const fn of listeners) fn()
}
// Fix the sample dates on the first visit so they do not drift from day to day.
if (slot.status === 'empty') slot.save()

addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return
  // Never overwrite a draft that is waiting for a decision.
  if (!['saved', 'empty'].includes(slot.status)) return
  slot.refresh()
  emit()
})

/** Saves are synchronous, so none can be in flight when another tab's change arrives. */
function commit(edit: (data: Data) => void) {
  edit(slot.data)
  const saved = slot.save()
  emit()
  return saved
}

export const useStore = () => useSyncExternalStore((fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}, () => snap)

export const inShelf = { has: (id: string | number) => snap.shelf.includes(String(id)) }

export const bookingFor = (data: Pick<Data, 'bookings'>, potId: string) =>
  data.bookings.find((b) => !b.collected && b.pots.includes(potId))

export const ready = (data: Pick<Data, 'bookings'>) =>
  data.bookings.filter((b) => !b.collected && unloaded(firing(b.firing)!))

/** Every pot of mine with a place in this firing, in booking order. */
export function mine(data: Pick<Data, 'bookings' | 'pots'>, f: Firing) {
  const ids = data.bookings.filter((b) => b.firing === f.id).flatMap((b) => b.pots)
  return ids.flatMap((id) => data.pots.find((p) => p.id === id) ?? [])
}

export function plan(data: Pick<Data, 'bookings' | 'pots'>, f: Firing, extra: Pot[] = []) {
  const others = neighbours(f.id)
  const pots = [...mine(data, f), ...extra]
  const own = pack(others.used, pots.map((p) => ({ item: p, units: spaces(p.width) })))
  const free = own.used.reduce((n, u) => n + 8 - u, 0)
  return { others: others.placed, own: own.placed, left: own.left, free }
}

let count = 0
const uid = () => Date.now().toString(36) + (count++).toString(36) + Math.random().toString(36).slice(2, 5)

export const actions = {
  toggleShelf(id: string, on: boolean) {
    commit((d) => {
      const at = d.shelf.indexOf(id)
      if (on && at < 0) d.shelf.push(id)
      if (!on && at >= 0) d.shelf.splice(at, 1)
    })
  },
  addPot(pot: Omit<Pot, 'id' | 'stage' | 'glaze'>) {
    const id = uid()
    commit((d) => { d.pots.unshift({ ...pot, id, stage: 0, glaze: null }) })
    return id
  },
  editPot(id: string, change: Partial<Pot>) {
    commit((d) => {
      const pot = d.pots.find((p) => p.id === id)
      if (pot) Object.assign(pot, change)
    })
  },
  /** Removing a pot gives up its shelf space. Returns the undo. */
  removePot(id: string) {
    const at = slot.data.pots.findIndex((p) => p.id === id)
    if (at < 0) return () => {}
    const pot = structuredClone(slot.data.pots[at]!)
    const booking = structuredClone(bookingFor(slot.data, id))
    commit((d) => {
      d.pots.splice(at, 1)
      if (booking) dropFrom(d, booking.id, id)
    })
    return () => commit((d) => {
      d.pots.splice(Math.min(at, d.pots.length), 0, pot)
      if (!booking) return
      const i = d.bookings.findIndex((b) => b.id === booking.id)
      if (i < 0) d.bookings.push(booking)
      else d.bookings[i] = booking
    })
  },
  book(f: Firing, ids: string[], name: string) {
    const pots = ids.flatMap((id) => slot.data.pots.find((p) => p.id === id) ?? [])
    if (!pots.length || plan(slot.data, f, pots).left.length || f.date <= today()) return
    const units = pots.reduce((n, p) => n + spaces(p.width), 0)
    const highest = Math.max(1058, ...slot.data.bookings.map((b) => Number(b.id.slice(3)) || 0))
    const booking: Booking = { id: `C6-${highest + 1}`, firing: f.id, pots: ids, units, fee: units * KINDS[f.kind].rate, name, collected: false }
    commit((d) => {
      d.bookings.push(booking)
      d.member = name
    })
    return booking
  },
  cancel(id: string) {
    const booking = structuredClone(slot.data.bookings.find((b) => b.id === id))
    commit((d) => {
      const at = d.bookings.findIndex((b) => b.id === id)
      if (at >= 0) d.bookings.splice(at, 1)
    })
    return () => { if (booking) commit((d) => { d.bookings.push(booking) }) }
  },
  collect(id: string) {
    commit((d) => {
      const b = d.bookings.find((x) => x.id === id)
      const f = b && firing(b.firing)
      if (!b || !f || !unloaded(f)) return
      b.collected = true
      for (const pot of d.pots) if (b.pots.includes(pot.id)) pot.stage = f.kind === 'bisque' ? 2 : 4
    })
  },
  setView(view: number) { if (view !== slot.data.view) commit((d) => { d.view = view }) },
  setMember(name: string) { commit((d) => { d.member = name }) },
  empty() { commit((d) => Object.assign(d, { pots: [], bookings: [], shelf: [] })) },
  samples() { commit((d) => Object.assign(d, samples())) },
  keepMine() {
    for (const field of Object.keys(slot.conflicts) as (keyof Data)[]) slot.keep(field)
    slot.save()
    emit()
  },
  takeTheirs() { slot.refresh(); emit() },
}

function dropFrom(d: Data, bookingId: string, potId: string) {
  const at = d.bookings.findIndex((b) => b.id === bookingId)
  const b = d.bookings[at]
  if (!b) return
  b.pots = b.pots.filter((x) => x !== potId)
  if (!b.pots.length) return void d.bookings.splice(at, 1)
  const f = firing(b.firing)!
  b.units = b.pots.reduce((n, x) => n + spaces(d.pots.find((p) => p.id === x)?.width ?? 0), 0)
  b.fee = b.units * KINDS[f.kind].rate
}
