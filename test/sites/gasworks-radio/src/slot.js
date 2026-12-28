import { ref, shallowRef } from 'vue'
import { saveSlot } from 'playroom-theme/progress'

const clone = (value) => JSON.parse(JSON.stringify(value))
const settled = ['saved', 'empty']

// Playroom's slot.data is a plain object that the helper edits in place, so Vue cannot see
// changes to it. Components read `view`, a fresh snapshot, and write through `edit`.
export function useSlot(key, seed, options = {}) {
  const status = ref('empty')
  const slot = saveSlot(key, seed, { ...options, onStatus: (s) => { status.value = s } })
  const view = shallowRef(clone(slot.data))
  const conflicts = shallowRef({})
  const dirty = ref(0) // edits not yet written
  const behind = ref(false) // another tab wrote while we were holding edits
  let saving = 0
  let waiting = 0
  let last = Promise.resolve()

  function paint() {
    view.value = clone(slot.data)
    conflicts.value = slot.conflicts
  }
  function draft(change) {
    change(slot.data)
    dirty.value++
    paint()
  }
  async function share() {
    let count = 0
    saving++
    waiting++
    let ok = false
    try {
      // One save at a time. Playroom 0.16.3 can take a full second when a save starts just
      // as this tab's previous one is finishing.
      const turn = last.then(() => {
        waiting--
        count = dirty.value
        return slot.saveAsync()
      })
      last = turn.catch(() => {})
      ok = await turn
    } finally {
      saving--
    }
    if (ok || status.value === 'partial') dirty.value = Math.max(0, dirty.value - count)
    paint()
    if (ok) {
      const missed = behind.value
      behind.value = false
      if (missed) follow()
    }
    return ok
  }
  function edit(change) {
    draft(change)
    return share()
  }
  function follow() {
    if (saving || dirty.value || !settled.includes(status.value)) {
      behind.value = true
      return
    }
    behind.value = false
    slot.refresh()
    paint()
  }
  addEventListener('storage', (event) => {
    if (event.key === key || event.key === null) follow()
  })
  // A save still waiting its turn would be lost if the tab closed now.
  addEventListener('pagehide', () => { if (waiting) slot.save() })
  // Change one ordered list that other tabs also append to: replay the edit on their copy.
  async function append(field, change) {
    let ok = await edit((data) => change(data[field]))
    for (let i = 0; i < 3 && !ok && field in slot.conflicts; i++) {
      slot.data[field] = slot.conflicts[field]
      change(slot.data[field])
      slot.keep(field)
      ok = await share()
    }
    return ok
  }
  return {
    view, status, conflicts, dirty, behind, draft, edit, share, append,
    async resolve(field, choice, tidy) {
      if (choice === 'mine') slot.keep(field)
      else slot.data[field] = slot.conflicts[field]
      tidy?.(slot.data)
      return share()
    },
    // Drop everything unshared and load what is saved.
    discard() {
      slot.refresh()
      dirty.value = 0
      behind.value = false
      paint()
    },
    async reset() {
      const ok = await slot.resetAsync()
      if (ok) { dirty.value = 0; behind.value = false }
      paint()
      return ok
    },
  }
}
