// Resolve from this file so the same navigation works on disk and under /playroom/.
;(() => {
  const root = document.querySelector('[data-pr-site]')
  if (!root) return
  const base = new URL('../', document.currentScript.src)
  const version = '0.26.0' // updated by build-home.cjs
  const links = [
    ['start', 'Get started', 'docs/components/index.html#get-started', 'startLink'],
    ['components', 'Components', 'docs/components/index.html', 'componentLink'],
    ['layouts', 'Layouts', 'docs/research/layout-lab/index.html'],
    ['examples', 'Examples', 'gallery/index.html'],
    ['themes', 'Themes', 'docs/theme-studio/index.html'],
    ['research', 'Research', 'docs/research/index.html'],
  ]
  const to = path => new URL(path, base).href
  const brand = document.createElement('a')
  brand.className = 'ps-brand'
  brand.href = to('index.html')
  brand.innerHTML = '<img alt="" width="33" height="33">Playroom'
  brand.firstChild.src = to('showcase/star.svg')
  const bar = document.createElement('div')
  bar.className = 'ps-bar'
  const menu = document.createElement('button')
  menu.type = 'button'
  menu.className = 'ps-menu'
  menu.setAttribute('aria-controls', 'ps-links')
  menu.textContent = 'Menu'
  const nav = document.createElement('nav')
  nav.id = 'ps-links'
  nav.setAttribute('aria-label', 'Playroom')
  for (const [key, title, path, id] of links) {
    const link = document.createElement('a')
    if (id) link.id = id
    link.href = key === 'start' && root.dataset.prSite === 'components' &&
      /\/components\/(index\.html)?$/.test(location.pathname) ? '#get-started' : to(path)
    link.textContent = title
    if (key === root.dataset.prSite) link.setAttribute('aria-current', 'page')
    nav.append(link)
  }
  const release = document.createElement('a')
  release.id = 'version'
  release.textContent = 'v' + version + ' ↗'
  release.href = 'https://github.com/dills122/playroom/releases/tag/v' + version
  release.title = 'Release notes on GitHub'
  nav.append(release)
  const toggle = on => {
    menu.setAttribute('aria-expanded', String(on))
    root.toggleAttribute('data-open', on)
  }
  toggle(false)
  menu.onclick = () => toggle(!root.hasAttribute('data-open'))
  nav.addEventListener('click', () => toggle(false))
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.hasAttribute('data-open')) {
      toggle(false)
      menu.focus()
    }
  })
  document.addEventListener('click', e => {
    if (!root.contains(e.target)) toggle(false)
  })
  root.addEventListener('focusout', e => {
    if (e.relatedTarget && !root.contains(e.relatedTarget)) toggle(false)
  })
  bar.append(brand, menu, nav)
  root.replaceChildren(bar)
})()
