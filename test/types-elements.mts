import { defineTabs, definePlayroom } from 'playroom-theme/elements'
import { saveSlot } from 'playroom-theme/progress'
import { grid } from 'playroom-theme/playroom'
import { catalog } from 'playroom-theme/collection'
import type { Tone, Palette, PlayroomStyle } from 'playroom-theme/types'
defineTabs()
definePlayroom('pr-toast', 'pr-button')
const toast = document.createElement('pr-toast')
toast.options = { duration: 2000 }
toast.controller?.push('Saved', { action: { label: 'Undo', run() {} } })
const tabs = document.createElement('pr-tabs')
tabs.options = {
  change(index, panel) {
    panel.dataset.order = String(index)
  },
}
tabs.controller?.select(1)
const p: Palette = 'midnight'
const tone: Tone = 'mint'
const s: PlayroomStyle = { '--pr-nav-tab': 'red', '--pr-on-bright': 'black' }
// @ts-expect-error Misspelled tone
const invalid: Tone = 'mnit'
// @ts-expect-error Unknown tags must fail
definePlayroom('pr-buton')
// @ts-expect-error Nonexistent CSS property
const bad: PlayroomStyle = { '--pr-pink-typo': 'black' }
catalog([{ name: 'one' }])
saveSlot('test', { id: 1 })
grid(document.body, 3).destroy()
grid(document.body, 3, { skipUnavailable: true }).destroy()

const list = document.createElement('pr-catalog')
list.options = {
  items: [{ name: 'Moon' }],
  render: (item: { name: string }) =>
    Object.assign(document.createElement('li'), { textContent: item.name }),
}
list.options = {
  items: [{ name: 'Sun' }],
  template: document.createElement('template'),
  render(item, entry) {
    entry.textContent = item.name
  },
}
list.addEventListener('pr-change', (event) => {
  const args: unknown[] = event.detail.args
})
list.addEventListener('pr-update', (event) => {
  const args: unknown[] = event.detail.args
})
const info: Tone = 'info'
const clock = saveSlot('clock', { hour: 0, sort: 'name' }, { latest: ['sort'] })
const other: number | undefined = clock.conflicts.hour
clock.keep('hour')
// @ts-expect-error Unknown field
clock.keep('unknown')
