// Compile only. Check both module exports and inferred Web Component controllers.
import { picker, buttons } from 'playroom-theme/playroom.js'
import { picker as modulePicker } from 'playroom-theme/playroom'
import { sequence } from 'playroom-theme/sequence'
import { whenReady } from 'playroom-theme/elements'
import type { ConnectedProject } from 'playroom-theme/connected'

const root = document.createElement('div')
const choice = picker(root, 0, (index, button, event) => {
  const native: MouseEvent = event
  button.textContent = String(index + native.detail)
})
choice(1)
choice.select(-1)
const selected: boolean = choice.selectKey('pond')
const index: number = choice.index
modulePicker(root, index, (i, button) => button.focus()).select(0)
buttons(root, ['Pond'], (i, button) => button.focus())
// @ts-expect-error The standalone buttons callback still takes just two arguments.
buttons(root, ['Pond'], (i: number, button: HTMLButtonElement, event: MouseEvent) => {})

const reel = sequence({ items: ['First', 'Second'], initial: false })
reel.select(1, { silent: true })
reel.select()
// @ts-expect-error A string is not a silent flag.
reel.select(1, { silent: 'yes' })

const host = document.createElement('pr-picker')
host.options = { change: (i, button, event) => event.detail.toFixed() }
host.controller?.selectKey('pond')
document.createElement('pr-sequence').controller?.select(0, { silent: true })

declare const project: ConnectedProject
const picture = document.createElement('pr-connected')
const menu = document.createElement('nav')
picture.options = {
  project,
  directory: { root: menu, mode: 'commands' },
  hints: document.createElement('div'),
  attachments: [{ element: document.createElement('a'), offsetY: 0.3 }],
}
const cancel: () => void = whenReady([picture, host], () => picture.controller?.select('loft'), {
  signal: new AbortController().signal,
})
cancel()
