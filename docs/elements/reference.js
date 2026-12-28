// Index every registered tag, including helpers that share a component page.
;(() => {
  const get = (id) => document.getElementById(id)
  const select = get('sample-tag')
  const tags = Object.entries(kit.catalog.elements)
  const guide = (spec) => '../components/index.html#' + spec.guide
  function show(tag) {
    const spec = kit.catalog.elements[tag]
    if (!spec?.binding) return
    select.value = tag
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
    get('sample-live').srcdoc =
      '<!doctype html><html lang="en"><title>Try ' +
      tag +
      '</title><style>body{padding:1rem}</style>' +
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
      if (spec.binding)
        a.onclick = () => {
          show(tag)
          select.focus()
        }
      tr.insertCell().append(a)
      for (const field of fields) tr.insertCell().textContent = field
    }
  }
  for (const [tag, spec] of tags) if (spec.binding) select.add(new Option(tag, tag))
  get('tag-search').oninput = list
  select.onchange = () => {
    show(select.value)
    history.replaceState(null, '', '#' + select.value)
  }
  function restore() {
    const tag = location.hash.slice(1)
    if (kit.catalog.elements[tag]?.binding) {
      show(tag)
      get('reference').scrollIntoView()
    }
  }
  list()
  show('pr-tabs')
  restore()
  addEventListener('hashchange', restore)
})()
