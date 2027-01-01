import { sequence } from './sequence.mjs'
import { viewport } from './viewport.mjs'
// Use with trusted, local example URLs. The caller supplies the catalog and its ordering.
export function viewer(dialog, { items, url, change, [Symbol.for('playroom.pick')]: pick }) {
  const get = (name) => dialog.querySelector('[data-view="' + name + '"]')
  const widths = Array.from(dialog.querySelectorAll('[data-width]'))
  const preview = viewport(dialog.querySelector('iframe'))
  const events = new AbortController(),
    options = { signal: events.signal }
  function size(button) {
    widths.forEach((b) => b.setAttribute('aria-pressed', b === button))
    preview.fit(Number(button.dataset.width), Number(button.dataset.height))
  }
  widths.forEach((b) => b.addEventListener('click', () => size(b), options))
  if (widths.length)
    size(
      widths.find((b) => matchMedia('(max-width:42rem)').matches && Number(b.dataset.width) <= 420) ||
        widths[0]
    )
  // What the visitor used to close it. dialog.close() from code leaves this empty.
  let closer
  const reel = sequence({
    [Symbol.for('playroom.pick')]: (kind, item) => pick?.(kind, item),
    items,
    initial: false,
    end: 'wrap',
    previous: get('prev'),
    next: get('next'),
    position: get('position'),
    change(item) {
      get('title').textContent = item.name
      get('hint').textContent = item.features || ''
      get('launch').href = url(item)
      closer = undefined
      if (!dialog.open) dialog.showModal()
      preview.open(get('launch').href, 'Try ' + item.name)
      change?.(item)
    },
  })
  get('close').addEventListener('click', () => {
    closer = true
    dialog.close()
  }, options)
  // Escape, the back gesture and a dialog form.
  dialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closer = event
  }, options)
  dialog.addEventListener('cancel', (event) => (closer = event), options)
  dialog.addEventListener('submit', (event) => {
    if (event.target.method === 'dialog') closer = event
  }, options)
  dialog.addEventListener(
    'close',
    () => {
      // The close event is queued. Forward may already have reopened it.
      if (dialog.open) return
      const visitor = closer && !closer.defaultPrevented
      closer = undefined
      preview.clear()
      change?.(null)
      if (visitor) pick?.('new', null)
    },
    options
  )
  return {
    select: reel.select,
    fit: preview.fit,
    destroy() {
      events.abort()
      reel.destroy()
      preview.clear()
      preview.destroy()
    },
  }
}

export function previewCard({
  image,
  url,
  starred,
  show,
  change,
  saveLabel = 'Save',
  openLabel = 'Open site',
  previewLabel = 'Preview',
}) {
  return (item, node) => {
    node.dataset.key = item.id
    if (item.collection) node.dataset.set = item.collection
    node.querySelector('img').src = image(item)
    for (const link of node.querySelectorAll('a')) {
      link.href = url(item)
      if (link.closest('[data-actions]'))
        link.setAttribute('aria-label', openLabel + ' › ' + item.name)
    }
    const star = node.querySelector('.pr-favorite')
    if (star && starred) {
      starred.mark(star, item.id)
      star.setAttribute('aria-label', saveLabel + ' ' + item.name)
      star.onclick = () => {
        starred.toggle(item.id)
        starred.mark(star, item.id)
        change?.(item, star)
      }
    }
    for (const trigger of node.querySelectorAll('[data-preview]')) {
      trigger.setAttribute('aria-label', previewLabel + ' ' + item.name)
      trigger.onclick = () => show(item)
    }
  }
}
