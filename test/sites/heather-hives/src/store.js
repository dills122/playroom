import { saveSlot } from 'playroom-theme/progress'
import { seed, HIVES } from './data.js'

const KEY = 'heather-hives.club'
const LISTS = ['inspections', 'jobs', 'harvests', 'bookings', 'pins']
export const slot = saveSlot(KEY, seed(), {
  sets: ['pins'],
  latest: ['label', 'me'],
  validate: (d) => LISTS.every((k) => Array.isArray(d[k])) && !!d.label && typeof d.me === 'string',
  onStatus: () => queueMicrotask(warn),
})
export const db = slot.data
const watchers = new Set()
export const watch = (fn) => { watchers.add(fn); fn(); return () => watchers.delete(fn) }
const paint = () => watchers.forEach((fn) => fn())
export const uid = () => crypto.randomUUID?.().slice(0, 8) ?? String(Math.random()).slice(2, 10)

let saving = 0, behind = false
const settled = () => ['saved', 'empty'].includes(slot.status)

/** Read the newest copy, make one change, draw it, save it. Resolves to false if it did not stick. */
export async function commit(change) {
  if (!saving && settled()) slot.refresh()
  change(db)
  paint()
  saving++
  let ok = false
  try { ok = await slot.saveAsync() } finally { saving-- }
  if (behind) follow()
  return ok
}
function follow() {
  behind = saving > 0
  if (behind || !settled()) return
  slot.refresh()
  paint()
}
addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) follow() })
export async function startOver() {
  const ok = await slot.resetAsync()
  for (const h of HIVES) try { localStorage.removeItem('heather-hives.draft.' + h.id) } catch { /* memory only */ }
  paint()
  return ok
}

function warn() {
  const box = document.querySelector('#save-warning')
  if (!box) return
  const s = slot.status
  box.hidden = settled()
  if (box.hidden) return
  const clash = s === 'conflict' || s === 'partial'
  box.replaceChildren(Object.assign(document.createElement('p'), {
    textContent: clash ? 'Another tab changed the same list. Yours is still on screen but is not saved.'
      : s === 'invalid' ? 'The saved club records could not be read, so this is the starter set. Saving replaces the damaged copy.'
      : 'This browser will not save right now. Keep this tab open, or your changes will be lost.',
  }))
  const row = document.createElement('div')
  row.className = 'pr-cluster'
  const add = (text, run, tone) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pr-button'; if (tone) b.dataset.tone = tone; b.textContent = text; b.onclick = run; row.append(b) }
  add(clash ? 'Save my version' : 'Try saving again', async () => { for (const k of Object.keys(slot.conflicts)) slot.keep(k); await slot.saveAsync(); warn() })
  if (clash) add('Load the other version', () => { slot.refresh(); paint(); warn() }, 'paper')
  box.append(row)
}

export const openJobs = (hive) => db.jobs.filter((j) => !j.done && (!hive || j.hive === hive)).sort((a, b) => a.due.localeCompare(b.due))
export const records = (hive) => db.inspections.filter((r) => r.hive === hive).sort((a, b) => b.date.localeCompare(a.date))
export function mood(hive) {
  const jobs = openJobs(hive)
  const today = new Date().toLocaleDateString('sv')
  const hot = jobs.filter((j) => ['foulbrood', 'cups', 'varroa'].includes(j.sign) || j.due <= today)
  return hot.length ? { key: 'act', text: 'Needs you' } : jobs.length ? { key: 'watch', text: 'Keep an eye' } : { key: 'well', text: 'All well' }
}
