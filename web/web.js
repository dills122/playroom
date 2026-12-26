'use strict'
// Shared helpers for the examples only. Each site owns its data and URL fragments.
const $ = (id) => document.getElementById(id)
const all = (selector) => Array.from(document.querySelectorAll(selector))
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
function navigate(update) {
  const panels = all('[data-page]')
  function show() {
    const page = panels.find((p) => p.dataset.page === location.hash.slice(1)) || panels[0]
    for (const node of panels) node.hidden = node !== page
    for (const a of all('a[href^="#"]')) {
      if (a.hash === '#' + page.dataset.page) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    }
    update?.(page.dataset.page)
  }
  window.addEventListener('hashchange', () => {
    show()
    window.scrollTo(0, 0)
  })
  show()
}
function downloadCanvas(canvas, name) {
  const a = document.createElement('a')
  a.download = name + '.png'
  a.href = canvas.toDataURL('image/png')
  a.click()
}
function choose(items) {
  return items[Math.floor(Math.random() * items.length)]
}
