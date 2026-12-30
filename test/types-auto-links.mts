import { autoLinks, type AutoLinkGroup, type AutoLinkChange, type AutoLinkRender } from 'playroom-theme/auto-links'

const life = new AbortController()
const links = autoLinks(document, {
  signal: life.signal,
  render({ value, scope, source }: AutoLinkRender) {
    if (!source) console.log('Repaint', scope, value)
  },
  onChange({ name, scope, value, previous, source, signal }: AutoLinkChange) {
    const text: string = name + ': ' + previous + ' → ' + value
    if (!signal.aborted && scope.contains(source)) console.log(text)
  },
  onError(group: AutoLinkGroup) { console.warn(group.message) },
})
for (const group of links.groups) {
  const status: 'ready' | 'waiting' | 'error' = group.status
  console.log(status, group.controls[0]?.localName, group.value)
  if (group.value) {
    const accepted: boolean = links.restore(group.name, group.value, group.scope)
    console.log(accepted)
  }
}
links.restore('station', 'pond')
// @ts-expect-error Use stable keys, not positions.
links.restore('station', 3)
links.refresh()
links.destroy()
autoLinks(document.body.attachShadow({ mode: 'open' })).destroy()
// @ts-expect-error The owner must be a DOM boundary.
autoLinks('body')
