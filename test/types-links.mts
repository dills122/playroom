import { linkControls } from 'playroom-theme/links'
import 'playroom-theme/links.js'

const picker = document.createElement('pr-picker')
const tabs = document.createElement('pr-tabs')
tabs.controller?.select(0, { silent: true })
document.createElement('pr-connected').addEventListener('pr-activate', event => {
  const name: string = event.detail.layer.key
  console.log(event.detail.key, name)
})
const group = linkControls({ station: [picker, tabs], time: document.createElement('select') }, {
  initial: { station: 'pond' },
  onChange({ station }, { previous, changed, source, signal }) {
    if (changed.includes('station')) source.title = previous.station + station
    signal.throwIfAborted()
    // @ts-expect-error Only declared group names are valid.
    changed.includes('room')
  },
  render({ station, time }, source) {
    if (source) source.title = station + time
  },
})
group.restore({ time: 'day' })
// @ts-expect-error A new group cannot be introduced by restoring a choice.
group.restore({ missing: 'night' })
group.destroy()
Playroom.linkControls({ choice: picker }).destroy()
