import { autoLinks, type AutoLinkGroup, type AutoLinkChange } from 'playroom-theme/auto-links'

const life = new AbortController()
const links = autoLinks(document, {
  signal: life.signal,
  onChange({ name, scope, value, previous, source, signal }: AutoLinkChange) {
    const text: string = name + ': ' + previous + ' → ' + value
    if (!signal.aborted && scope.contains(source)) console.log(text)
  },
  onError(group: AutoLinkGroup) { console.warn(group.message) },
})
for (const group of links.groups) {
  const status: 'ready' | 'waiting' | 'error' = group.status
  console.log(status, group.controls[0]?.localName, group.value)
}
links.refresh()
links.destroy()
autoLinks(document.body.attachShadow({ mode: 'open' })).destroy()
// @ts-expect-error The owner must be a DOM boundary.
autoLinks('body')
