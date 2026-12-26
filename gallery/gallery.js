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
  const starred = Playroom.collection(
    demos.map((d) => d.id),
    { key: 'playroom.gallery.favorites', notice: $('storage') }
  )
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
  let onlySaved = params.has('saved')
  let filtered = []
  let selected = null
  let small = matchMedia('(max-width: 42rem)').matches
  function address() {
    if (onlySaved) params.set('saved', '1')
    else params.delete('saved')
    const hash = (selected?.id || '') + (params.size ? '?' + params : '')
    try {
      history.replaceState(null, '', location.pathname + location.search + (hash ? '#' + hash : ''))
    } catch {}
  }
  function updateStar(d, button) {
    starred.mark(button, d.id)
    button.setAttribute('aria-label', 'Save ' + d.name)
    $('saved').textContent = '★ Saved (' + starred.size + ')'
  }
  function card(d, node) {
    node.dataset.set = d.collection
    node.dataset.key = d.id
    node.querySelector('img').src = 'previews/' + d.id + '.webp'
    for (const link of node.querySelectorAll('a')) link.href = '../' + d.path
    node.querySelector('.actions a').setAttribute('aria-label', 'Open site › ' + d.name)
    const star = node.querySelector('.star')
    updateStar(d, star)
    star.onclick = () => {
      const index = filtered.indexOf(d)
      starred.toggle(d.id)
      updateStar(d, star)
      if (onlySaved) {
        catalog.update()
        const next = list.children[Math.min(index, filtered.length - 1)]
        ;(next?.querySelector('.star') || $('empty').querySelector('button')).focus()
      } else Playroom.react(star, 'pop')
    }
    for (const button of node.querySelectorAll('.preview')) {
      button.setAttribute('aria-label', 'Preview ' + d.name)
      button.onclick = () => show(d)
    }
  }
  const setMode = Playroom.picker($('modes'), Number(onlySaved), (i) => {
    onlySaved = !!i
    catalog.update()
  })
  const catalog = Playroom.catalog(
    demos.map((d) => {
      const tags = Object.entries(componentsByDemo).filter(([, [, ids]]) => ids.includes(d.id))
      return {
        ...d,
        group: (d.year ? d.year + ' · ' : '') + d.collection,
        component: tags.map(([key]) => key),
        tags: tags.map(([key, [label]]) => 'pr-' + key + ' ' + label),
      }
    }),
    {
      search: $('search'),
      sort: $('order'),
      filters: {
        collection: $('collection'),
        topic: $('topic'),
        palette: $('palette'),
        component: $('component'),
      },
      saved: starred,
      only: () => onlySaved,
      params,
      list,
      template: $('entry'),
      render: card,
      empty: $('empty'),
      total: $('total'),
      change(matches) {
        filtered = matches
        $('saved').textContent = '★ Saved (' + starred.size + ')'
        $('shelf').firstChild.nodeValue = onlySaved
          ? 'Saved demos '
          : $('collection').selectedIndex
          ? $('collection').selectedOptions[0].text + ' '
          : 'All examples '
        $('empty').querySelector('span').textContent =
          onlySaved && !starred.size
            ? 'Star a demo to keep it here.'
            : 'No demos match those filters.'
        $('surprise').disabled = !filtered.length
        address()
      },
    }
  )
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
    onlySaved = false
    setMode(0)
    catalog.reset()
  }
  $('empty').querySelector('button').onclick = () => {
    $('filters').reset()
    $('search').focus()
  }
  catalog.update()
  const initial = filtered.find((d) => d.id === start)
  if (initial) show(initial)
})()
