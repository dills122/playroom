import { computed, reactive, ref } from 'vue'
import { DESK_SEED, HOURS, REQUEST_SEED, showById } from './data.js'
import { useSlot } from './slot.js'

const isItem = (x) => x && typeof x.id === 'string' && typeof x.title === 'string' && x.secs > 0
export const desk = useSlot('gasworks-desk', DESK_SEED, {
  sets: ['played'],
  latest: ['live', 'last'],
  validate: (d) => HOURS.every((h) => d[h.key].every(isItem)),
})
export const pile = useSlot('gasworks-requests', REQUEST_SEED, {
  sets: ['declined'],
  validate: (d) => d.requests.every((r) => r && r.id && r.song && r.name),
})
export const me = useSlot('gasworks-listener', { name: '', saved: [], mine: [], pane: 64 }, {
  sets: ['saved', 'mine'], latest: ['name', 'pane'],
})

export const newId = (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
export const clock = (secs) => Math.floor(secs / 60) + ':' + String(Math.round(secs) % 60).padStart(2, '0')
export const total = (items) => items.reduce((sum, x) => sum + x.secs, 0)
const wall = (hour, secs) => {
  const at = hour * 60 + Math.floor(secs / 60)
  return (Math.floor(at / 60) % 12 || 12) + ':' + String(at % 60).padStart(2, '0')
}

// The evening as one flat list with planned times, shared by every page.
export const evening = computed(() =>
  HOURS.map((h) => {
    let at = 0
    const items = desk.view.value[h.key].map((x) => {
      const row = { ...x, hour: h.key, at: wall(h.start, at), minute: h.start * 3600 + at, played: desk.view.value.played.includes(x.id) }
      at += x.secs
      return row
    })
    return { ...h, items, secs: at, showInfo: showById(h.show) }
  })
)
export const allItems = computed(() => evening.value.flatMap((h) => h.items))
export const current = computed(() => (desk.view.value.live ? allItems.value.find((x) => !x.played) : undefined))
export const upNext = computed(() => {
  const waiting = allItems.value.filter((x) => !x.played)
  return waiting[desk.view.value.live ? 1 : 0]
})

// A request's status is worked out from the running order, so the two can never disagree.
export function requestState(request) {
  const item = allItems.value.find((x) => x.requestId === request.id)
  if (item?.played) return { key: 'played', text: 'Played', tone: 'success', item }
  if (item) return { key: 'listed', text: 'On the list, ' + HOURS.find((h) => h.key === item.hour).label, tone: 'mint', item }
  if (pile.view.value.declined.includes(request.id)) return { key: 'declined', text: 'Not tonight', tone: 'danger' }
  return { key: 'waiting', text: 'Waiting', tone: 'sky' }
}

// Which desk this tab is sitting at, and whether it is holding its changes. Per tab, not shared.
const session = (key, value) => {
  try {
    if (value === undefined) return sessionStorage.getItem(key)
    sessionStorage.setItem(key, value)
  } catch { /* private mode: keep it in memory */ }
}
export const seat = reactive({ role: session('gasworks-seat') || 'Presenter', hold: false })
export function sit(role) {
  seat.role = role
  session('gasworks-seat', role)
}
export async function deskEdit(what, change) {
  const run = (data) => {
    change(data)
    data.last = { who: seat.role, what }
  }
  if (seat.hold) {
    desk.draft(run)
    return true
  }
  return desk.edit(run)
}

export const toast = ref(null)
// Playroom queues toasts, and one with an action waits until it is dismissed, so a forgotten
// Undo would hold back everything after it. Show the newest message instead.
export function say(text, options) {
  const queue = toast.value?.controller
  queue?.dismiss()
  queue?.push(text, options)
}
addEventListener('beforeunload', (event) => {
  if (desk.dirty.value) event.preventDefault()
})
