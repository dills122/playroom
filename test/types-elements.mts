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
