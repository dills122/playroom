// Keep filter state in the URL, and only saved demo IDs in local storage.
;(() => {
  if (typeof demos === 'undefined') return
  const $ = (id) => document.getElementById(id)
  $('starter').remove()
  $('catalog').hidden = $('more').hidden = false
  const list = $('cards')
  const viewer = $('viewer')
  const stage = $('stage')
  let frame = $('demo')
  const key = 'playroom.gallery.favorites'
  const starred = new Set()
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '[]')
    for (const d of demos) if (Array.isArray(saved) && saved.includes(d.id)) starred.add(d.id)
  } catch {
    $('storage').hidden = false
  }
  for (const name of ['topic', 'palette']) {
    for (const label of [...new Set(demos.map((d) => d[name]))].sort())
      $(name).add(new Option(label, label))
  }
  for (const [id, [label]] of Object.entries(componentsByDemo).sort((a, b) =>
    a[1][0].localeCompare(b[1][0])
  )) {
    $('component').add(new Option(label, id))
  }
  const [start, filters = ''] = location.hash.slice(1).split('?')
  const params = new URLSearchParams(filters)
  const fields = ['search', 'collection', 'topic', 'palette', 'component', 'order']
  for (const field of fields) {
    const value = params.get(field)
    const el = $(field)
    if (value && (!el.options || [...el.options].some((o) => o.value === value))) el.value = value
  }
  let onlySaved = params.has('saved')
  let filtered = []
  let selected = null
  let small = matchMedia('(max-width: 42rem)').matches
  function address() {
    const params = new URLSearchParams()
    for (const name of fields) {
      const value = $(name).value
      if (value && value !== 'featured') params.set(name, value)
      else params.delete(name)
    }
    if (onlySaved) params.set('saved', '1')
    else params.delete('saved')
    const hash = (selected?.id || '') + (params.size ? '?' + params : '')
    try {
      history.replaceState(null, '', location.pathname + location.search + (hash ? '#' + hash : ''))
    } catch {}
  }
  function updateStar(d, button) {
    const on = starred.has(d.id)
    button.setAttribute('aria-pressed', on)
    button.setAttribute('aria-label', 'Save ' + d.name)
    button.title = on ? 'Remove from saved' : 'Save this demo'
    button.textContent = on ? '★' : '☆'
    $('saved').textContent = '★ Saved (' + starred.size + ')'
  }
  function card(d) {
    const node = document.createElement('article')
    node.className = 'entry'
    node.dataset.set = d.collection
    node.dataset.key = d.id
    const path = '../' + d.path
    node.innerHTML = `<div class="shot">
  <button class="preview" aria-label="Try ${
    d.name
  } in a live preview"><img alt="" width="660" height="441" loading="lazy" src="previews/${
      d.id
    }.webp"></button>
  <button class="star"></button></div>
  <div class="copy"><div class="meta"><span>${d.year ? d.year + ' · ' : ''}${d.collection}</span><span>${
      d.palette
    }</span></div>
  <h3><a href="${path}">${d.name}</a></h3>
  <p>${d.action}</p>
  <div class="actions"><a href="${path}" class="pr-button" aria-label="Open site › ${d.name}">Open site ›</a>
  <button class="under preview" aria-label="Preview ${d.name}">Preview</button></div></div>`
    const star = node.querySelector('.star')
    updateStar(d, star)
    star.onclick = () => {
      const index = filtered.indexOf(d)
      if (starred.has(d.id)) starred.delete(d.id)
      else starred.add(d.id)
      try {
        localStorage.setItem(key, JSON.stringify([...starred]))
      } catch {
        $('storage').hidden = false
      }
      updateStar(d, star)
      if (onlySaved) {
        render()
        const next = list.children[Math.min(index, filtered.length - 1)]
        ;(next?.querySelector('.star') || $('empty').querySelector('button')).focus()
      } else Playroom.react(star, 'pop')
    }
    for (const button of node.querySelectorAll('.preview')) button.onclick = () => show(d)
    return node
  }
  const setMode = Playroom.picker($('modes'), Number(onlySaved), (i) => {
    onlySaved = !!i
    render()
  })
  function render() {
    const terms = $('search').value.toLowerCase().trim().split(/\s+/)
    filtered = demos.filter((d) => {
      if (onlySaved && !starred.has(d.id)) return false
      if (['collection', 'topic', 'palette'].some((name) => $(name).value && d[name] !== $(name).value))
        return false
      const choice = $('component').value
      if (choice && !componentsByDemo[choice][1].includes(d.id)) return false
      const tags = Object.entries(componentsByDemo)
        .filter(([, pair]) => pair[1].includes(d.id))
        .map(([key, [label]]) => 'pr-' + key + ' ' + label)
      const entry = [...Object.values(d), ...tags].join(' ').toLowerCase()
      return terms.every((word) => entry.includes(word))
    })
    const order = $('order').value
    if (order !== 'featured')
      filtered.sort((a, b) => a[order].localeCompare(b[order]) || a.name.localeCompare(b.name))
    list.replaceChildren(...filtered.map(card))
    $('saved').textContent = '★ Saved (' + starred.size + ')'
    $('shelf').firstChild.nodeValue = onlySaved
      ? 'Saved demos '
      : $('collection').selectedIndex
      ? $('collection').selectedOptions[0].text + ' '
      : 'All examples '
    $('total').textContent = '· ' + filtered.length + ' of ' + demos.length
    $('empty').hidden = !!filtered.length
    $('empty').querySelector('span').textContent =
      onlySaved && !starred.size ? 'Star a demo to keep it here.' : 'No demos match those filters.'
    $('surprise').disabled = !filtered.length
    address()
  }
  function fit() {
    if (!viewer.open) return
    const width = small ? 375 : 1180
    const scale = Math.min(1, stage.clientWidth / width)
    frame.style.width = width + 'px'
    frame.style.height = Math.round(stage.clientHeight / scale) + 'px'
    frame.style.transform = 'scale(' + scale + ') translateX(-50%)'
  }
  new ResizeObserver(fit).observe(stage)
  Playroom.picker($('widths'), Number(small), (i) => {
    small = !!i
    fit()
  })
  function show(d) {
    selected = d
    $('title').textContent = d.name
    $('hint').textContent = d.features
    $('position').textContent = filtered.indexOf(d) + 1 + ' / ' + filtered.length
    $('prev').disabled = $('next').disabled = filtered.length === 1
    $('launch').href = '../' + d.path
    frame.title = 'Try ' + d.name

    if (!viewer.open) viewer.showModal()
    fit()
    // Replacing the frame avoids adding one browser history entry per preview.
    const nextFrame = frame.cloneNode(false)
    nextFrame.src = $('launch').href
    frame.replaceWith(nextFrame)
    frame = nextFrame
    address()
  }
  $('prev').onclick = () => show(filtered.at(filtered.indexOf(selected) - 1))
  $('next').onclick = () => show(filtered[(filtered.indexOf(selected) + 1) % filtered.length])
  $('surprise').onclick = () => show(filtered[Math.floor(Math.random() * filtered.length)])
  $('close').onclick = () => viewer.close()
  viewer.addEventListener('close', () => {
    frame.removeAttribute('src')
    selected = null
    address()
  })
  $('filters').onsubmit = (e) => e.preventDefault()
  $('filters').onreset = (event) => {
    event.preventDefault()
    $('search').value = ''
    for (const select of $('filters').querySelectorAll('select')) select.selectedIndex = 0
    onlySaved = false
    setMode(0)
    $('order').selectedIndex = 0
    render()
  }
  $('empty').querySelector('button').onclick = () => {
    $('filters').reset()
    $('search').focus()
  }
  $('search').oninput = render
  for (const name of fields.slice(1)) $(name).onchange = render

  render()
  const initial = filtered.find((d) => d.id === start)
  if (initial) show(initial)
})()
