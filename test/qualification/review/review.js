// Read-only presentation. Load local JSON as a classic script so the report also opens from disk.
const evidence = window.playroomEvidence
const { jobs, tags } = evidence
const $ = (id) => document.getElementById(id)
const status = (key) => jobs.find((j) => j.key === key)?.status
const passed = jobs.filter((job) => job.status === 'passed')
const rows = (key) => passed.find((j) => j.key === key)?.rows || []
const all = passed.flatMap((j) => j.rows.map((row) => ({ ...row, key: j.key, phase: j.phase })))
const prefix = evidence.run + '/'
const phases = {
  docs: 'Executable docs',
  behavior: 'Behavior',
  visual: 'Visuals and accessibility',
  release: 'Release qualification',
}
const esc = (text) =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const link = (href, label, style = '') =>
  '<a href="' + esc(href) + '" class="' + style + '">' + esc(label) + '</a>'
const badge = (label, type = '') => '<span class="tag ' + type + '">' + esc(label) + '</span>'
const shot = (r) =>
  r.image
    ? '<a href="' +
      esc(prefix + r.image) +
      '"><img src="' +
      esc(prefix + r.image) +
      '" alt="' +
      esc(r.title) +
      ' · Open full image"></a>'
    : ''
const pages = rows('docs')
const screenshots = rows('visual').filter((r) => r.image)
const openManual = link('manual/index.html', 'Manual review', 'pr-button')
const titles = {
  overview: 'Overview',
  components: 'Component evidence',
  recipes: 'Standalone recipes',
  visuals: 'Visual checks',
  sites: 'Test sites',
}
const counts = (jobs) => jobs.filter((j) => j.status === 'passed').length + ' / ' + jobs.length
const browsers = (r) => r.engines.map((s) => s[0].toUpperCase() + s.slice(1)).join(' · ')
const components = (row) => row.components.filter((c) => tags.some((t) => t.tag === c))
const related = (row) =>
  '<div class="tags">' +
  components(row)
    .map((tag) => link('#components/' + tag, tag))
    .join('') +
  '</div>'
