// Index every registered tag, including helpers that share a component page.
;(() => {
  const get = (id) => document.getElementById(id)
  const select = get('sample-tag')
  const tags = Object.entries(kit.catalog.elements)
  const guide = (spec) => '../components/index.html#' + spec.guide
  const frame = get('sample-live')
  const stage = get('stage')
  const full = get('stage-frame')
  const width = get('stage-width')
  let observer
  get('stage-control').onclick = () => {
    get('stage-title').textContent = full.title = 'Preview ⋅ ' + select.value
    width.selectedIndex = 0
    full.style.width = width.value
    full.srcdoc = frame.srcdoc
    stage.showModal()
  }
  width.onchange = () => {
    full.style.width = width.value
  }
  stage.onclose = () => full.removeAttribute('srcdoc')
  frame.onload = () => {
    const doc = frame.contentDocument
    if (!doc?.body || !doc.querySelector('section')) return
    observer?.disconnect()
    // This example intentionally fills its browsing context. Measuring it back
    // into the parent would cause viewport feedback whenever the size changes.
    if (doc.querySelector('pr-fit-screen')) return
    const measure = () => {
      if (frame.contentDocument !== doc || !frame.clientWidth) return
      const body = doc.body
      const height = Math.ceil(Math.max(body.scrollHeight, body.getBoundingClientRect().height))
      frame.style.height = Math.max(doc.querySelector('dialog') ? 320 : 160, height + 6) + 'px'
    }
    // Apply the new frame height after this layout pass so responsive examples
    // can finish their own resize callbacks first.
    observer = new ResizeObserver(() => requestAnimationFrame(measure))
    observer.observe(doc.body)
    measure()
  }
  function show(tag) {
    const spec = kit.catalog.elements[tag]
    if (!spec?.binding) return
    observer?.disconnect()
    select.value = tag
    const viewport = tag === 'pr-fit-screen'
    frame.style.height = viewport ? '19rem' : ''
    get('stage-control').hidden = ![
      'pr-fit-screen',
      'pr-viewport',
      'pr-connected',
      'pr-composition',
      'pr-connect',
    ].includes(tag)
    frame.title = 'Live example of ' + tag
    const sample = elementExamples.examples[tag.slice(3)]
    get('sample-help').textContent =
      (sample[1]
        ? 'Set options before registration. '
        : sample[2]
        ? 'Use the controller after the element is ready. '
        : 'The HTML works after registration. ') +
      'Load ' +
      spec.style +
      ' and elements.css with the base theme.'
    get('sample-guide').href = guide(spec)
    get('sample-code').textContent = elementExamples.render(
      tag,
      'shelf',
      'https://cdn.jsdelivr.net/npm/playroom-theme@' + kit.version + '/dist/'
    )
    frame.srcdoc =
      '<!doctype html><html lang="en"><title>Try ' +
      tag +
      '</title><style>body{margin:0;display:flow-root;padding:' +
      (viewport ? '0' : '1rem') +
      '}</style>' +
      elementExamples.render(tag, 'shelf', '../../dist/')
  }
  function list() {
    const term = get('tag-search').value.toLowerCase().trim()
    get('tag-rows').replaceChildren()
    for (const [tag, spec] of tags) {
      const sample = elementExamples.examples[tag.slice(3)]
      const kind = spec.binding
        ? sample[1]
          ? 'Options'
          : sample[2]
          ? 'Controller'
          : 'HTML'
        : spec.native
        ? 'Wrapper'
        : 'Style'
      const fields = [kind, spec.native || (spec.binding ? 'See example' : 'Content'), spec.style]
      if (![tag, ...fields].join(' ').toLowerCase().includes(term)) continue
      const tr = get('tag-rows').insertRow()
      const a = document.createElement('a')
      a.href = spec.binding ? '#' + tag : guide(spec)
      a.textContent = tag
      tr.insertCell().append(a)
      for (const field of fields) tr.insertCell().textContent = field
      // On phones, keep both pairs of labels and values together in two columns.
      for (const [column, text] of [spec.style, fields[1]].entries()) {
        const extra = document.createElement('small')
        extra.textContent = text
        tr.cells[column].append(extra)
      }
    }
    const count = get('tag-rows').rows.length
    const table = get('tag-list').querySelector('.pr-data-scroll')
    table.hidden = !count
    table.scrollTop = 0
    get('tag-count').textContent = count
      ? count + ' of ' + tags.length + ' tags'
      : 'No matching tags. Try a tag name like pr-button or clear the filter.'
  }
  for (const [tag, spec] of tags) if (spec.binding) select.add(new Option(tag, tag))
  const liveLabel = select.length + ' live examples'
  const allLabel = 'All ' + tags.length + ' tags'
  get('interactive').textContent = liveLabel + ' ↓'
  get('all-tags').textContent = allLabel + ' ↓'
  get('show-live').textContent = liveLabel
  get('show-all').textContent = allLabel
  get('show-live').onclick = () => {
    location.hash = select.value
  }
  get('show-all').onclick = () => {
    location.hash = 'tags'
  }
  get('tag-search').oninput = list
  get('clear-tags').onclick = () => {
    get('tag-search').value = ''
    list()
    get('tag-search').focus()
  }
  select.onchange = () => {
    show(select.value)
    history.replaceState(null, '', '#' + select.value)
  }
  function restore() {
    if (stage.open) stage.close()
    const tag = location.hash.slice(1)
    const all = tag === 'tags'
    const live = kit.catalog.elements[tag]?.binding
    get('show-live').setAttribute('aria-pressed', String(!all))
    get('show-all').setAttribute('aria-pressed', String(all))
    get('tag-list').hidden = !all
    get('live-panel').hidden = all
    if (live && select.value !== tag) show(tag)
    if (live || all || tag === 'reference') {
      get('reference').scrollIntoView()
      const focus = all ? get('tag-search') : select
      focus.focus({ preventScroll: true })
    }
  }
  list()
  show('pr-tabs')
  restore()
  addEventListener('hashchange', restore)
})()
