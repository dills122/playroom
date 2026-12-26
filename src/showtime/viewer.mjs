import { sequence } from './sequence.mjs'
import { viewport } from './viewport.mjs'
// Use with trusted, local example URLs. The caller supplies the catalog and its ordering.
export function viewer(dialog, { items, url, change }) {
  const get = (name) => dialog.querySelector('[data-view="' + name + '"]')
  const widths = Array.from(dialog.querySelectorAll('[data-width]'))
  const preview = viewport(dialog.querySelector('iframe'))
  const events = new AbortController(),
    options = { signal: events.signal }
  function size(button) {
    widths.forEach((b) => b.setAttribute('aria-pressed', b === button))
    preview.fit(Number(button.dataset.width))
  }
  widths.forEach((b) => b.addEventListener('click', () => size(b), options))
  if (widths.length)
    size(
      widths.find((b) => matchMedia('(max-width:42rem)').matches && Number(b.dataset.width) <= 420) ||
        widths[0]
    )
  const reel = sequence({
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
      if (!dialog.open) dialog.showModal()
      preview.open(get('launch').href, 'Try ' + item.name)
      change?.(item)
    },
  })
  get('close').addEventListener('click', () => dialog.close(), options)
  dialog.addEventListener(
    'close',
    () => {
      preview.clear()
      change?.(null)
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
