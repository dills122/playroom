import { saveSlot } from 'playroom-theme/progress'
import { emptyDraft, seed, today, type Draft, type Entry, type Order, type Wheel } from './domain'

export interface Book {
  wheels: Wheel[]; orders: Order[]; log: Entry[]; draft: Draft; weighing: Record<string, string>; theme: 'day' | 'cave'
}
const status = document.querySelector<HTMLElement>('#save-status')!
const choices = document.querySelector<HTMLElement>('#save-choices')!
let repaint = () => {}
export const onChange = (fn: () => void) => { repaint = fn }

export const slot = saveSlot<Book>('rindbook-v1', { ...seed(), draft: emptyDraft(), weighing: {}, theme: 'day' }, {
  notice: status,
  latest: ['theme', 'weighing'],
  validate: (b) => b.wheels.every((w) => w.id && w.weights?.length > 0) && b.orders.every((o) => Array.isArray(o.lines)),
  onStatus: (s) => { choices.hidden = !['conflict', 'partial', 'invalid'].includes(s) },
})
export const book = slot.data

let saving = 0
let behind = false
/** Save what is in the book now. Every edit calls this straight away. */
export async function commit(paint = true) {
  if (paint) repaint()
  saving++
  try { return await slot.saveAsync() } finally {
    saving--
    if (behind) follow()
  }
}
function follow() {
  behind = saving > 0
  if (behind || !['saved', 'empty'].includes(slot.status)) return
  slot.refresh()
  repaint()
}
addEventListener('storage', (e) => { if (e.key === 'rindbook-v1') follow() })
document.querySelector('#keep-mine')!.addEventListener('click', () => {
  for (const f of Object.keys(slot.conflicts) as (keyof Book)[]) slot.keep(f)
  void commit()
})
document.querySelector('#take-theirs')!.addEventListener('click', () => { slot.refresh(); repaint() })

export const wheel = (id: string) => book.wheels.find((w) => w.id === id)
export const inCave = () => book.wheels.filter((w) => !w.sent)
export const note = (kind: Entry['kind'], text: string) => { book.log.unshift({ d: today(), kind, text }) }
export async function startAgain() {
  const { theme } = book
  if (!(await slot.resetAsync())) return false
  book.theme = theme
  return commit()
}
if (slot.status === 'empty') void slot.saveAsync()
