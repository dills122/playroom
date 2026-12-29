'use strict'
const catalog = $('#catalog'),
  storageKey = 'playroom.wireframes.favorites'
let group = 'All',
  saved = new Set(),
  persistent = true
function syncHearts() {
  const chosen = scenes.filter((s) => saved.has(s.key))
  for (const btn of document.querySelectorAll('#save,[data-favorite]')) {
    const s = btn.id === 'save' ? scene : scenes.find((s) => s.key === btn.dataset.favorite)
    const on = saved.has(s.key)
    btn.setAttribute('aria-pressed', String(on))
    btn.setAttribute('aria-label', 'Favorite ' + s.title)
    btn.title = on ? 'Remove from favorites' : 'Add to favorites'
  }
  $('#copy').disabled = !chosen.length
  $('#favorites').textContent = 'Favorites (' + chosen.length + ')'
  for (const card of $('#tiles').children) {
    const key = card.dataset.key
    card.hidden =
      group === 'Favorites'
        ? !saved.has(key)
        : group === 'Editable'
        ? !card.hasAttribute('data-editable')
        : group !== 'All' && group !== card.dataset.group
    card.firstElementChild.setAttribute('aria-current', key === scene.key ? 'page' : 'false')
  }
  $('#empty').hidden = group !== 'Favorites' || chosen.length > 0
}
function toggleSaved(key) {
  if (saved.has(key)) saved.delete(key)
  else saved.add(key)
  try {
    localStorage.setItem(storageKey, JSON.stringify([...saved]))
  } catch {
    persistent = false
  }
  $('#notice').textContent = persistent ? '' : 'Favorites last until this page closes.'
  $('#manual').hidden = true
  syncHearts()
}
function setupPicker() {
  try {
    const list = JSON.parse(localStorage.getItem(storageKey) || '[]')
    if (Array.isArray(list)) saved = new Set(list)
  } catch {
    persistent = false
  }
  $('#save').innerHTML = icon('heart')
  $('#save').onclick = () => toggleSaved(scene.key)
  $('#filters').innerHTML = ['All', 'Editable', ...new Set(scenes.map((s) => s.group)), 'Favorites']
    .map(
      (g) =>
        `<button aria-pressed="${g === group}" data-filter="${g}" ${
          g === 'Favorites' ? 'id="favorites"' : ''
        }>${
          g === 'All'
            ? 'All ' + scenes.length
            : g === 'Editable'
            ? 'Editable ' + scenes.filter((s) => s.project).length
            : g
        }</button>`
    )
    .join('')
  $('#filters').onclick = (e) => {
    if (!e.target.dataset.filter) return
    group = e.target.dataset.filter
    for (const btn of $('#filters').children)
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === group))
    syncHearts()
    $('.list').scrollTop = 0
  }
  $('#tiles').innerHTML = scenes
    .map(
      (s, i) =>
        `<article ${s.project ? 'data-editable' : ''} data-group="${s.group}" data-key="${
          s.key
        }"><a href="#${s.key}"><img width="420" height="244" alt="" src="${
          window.embeddedSketches?.[s.key] || 'thumbs/' + s.key + '.webp'
        }">${s.project ? '<b>Editable</b>' : ''}<span><small>${n2(i + 1)}</small>${
          s.title
        }</span></a><button data-favorite="${s.key}">${icon('heart')}</button></article>`
    )
    .join('')
  $('#tiles').onclick = (e) => {
    const heart = e.target.closest('button')
    if (heart) {
      const next = heart.parentElement.nextElementSibling
      toggleSaved(heart.dataset.favorite)
      if (group === 'Favorites') {
        let sibling = next
        while (sibling?.hidden) sibling = sibling.nextElementSibling
        ;(sibling?.querySelector('button') || $('#favorites')).focus()
      }
    } else if (e.target.closest('a')) catalog.close()
  }
  $('#browseAll').title = 'Browse all sketches (B)'
  $('#browseAll').onclick = () => {
    $('#notice').textContent = persistent ? '' : 'Favorites last until this page closes.'
    $('#manual').hidden = true
    catalog.showModal()
    const item = $('#tiles [aria-current="page"]')
    if (!item.parentElement.hidden) item.scrollIntoView({ block: 'nearest' })
  }
  catalog.onclose = () => {
    if (location.hash === '#all') history.replaceState(null, '', '#' + scene.key)
  }
  $('#exit').onclick = () => catalog.close()
  catalog.onclick = (e) => {
    if (e.target === catalog) catalog.close()
  }
  $('#copy').onclick = async () => {
    const picks = scenes.flatMap((s, i) => (saved.has(s.key) ? [n2(i + 1) + ' · ' + s.title] : []))
    try {
      await navigator.clipboard.writeText(picks.join('\n'))
      $('#notice').textContent =
        'Copied ' + picks.length + (picks.length === 1 ? ' favorite.' : ' favorites.')
    } catch {
      const box = $('#manual')
      box.value = picks.join('\n')
      box.hidden = false
      box.select()
      $('#notice').textContent = 'Copy the selected titles to share your list.'
    }
    $('.list').scrollTop = 0
  }
}
