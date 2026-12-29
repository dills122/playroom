// Leave the disclosure intact if a script fails or a visitor already opened it.
function upgrade(mode) {
  const summary = document.getElementById('door-' + mode)
  const details = summary.parentElement
  if (details.open || !window.HTMLDialogElement?.prototype.showModal) return

  const dialog = document.getElementById(mode + '-preview')
  const button = document.createElement('button')
  button.type = 'button'
  button.id = summary.id
  button.className = summary.className
  button.setAttribute('aria-haspopup', 'dialog')
  button.setAttribute('aria-controls', dialog.id)
  const focused = summary === document.activeElement
  button.append(...summary.childNodes)
  dialog.prepend(details.querySelector('article'))
  dialog.querySelector('h2').id = mode + '-title'
  details.replaceWith(button)
  if (focused) button.focus()
  dialog.addEventListener('close', () => button.focus())
  return button
}

// Worlds delegates actions within its own room. The real Enter link is untouched.
if (window.Playroom?.worlds) {
  Playroom.worlds(document.querySelector('#station'), { history: false })
  const button = upgrade('helper')
  if (button) button.dataset.prOpen = 'helper-preview'
}

// The element exposes a controller for the native dialog it wraps.
const host = document.querySelector('pr-dialog')
function wireElement() {
  const button = upgrade('element')
  if (!button) return
  button.addEventListener('click', () => host.controller.open())
  host.querySelector('[data-pr-close]').addEventListener('click', () => host.controller.close())
}
if (host.controller) wireElement()
else host.addEventListener('pr-ready', wireElement, { once: true })

// Each door stays in the DOM when the row becomes a list.
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return
  const details = event.target.closest('details[open]')
  if (details) {
    details.open = false
    details.querySelector('summary').focus()
  }
})

// Keep normal link behavior, including new tabs. On browser Back, restore the
// initiating door even when the browser reloaded the document from scratch.
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]')
  if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
      event.shiftKey || event.altKey) return
  const door = link.closest('.doors > div')?.querySelector('.door')
  if (!door) return
  history.replaceState(history.state, '', '#' + door.id)
})
addEventListener('pageshow', () => {
  if (!location.hash) return
  const door = document.getElementById(location.hash.slice(1))
  if (!door?.matches('.door')) return
  document.querySelector('dialog[open]')?.close()
  document.querySelectorAll('details[open]').forEach(details => { details.open = false })
  door.focus()
})
