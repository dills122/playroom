'use strict'
// Original demos use these two helpers alongside shared.js. New sites use progress.js.
function remember(key, initial) {
  const storageKey = 'playroom.web.' + key
  let value = null
  try {
    value = JSON.parse(localStorage.getItem(storageKey))
  } catch {}
  const data = { ...initial, ...value }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(data))
    } catch {
      if (!document.querySelector('.save-note')) {
        const info = document.createElement('p')
        info.className = 'save-note pr-card'
        info.textContent = 'Storage unavailable. Changes will last for this visit.'
        document.querySelector('main').append(info)
      }
    }
  }
  return [data, save]
}
function navigate(update, resolve = (hash) => hash) {
  const panels = all('[data-page]')
  function show() {
    const hash = location.hash.slice(1)
    const key = resolve(hash)
    const page = panels.find((p) => p.dataset.page === key) || panels[0]
    const active = key === page.dataset.page && hash ? hash : page.dataset.page
    for (const node of panels) node.hidden = node !== page
    for (const a of all('a[href^="#"]')) {
      if (a.hash === '#' + active) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    }
    update?.(page.dataset.page, hash)
  }
  window.addEventListener('hashchange', () => {
    show()
    window.scrollTo(0, 0)
  })
  show()
}