function textRow(r) {
  return (
    '<h4>' +
    esc(r.title) +
    '</h4><p>' +
    esc(r.detail) +
    '</p><small>' +
    esc(browsers(r)) +
    '</small>'
  )
}
function summary(job) {
  const title = job.title + (job.ms ? ' · ' + Math.ceil(job.ms / 1000) + 's' : '')
  const details =
    job.key === 'docs'
      ? link('#recipes', 'Browse ' + pages.length + ' standalone pages')
      : job.key === 'visual'
      ? link('#visuals', 'Review visual checks')
      : job.key === 'sites'
      ? link('#sites', 'Open tested sites')
      : job.rows.map((r) => '<p>' + esc(r.detail) + '</p>').join('')
  return (
    '<div class="row"><details ' +
    (job.status === 'failed' ? 'open' : '') +
    '><summary>' +
    esc(title) +
    '</summary>' +
    (job.error ? '<pre>' + esc(job.error) + '</pre>' : details) +
    (job.ms
      ? '<div class="actions">' +
        link(prefix + job.key + '.txt', 'Run log') +
        (job.key.startsWith('tags-')
          ? ' ' + link(prefix + 'tags/' + job.key.slice(5) + '.json', 'Tag evidence')
          : '') +
        '</div>'
      : '') +
    '</details>' +
    badge(job.status, job.status) +
    '</div>'
  )
}
function overview() {
  const stats = [
    ['components', tags.length, 'Web Components'],
    ['recipes', pages.length, 'Recipe pages'],
    ['visuals', screenshots.length, 'Visual comparisons'],
    ['sites', rows('sites').length, 'Two-page builds'],
  ]
  const outcome =
    evidence.problem || jobs.some((job) => job.status === 'failed')
      ? 'Needs attention'
      : !evidence.finished
      ? 'Tests running'
      : evidence.mode === 'Quick'
      ? 'Quick checks passed'
      : 'Automated checks passed'
  $('heading').textContent = outcome
  const banner =
    '<div class="pr-panel paper"><div class="line"><div><h3>' +
    counts(jobs) +
    ' suites passed</h3><p>Screen reader, phone and printed output require separate manual evidence.</p></div>' +
    openManual +
    '</div></div>'
  const grid =
    '<div class="gridbox">' +
    Object.entries(phases)
      .map(([phase, label], i) => {
        const group = jobs.filter((j) => j.phase === phase)
        return (
          '<section class="pr-card paper"><div class="line"><h3>' +
          (i + 1) +
          '. ' +
          label +
          '</h3>' +
          badge(counts(group), group.every((j) => j.status === 'passed') ? 'passed' : '') +
          '</div><div class="rows">' +
          group.map(summary).join('') +
          '</div></section>'
        )
      })
      .join('') +
    '</div>'
  return (
    (evidence.problem ? '<pre>' + esc(evidence.problem) + '</pre>' : '') +
    banner +
    '<div class="stats">' +
    stats
      .map(
        ([href, n, label]) =>
          '<a class="pr-card" href="#' +
          href +
          '"><strong class="font-pr-display">' +
          n +
          '</strong>' +
          label +
          '</a>'
      )
      .join('') +
    '</div>' +
    grid +
    '<p>Behavior seed <code>' +
    esc(evidence.seed) +
    '</code>. Open any check for its scope and log. Totals describe this local run only.</p>'
  )
}
function catalogue(kind, initial) {
  const isTag = kind === 'components'
  const filters = isTag
    ? [
        ['', 'All components'],
        ['active', 'Interactive'],
        ['style', 'Styling'],
        ['visual', 'Has visual evidence'],
        ['site', 'Used by a new site'],
      ]
    : [
        ['', 'All recipes'],
        ['script', 'With interactive tags'],
        ['variant', 'Named variants'],
      ]
  $('body').innerHTML =
    '<p>' +
    (isTag
      ? 'Choose a Web Component to inspect the checks that included it. A lifecycle pass covers the shared fixture. Check the individual journeys for deeper interaction coverage.'
      : 'Full pages copied from the guide. The CDN prefix was replaced with the corresponding installed package files. These checks verify that pages render and load their dependencies.') +
    '</p>' +
    '<div class="tools pr-panel"><label>Search ' +
    (isTag ? 'components' : 'recipes') +
    '<input id="search" type="search" class="pr-input" placeholder="Try picker, dialog or pr-catalog"></label>' +
    '<label>Show<select id="filter" class="pr-input">' +
    filters.map(([id, title]) => '<option value="' + id + '">' + title + '</option>').join('') +
    '</select></label>' +
    '<button id="reset" class="pr-button" data-tone="paper">Reset</button></div><p id="total" role="status"></p><div id="results"></div>'
  $('search').value = initial
  const includes = (r, t) => r.components.includes(t.tag)
  const drill = (t) => {
    const checks = all.filter((r) => includes(r, t))
    const recipes = checks.filter((r) => r.key === 'docs')
    const deeper = checks.filter((r) => r.key !== 'docs' && !r.key.startsWith('tags-'))
    const basic = checks.filter((r) => r.key.startsWith('tags-')).length
    const pictures = checks.filter((r) => r.image)
    const lines = deeper
      .map(
        (r) =>
          '<div class="row"><div>' +
          textRow(r) +
          (r.url || r.image ? link(prefix + (r.url || r.image), 'Open evidence') : '') +
          '</div></div>'
      )
      .join('')
    return (
      '<details class="pr-card paper" ' +
      (initial === t.tag ? 'open' : '') +
      '><summary>' +
      esc(t.tag) +
      ' · ' +
      (t.active ? 'Interactive' : 'Styling') +
      '</summary>' +
      '<div class="coverage">' +
      [
        'Lifecycle ' + basic + '/3 engines',
        recipes.length + ' recipe pages',
        pictures.length + ' screenshots',
        deeper.length + ' other checks',
      ]
        .map((v) => badge(v))
        .join('') +
      '</div>' +
      '<p>The lifecycle test uses empty, text, incorrect and valid markup with both stylesheets in ' +
      (evidence.mode === 'Quick' ? 'Midnight' : evidence.presets.length + ' palettes') +
      '.</p>' +
      '<div class="actions">' +
      recipes.map((r) => link(prefix + r.url, r.title)).join('') +
      '</div>' +
      lines +
      (!lines ? '<p>No additional journey was recorded for this tag.</p>' : '') +
      '</details>'
    )
  }
  const show = () => {
    const term = $('search').value.trim().toLowerCase(),
      filter = $('filter').value
    const matches = isTag
      ? tags.filter(
          (t) =>
            t.tag.includes(term) &&
            (!filter ||
              {
                active: t.active,
                style: !t.active,
                visual: screenshots.some((r) => includes(r, t)),
                site: rows('sites').some((r) => includes(r, t)),
              }[filter])
        )
      : pages.filter(
          (r) =>
            [r.title, r.id, ...r.components].join(' ').toLowerCase().includes(term) &&
            (!filter ||
              (filter === 'script' ? tags.some((t) => t.active && includes(r, t)) : r.style))
        )
    $('total').textContent = matches.length + ' of ' + (isTag ? tags : pages).length
    $('results').innerHTML = matches.length
      ? matches
          .map((r) =>
            isTag
              ? drill(r)
              : '<div class="pr-card paper"><div class="line"><h3>' +
                link(prefix + r.url, r.title) +
                '</h3>' +
                badge('Loaded', 'passed') +
                '</div>' +
                related(r) +
                '</div>'
          )
          .join('')
      : '<p>No matches. Try Reset or use a shorter name.</p>'
  }
  $('search').oninput = show
  $('filter').onchange = show
  $('reset').onclick = () => {
    $('filter').value = ''
    $('search').value = ''
    show()
    $('search').focus()
  }
  show()
}
function gallery(name) {
  const test = name === 'visuals' ? 'visual' : 'sites'
  if (status(test) !== 'passed')
    return '<p>Evidence unavailable. ' + link('#overview', 'Inspect the run log') + '</p>'
  const caption =
    test === 'visual'
      ? 'Open a frame at full size. These Chromium captures are compared with the reviewed references. Keyboard, axe and accessibility tree checks are automated. Listening to a screen reader is a separate step.'
      : 'Try each two-page site built with the installed package. Use a fictional nickname in Inkbug Press because the name appears in the address.'
  return (
    '<p>' +
    caption +
    '</p><div class="gridbox">' +
    rows(test)
      .map(
        (r) =>
          '<article class="pr-card paper visual">' +
          shot(r) +
          textRow(r) +
          related(r) +
          (r.url ? link(prefix + r.url, 'Try ' + r.title, 'pr-button') : '') +
          '</article>'
      )
      .join('') +
    '</div>' +
    (test === 'sites'
      ? '<h3>Activity shelf</h3><div class="actions">' +
        [
          ['library', 'Lantern Library'],
          ['weather', 'Cloud Diary'],
          ['post', 'Postcard Club'],
        ]
          .map(([slug, name]) => link('../../examples/' + slug + '/index.html', name))
          .join('') +
        '</div>'
      : '')
  )
}
function render() {
  const [requested, part = ''] = location.hash.slice(1).split('/')
  const key = Object.hasOwn(titles, requested) ? requested : 'overview'
  $('heading').textContent = titles[key]
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === '#' + key) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  }
  if (key === 'components' || key === 'recipes') catalogue(key, part)
  else $('body').innerHTML = key === 'overview' ? overview() : gallery(key)
  document.title = titles[key] + ' · Playroom release checks'
}
$('stamp').textContent =
  'v' +
  evidence.version +
  ' · ' +
  evidence.mode +
  ' run · ' +
  new Date(evidence.started).toLocaleString()
if (evidence.archive)
  $('archive').innerHTML = link(prefix + evidence.archive, 'Download tested package')
if (evidence.sha256) $('fingerprint').textContent = 'SHA-256 ' + evidence.sha256.slice(0, 16) + '…'
window.addEventListener('hashchange', () => {
  render()
  window.scrollTo(0, 0)
  $('content').focus({ preventScroll: true })
})
render()
