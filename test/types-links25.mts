import { autoLinks, type ReadyLinkGroup } from 'playroom-theme/auto-links'
import { linkControls, type SelectionControl } from 'playroom-theme/links'

const picker = document.createElement('pr-picker')
const menu = document.createElement('select')
const toast = document.createElement('pr-toast')
const panel = document.createElement('pr-panel')
const untyped: HTMLElement = document.getElementById('selector')!
const supported: SelectionControl[] = [
  picker, menu, document.createElement('pr-select'), document.createElement('pr-connected'),
  document.createElement('pr-tabs'), document.createElement('pr-sequence'), untyped,
]
linkControls({ station: supported }).destroy()
// @ts-expect-error Notifications cannot share a station.
linkControls({ station: [toast, menu] })
// @ts-expect-error A panel displays state but cannot select it.
linkControls({ station: panel })

const links = autoLinks(document)
const episodes = links.refresh('episode', panel)
if (episodes.status === 'ready') {
  const ready: ReadyLinkGroup = episodes
  ready.value.toUpperCase()
} else {
  episodes.message.toLowerCase()
  // @ts-expect-error A blocked group has no selected key.
  episodes.value.toUpperCase()
}
const cancel = links.whenReady('station', ({ value }) => value.toUpperCase(), panel)
cancel()
// @ts-expect-error A scope is a DOM node.
links.refresh('station', '#panel')
