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
  let followedLink = false
  // One history entry per preview session. Replacing it on Next keeps Back
  // tied to the exact list that opened it, even after changing preview size.
  let restoring = true
  function address(opened = false) {
    if (restoring) return
    if (onlySaved) params.set('saved', '1')
    else params.delete('saved')
    if (selected && width) params.set('width', width)
    else params.delete('width')
    for (const link of document.querySelectorAll('[data-complete]'))
      link.search = params.size ? new URLSearchParams({ filters: params.toString() }) : ''
    const hash = (selected?.id || '') + (params.size ? '?' + params : '')
    try {
      const url = location.pathname + location.search + (hash ? '#' + hash : '')
      if (opened) history.pushState({ playroomPreview: true }, '', url)
      else history.replaceState(!selected && history.state?.playroomPreview ? null : history.state, '', url)
    } catch {}
  }
  function updateSaved() {
    $('saved').textContent = '★ Saved (' + starred.size + ')'
    $('quickSaved').textContent = onlySaved ? 'All examples' : $('saved').textContent
  }
  // Module-based sites need HTTP. Keep the downloaded gallery useful from disk.
  const staticPreview = (site) =>
    location.protocol === 'file:' && site.collection === 'Complete sites' && site.id !== 'sprung-floor'
  const liveURL = (site) => staticPreview(site)
    ? 'https://dills122.github.io/playroom/' + site.path
    : '../' + site.path
  const card = Playroom.previewCard({
    image: (d) => 'previews/' + d.id + '.webp',
    url: liveURL,
    starred,
    show,
    change(d, star) {
      updateSaved()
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
  // Firefox can restore old form values before catalog takes its baseline.
  // Read defaults from the page and let the current URL supply the filters.
  $('filters').reset()
  $('order').selectedIndex = 0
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
        if (staticPreview(d)) {
          const launch = node.querySelector('[data-actions] a')
          launch.textContent = 'Open online ↗'
          launch.setAttribute('aria-label', 'Open online › ' + d.name)
        }
        if (d.pages) node.querySelector('[data-field="palette"]').textContent = d.pages + ' pages'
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
        const active = count + Number(!!$('component').value) + Number(!!$('search').value)
        $('jump').textContent = active ? '↑ Filters (' + active + ')' : '↑ Filters'
        $('activeFilters').textContent = count ? ' · ' + count + ' active' : ''
        updateSaved()
        $('quickTotal').textContent = $('total').textContent
        $('apply').textContent = 'Show ' + matches.length + (matches.length === 1 ? ' demo' : ' demos')
        $('shelf').firstChild.nodeValue = onlySaved
          ? 'Saved examples '
          : $('collection').selectedIndex
          ? $('collection').selectedOptions[0].text + ' '
          : 'All examples '
        $('empty').querySelector('span').textContent =
          onlySaved && !starred.size
            ? 'Star an example to keep it here.'
            : 'No examples match those filters.'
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
    url: (d) => staticPreview(d) ? 'offline.html#' + d.id : liveURL(d),
    change(item) {
      const opened = !!item && !selected
      selected = item
      inspect(false)
      if (item) {
        // A site can have its own pages. Once it navigates, Back may belong
        // to the iframe instead of the gallery. The viewer replaces this
        // frame on each selection, so keep the navigation flag for the session.
        if (opened) followedLink = false
        let loaded = false
        $('demo').addEventListener('load', () => {
          if (loaded) followedLink = true
          loaded = true
        })
        $('launch').href = liveURL(item)
        const complete = item.collection === 'Complete sites'
        const fan = item.collection === 'After School'
        const repo = 'https://github.com/dills122/playroom/'
        $('source').href = repo + (complete ? 'tree/main/test/sites/' + item.id : 'blob/main/' + item.path)
        const study = $('study')
        const office = item.id === 'lady-international'
        study.hidden = !fan && !office && item.collection !== 'Worlds'
        study.replaceChildren()
        if (office) {
          const notes = document.createElement('a')
          notes.href = repo + 'blob/main/adventures/lady-international/README.md'
          notes.textContent = 'See how the office controls connect ↗'
          study.append(notes)
        }
        if (fan) {
          const notes = document.createElement('a')
          notes.href = repo + 'blob/main/after-school/' + item.id + '/NOTES.md'
          notes.textContent = 'Read the build notes ↗'
          study.append('An independent fan study. ', notes)
        }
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
      if (!item && history.state?.playroomPreview && !restoring && !followedLink) history.back()
      else address(opened)
    },
  })
  function show(d) {
    reel.select(filtered.indexOf(d))
  }
  // Safari does not focus buttons on pointer activation. Preserve the
  // opener so keyboard navigation can continue from the same card.
  list.addEventListener('click', (event) => {
    event.target.closest('[data-preview]')?.focus({ preventScroll: true })
  }, true)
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
  const refine = $('refine')
  let bookmark
  refine.ontoggle = () => {
    if (!refine.open) bookmark = null
  }
  $('apply').onclick = () => {
    refine.open = false
    const card = bookmark && [...list.children].find((node) => node.dataset.key === bookmark.id)
    if (card) {
      card.querySelector('h3 a').focus({ preventScroll: true })
      scrollBy(0, card.getBoundingClientRect().top - bookmark.top)
      bookmark = null
      return
    }
    $('shelf').focus({ preventScroll: true })
    $('shelf').scrollIntoView({ block: 'start' })
  }
  refine.onkeydown = (event) => {
    if (event.key === 'Escape' && narrow.matches) {
      refine.open = false
      refine.querySelector('summary').focus()
    }
  }
  $('jump').onclick = () => {
    const card = [...list.children].find((node) => node.getBoundingClientRect().bottom > innerHeight / 2)
    bookmark = card && { id: card.dataset.key, top: card.getBoundingClientRect().top }
    refine.open = true
    refine.querySelector('summary').focus({ preventScroll: true })
    $('filters').scrollIntoView()
  }
  $('quickSaved').onclick = () => {
    $('modes').children[onlySaved ? 0 : 1].click()
    $('shelf').focus()
    $('shelf').scrollIntoView()
  }
  // A compact shortcut follows a long result list on phones. The form itself
  // stays in flow so an expanded filter panel never covers the results.
  const shortcutBar = $('quick')
  const resultsHeader = $('shelf')
  const shortcut = () => {
    // An observer delivery can outlive the gallery when a document is replaced.
    if (!shortcutBar.isConnected) return
    shortcutBar.hidden = !narrow.matches || resultsHeader.getBoundingClientRect().bottom >= 0
  }
  new IntersectionObserver(shortcut).observe(resultsHeader)
  narrow.addEventListener('change', shortcut)
  const defaultSize = sizes.find(button => button.getAttribute('aria-pressed') === 'true')
  function restorePreview(id) {
    const match = filtered.find((d) => d.id === id)
    if (match) {
      show(match)
      const size = sizes.find(button => button.dataset.width === width)
      if (size) size.click()
      else {
        defaultSize?.click()
        width = null
      }
    } else if (viewer.open) viewer.close()
  }
  addEventListener('popstate', () => {
    const [id, query = ''] = location.hash.slice(1).split('?')
    restoring = true
    const next = new URLSearchParams(query)
    // A listing has no width in its URL. Keep the current size for the next
    // preview so the link we share matches the still-selected size button.
    if (id) width = next.get('width')
    // A pasted hash can carry different filters. Ordinary Back and Forward
    // keep the existing cards intact so focus and scroll are preserved.
    let changed = next.has('saved') !== onlySaved
    for (const key of ['search', 'collection', 'component', 'topic', 'palette', 'order']) {
      const value = next.get(key) || (key === 'order' ? 'featured' : '')
      if ($(key).value === value) continue
      $(key).value = value
      if ($(key).selectedIndex === -1) $(key).selectedIndex = 0
      changed = true
    }
    if (changed) {
      onlySaved = next.has('saved')
      setMode(Number(onlySaved))
      catalog.update()
    }
    restorePreview(id)
    restoring = false
  })
  catalog.update()
  restorePreview(start)
  restoring = false
  address()
})()
