import { whenReady, onHost } from 'playroom-theme/elements'
import { catalog } from 'playroom-theme/collection'

const picker = document.createElement('pr-picker')
const toast = document.createElement('pr-toast')
whenReady([picker, toast], (choices, notices) => {
  choices.selectKey('bay')
  notices.destroy()
  // @ts-expect-error a toast cannot choose a station
  notices.selectKey('bay')
})
// A NodeList or a Set hands over controllers too.
whenReady(document.querySelectorAll('pr-picker'), (first, second) => {
  first.selectKey('bay')
  second.selectKey('bay')
  // @ts-expect-error a picker is not a toast queue
  first.destroy.nothing()
})
whenReady(new Set([picker]), () => {})
onHost(picker, 'pr-change', ({ value, args }) => {
  value.toFixed()
  args[1].disabled = false
  // @ts-expect-error an index is numeric
  value.toLowerCase()
})
onHost(picker, 'pr-ready', ({controller}) => controller?.selectKey('bay'))
picker.addEventListener('pr-link-change', event => event.detail.value.toUpperCase())
catalog([{ id: 1 }], {
  focusOnRemove: ({next, previous, index, action}) => next ?? previous ?? (index === 0 && action ? picker : null),
})
