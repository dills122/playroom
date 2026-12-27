import { tabs, commands, splitPane, toastQueue } from 'playroom-theme/studio'
import { apply, configure, css } from 'playroom-theme/theme.js'
const root = document.body
const views = tabs(root, {
  change: (i, panel) => {
    panel.title = String(i)
  },
})
commands(document.querySelector('dialog')!, { run: (id) => views.select(Number(id)) })
splitPane(root, { change: (width) => console.log(width) })
toastQueue(root).push(
  css(configure(apply(root, 'shelf', { border: '#eee' }), { density: 'compact' }))
)
// @ts-expect-error Invalid settings must not pass type checks.
configure(root, { density: 'ski' })
