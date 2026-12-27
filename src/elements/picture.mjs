// Real img and picture markup work before upgrade and retain the browser's source selection.
export function picture(root) {
  const img = root.querySelector('img:not([data-preview])')
  if (!img) return
  const life = new AbortController()
  const preview = root.querySelector(':scope > img[data-preview]')
  let generation = 0
  function state(value) {
    root.dataset.image = value
    if (value !== 'loading')
      root.dispatchEvent(
        new CustomEvent('pr-image', {
          bubbles: true,
          composed: true,
          detail: { state: value, src: img.currentSrc || img.src },
        })
      )
  }
  async function refresh() {
    const current = ++generation
    if (!img.complete) {
      if (preview && !(preview.complete && !preview.naturalWidth)) state('loading')
      else delete root.dataset.image
      return
    }
    if (img.naturalWidth && img.decode) {
      try {
        await img.decode()
      } catch {
        /* Some browsers can display an image even when decode rejects. */
      }
    }
    if (!life.signal.aborted && generation === current && img.complete)
      state(img.naturalWidth ? 'ready' : 'error')
  }
  img.addEventListener('load', refresh, life)
  img.addEventListener('error', refresh, life)
  preview?.addEventListener('error', refresh, life)
  const observer = new MutationObserver(refresh)
  observer.observe(root, {
    subtree: true,
    attributes: true,
    attributeFilter: ['src', 'srcset', 'sizes', 'media'],
  })
  refresh()
  return {
    refresh,
    destroy() {
      life.abort()
      observer.disconnect()
      delete root.dataset.image
    },
  }
}
