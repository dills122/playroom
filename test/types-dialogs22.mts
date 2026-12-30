import { bindDialogs, type DialogOptions, type DialogBinding, type DialogRoot } from 'playroom-theme/dialogs'

const root: DialogRoot = document.body
const life = new AbortController()
const options: DialogOptions = {
  signal: life.signal,
  returnTarget(id, previous) {
    return document.getElementById(id + '-button') || previous
  },
}
const binding: DialogBinding = bindDialogs(root, options)
binding.refresh()
life.abort()
binding.destroy()
bindDialogs().destroy()
bindDialogs(root.attachShadow({ mode: 'open' })).destroy()
// @ts-expect-error The root is an object, not a selector.
bindDialogs('#inbox')
// @ts-expect-error Return an element, not the trigger id.
bindDialogs(document, { returnTarget: id => id })
