// Keep filter state in the URL, and only saved demo IDs in local storage.
;(() => {
  if (typeof demos === 'undefined') return
  const $ = (id) => document.getElementById(id)
  $('starter').remove()
  $('catalog').hidden = $('more').hidden = false
  $('capsule').onclick = (e) => {
    e.preventDefault()
    $('filters').reset()
    $('collection').value = 'Time capsule'
    catalog.update()
    $('cards').scrollIntoView()
  }
  const list = $('cards')
  const viewer = $('viewer')
  const narrow = matchMedia('(max-width: 52rem)')
  function fitFilters() {
    const panel = $('refine')
    panel.open = !narrow.matches || panel.contains(document.activeElement)
  }
  fitFilters()
  narrow.addEventListener('change', fitFilters)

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
  let width = params.get('width')
  let onlySaved = params.has('saved')
  let filtered = []
  let selected = null
  function address() {
    if (onlySaved) params.set('saved', '1')
    else params.delete('saved')
    if (selected && width) params.set('width', width)
    else params.delete('width')
    const hash = (selected?.id || '') + (params.size ? '?' + params : '')
    try {
      history.replaceState(null, '', location.pathname + location.search + (hash ? '#' + hash : ''))
    } catch {}
  }
  const card = Playroom.previewCard({
    image: (d) => 'previews/' + d.id + '.webp',
    url: (d) => '../' + d.path,
    starred,
    show,
    change(d, star) {
      $('saved').textContent = '★ Saved (' + starred.size + ')'
      if (!onlySaved) return Playroom.react(star, 'pop')
      const index = filtered.indexOf(d)
      catalog.update()
      const next = list.children[Math.min(index, filtered.length - 1)]
      ;(next?.querySelector('.star') || $('empty').querySelector('button')).focus()
    },
  })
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
        tags: [
          ...(recipeIndex.select.sites.includes(d.id) ? ['dropdown drop-down pr-input'] : []),
          ...tags.map(([key, [label]]) => 'pr-' + key + ' ' + label),
        ],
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
      render(d, node) {
        card(d, node)
        const parts = node.querySelector('[data-parts]')
        parts.setAttribute('aria-label', 'How it’s built · ' + d.name)
        parts.onclick = () => {
          parts.focus({ preventScroll: true })
          show(d)
          inspect(true)
          $('partsTitle').focus()
        }
      },
      empty: $('empty'),
      total: $('total'),
      change(matches) {
        filtered = matches
        const count = [...$('refine').querySelectorAll('select')].filter((s) => s.value).length
        $('activeFilters').textContent = count ? ' · ' + count + ' active' : ''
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
        const term = $('search').value.trim().toLowerCase()
        const guideMatches = term
          ? Object.entries(recipeIndex).filter(([id, r]) =>
              (id + ' pr-' + id + ' ' + r.terms + ' ' + r.title).toLowerCase().includes(term)
            )
          : []
        $('guideMatches').hidden = !guideMatches.length
        $('guideMatches').replaceChildren(
          'Component guides ',
          ...guideMatches.slice(0, 4).map(([id, r]) => guideLink(id, r))
        )
        address()
      },
    }
  )
  function guideLink(id, recipe) {
    const a = document.createElement('a')
    a.href = '../docs/components/index.html#' + id
    a.textContent = recipe.title
    return a
  }
  function inspect(on) {
    $('parts').hidden = !on
    if (on) $('parts').scrollTop = 0
    $('stage').hidden = on
    $('inspect').setAttribute('aria-expanded', String(on))
    $('inspect').textContent = on ? 'Back to preview' : 'How it’s built'
  }
  $('inspect').onclick = () => inspect($('parts').hidden)
  const sizes = Array.from($('widths').children)
  for (const button of sizes)
    button.addEventListener('click', () => {
      width = button.dataset.width
      inspect(false)
      address()
    })
  const reel = Playroom.viewer(viewer, {
    items: () => filtered,
    url: (d) => '../' + d.path,
    change(item) {
      selected = item
      inspect(false)
      if (item) {
        $('source').href = 'https://github.com/dills122/playroom/blob/main/' + item.path
        $('custom').textContent = item.name + ' · ' + item.features
        const matches = Object.entries(recipeIndex).filter(([, recipe]) =>
          recipe.sites.includes(item.id)
        )
        matches.sort(
          ([a], [b]) =>
            Number(b === params.get('component')) - Number(a === params.get('component'))
        )
        $('partsList').replaceChildren(...matches.map(([id, r]) => guideLink(id, r)))
      }
      address()
    },
  })
  function show(d) {
    reel.select(filtered.indexOf(d))
  }
  $('surprise').onclick = () => show(filtered[Math.floor(Math.random() * filtered.length)])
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
  if (initial) {
    show(initial)
    sizes.find((button) => button.dataset.width === width)?.click()
  }
})()
