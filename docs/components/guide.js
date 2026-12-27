;(function () {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const label = (s) => s[0].toUpperCase() + s.slice(1).replaceAll('-', ' ')
  const root = 'https://cdn.jsdelivr.net/npm/playroom-theme@' + kit.version + '/dist/'
  const types = ['html', 'tailwind']
  const sizes = ['48', '56', '64', '72']
  let current,
    view = 'snippet',
    mode = 'html',
    shareTimer,
    watcher
  // The downloadable ZIP links its extra files in HTML, even after a local rebuild.
  const zipEntryCSS =
    '@import "tailwindcss" source(none);\n@import "playroom-theme";\n@source "./index.html";\n'
  const build = 'npm install\nnpm run build'
  try {
    if (localStorage.getItem('playroom.project') === 'tailwind') mode = 'tailwind'
  } catch {}
  $('version').textContent = 'v' + kit.version + ' ↗'
  function choices(el, items, active) {
    el.replaceChildren(...items.map((x) => new Option(label(x), x)))
    if (items.includes(active)) el.value = active
  }
  function link(id) {
    return '#' + id + (mode === 'tailwind' ? '?type=tailwind' : '')
  }
  function browse(open) {
    $('rail').classList.toggle('open', open)
    $('browse').setAttribute('aria-expanded', String(open))
  }
  function catalog() {
    const query = $('find').value.trim().toLowerCase().replace(/\s+/g, ' ')
    const terms = query.split(' ')
    const owner = kit.catalog.classes[query]?.guide
    const groups = new Map([['Best matches', []]])
    const exact = (id) => id === owner || library[id].title.toLowerCase() === query
    let count = 0
    for (const [id, entry] of Object.entries(library)) {
      const words = [id, entry.title, entry.group, 'pr-' + id, recipeIndex[id].terms]
        .join(' ')
        .toLowerCase()
      if (id !== owner && !terms.every((word) => words.includes(word))) continue
      const preferred = id === owner || (query && entry.title.toLowerCase().includes(query))
      const group = preferred ? 'Best matches' : entry.group
      if (!groups.has(group)) groups.set(group, [])
      groups.get(group).push(id)
      count++
    }
    $('hits').textContent = query
      ? count
        ? count + ' matching ' + (count === 1 ? 'entry' : 'entries')
        : 'No match. Try “button” or “pr-input”.'
      : ''
    const fragment = document.createDocumentFragment()
    for (const [name, ids] of groups) {
      if (!ids.length) continue
      const heading = document.createElement('h2')
      heading.textContent = name
      fragment.append(heading)
      ids.sort((a, b) => Number(exact(b)) - Number(exact(a)) ||
        library[a].title.localeCompare(library[b].title))
      for (const id of ids) {
        const a = document.createElement('a')
        a.href = link(id)
        a.textContent = library[id].title
        if (current.id === id) a.setAttribute('aria-current', 'page')
        fragment.append(a)
      }
    }
    $('catalog').replaceChildren(fragment)
  }
  $('find').oninput = () => {
    browse(true)
    catalog()
  }
  $('find').onfocus = () => browse(true)
  $('find').onkeydown = (e) => {
    if (e.key === 'Escape') browse(false)
    if (e.key === 'Enter') $('catalog').querySelector('a')?.click()
  }
  $('browse').onclick = () => browse(!$('rail').classList.contains('open'))
  $('catalog').onclick = (e) => {
    if (e.target.closest('a') && !e.metaKey && !e.ctrlKey) {
      browse(false)
      $('find').value = ''
      if (e.target.closest('a').hash === location.hash) catalog()
      $('content').focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }
  $('skip').onclick = (e) => {
    e.preventDefault()
    $('content').focus()
  }
  function page(base, preview = false) {
    const { entry, files, html, palette } = current
    const css = files
      .filter((f) => f.endsWith('.css'))
      .map((f) => `<link rel="stylesheet" href="${base + f}">`)
    const js = files
      .filter((f) => f.endsWith('.js'))
      .map((f) => `<script src="${base + f}"></script>`)
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${entry.title} · Playroom</title>
${css.join('\n')}
<style>
  body { margin: 0; color: var(--pr-ink); font: 1rem/1.5 var(--pr-body);${
    preview ? '' : ' background: var(--pr-canvas);'
  } }
  main { max-width: 40rem; padding: 1rem; margin: auto; }
  main > :only-child { margin-inline: auto; }
  main > button:only-child { display: block; }
  ${preview && $('still').checked ? '[data-motion] { animation: none !important; }' : ''}
</style>
${js.join('\n')}
</head>
<body data-playroom="${palette}">
<main>
${html}
</main>
</body>
</html>`
  }
  // The iframe uses the actual page markup and exact dependency list. Only the base path differs.
  const frame = $('example')
  frame.onload = () => {
    const doc = frame.contentDocument
    if (!doc?.querySelector('main')) return
    watcher?.disconnect()
    watcher = new ResizeObserver(() => {
      const h = doc.querySelector('main').getBoundingClientRect().height
      frame.style.height = Math.max(118, Math.ceil(h + 6)) + 'px'
    })
    watcher.observe(doc.querySelector('main'))
    // A modal is centered in its browsing context, so reserve space to open it.
    if (doc.querySelector('dialog'))
      frame.style.minHeight = doc.querySelector('.pr-viewer') ? '31rem' : '17rem'
    else frame.style.minHeight = ''
  }
  function source() {
    const tw = mode === 'tailwind'
    if (!tw && view === 'css') view = 'snippet'
    for (const b of document.querySelectorAll('[data-type]'))
      b.setAttribute('aria-pressed', String(b.dataset.type === mode))
    for (const b of document.querySelectorAll('[data-code]')) {
      b.hidden = !tw && b.dataset.code === 'css'
      b.setAttribute('aria-pressed', String(view === b.dataset.code))
    }
    $('instructions').textContent = tw
      ? 'CSS entry includes Tailwind and the styles for this example. For an existing Tailwind entry, use Copy imports above. The ZIP links optional files separately.'
      : 'The full page loads versioned files from jsDelivr. For offline use, extract the ZIP and open index.html.'
    $('copy').textContent =
      view === 'snippet' ? 'Copy snippet' : view === 'css' ? 'Copy CSS' : 'Copy full page'
    $('starter').textContent = tw ? 'Download Tailwind ZIP ↓' : 'Download HTML ZIP ↓'
    $('startHelp').textContent = tw
      ? 'Extract the ZIP and open index.html. To rebuild after editing, run npm install and then npm run build inside the extracted folder.'
      : 'Extract the ZIP and open index.html. Edit that file to change the options. Keep dist/ and fonts/ together.'
    $('save').textContent = tw ? 'Tailwind ZIP ↓' : 'HTML ZIP ↓'
    $('output').textContent =
      view === 'snippet'
        ? `<section data-playroom="${current.palette}">\n${current.html}\n</section>`
        : view === 'css'
        ? '@import "tailwindcss";\n' + PlayroomImports.css(current.files)
        : page(tw ? 'dist/' : root)
    $('output').parentElement.scrollTop = 0
    $('codeTitle').textContent = tw ? 'Use with Tailwind 4' : 'Use in plain HTML'
  }
  const encode = (text) => new TextEncoder().encode(text)
  $('starter').onclick = $('save').onclick = () => {
    const files = { 'index.html': encode(page('dist/')) }
    const required = current.files.map((f) => 'dist/' + f)
    for (const [file, bytes] of Object.entries(kit.files)) {
      if (required.includes(file) || file.startsWith('fonts/') || file.includes('LICENSE'))
        files[file] = Uint8Array.from(atob(bytes), (ch) => ch.charCodeAt(0))
    }
    if (mode === 'tailwind') {
      files['input.css'] = encode(zipEntryCSS)
      files['package.json'] = encode(
        JSON.stringify(
          {
            name: 'playroom-starter',
            private: true,
            scripts: { build: 'tailwindcss -i input.css -o dist/playroom.css --minify' },
            dependencies: {
              'playroom-theme': kit.version,
              tailwindcss: '^4.1.0',
              '@tailwindcss/cli': '^4.1.0',
            },
          },
          null,
          2
        )
      )
    }
    files['README.txt'] = encode(
      'Open index.html in your browser. Keep fonts/ beside dist/.\n' +
        (mode === 'tailwind'
          ? 'To rebuild after editing, run these commands in this folder.\n' + build + '\n'
          : '') +
        'Replace sample content, links and illustrations with your own. The MIT license covers code. See https://github.com/dills122/playroom/blob/main/ASSETS.md for asset terms.\n'
    )
    downloadZip(files, 'playroom-' + current.id + '-' + mode + '.zip')
  }
  function update(reset = false) {
    const { entry, files } = current
    const opts = new URLSearchParams()
    const size = $('size').value,
      style = $('variant').value,
      palette = $('palette').value
    if (style) opts.set('style', style)
    if (palette !== 'shelf') opts.set('palette', palette)
    opts.set('type', mode)
    if (current.id === 'orb') opts.set('size', size)
    if ($('still').checked) opts.set('still', '1')
    current.hash = '#' + current.id + (opts.size ? '?' + opts : '')
    current.palette = palette
    current.html = recipeCode(entry, style, { size }).replace(
      /href="#(tokens|controls|layouts|components|setup)"/g,
      'href="https://dills122.github.io/playroom/#$1"'
    )
    frame.title = entry.title + ' preview'
    const preview = page('../../dist/', true)
    if (reset || frame.srcdoc !== preview) frame.srcdoc = preview
    $('canvas').dataset.playroom = palette
    $('editRoute').href =
      '../research/layout-lab/index.html' + (current.id === 'orb' ? '#orb?' + opts : '')
    $('needed').replaceChildren()
    $('copyImports').textContent =
      mode === 'tailwind' ? 'Copy CSS imports' : 'Copy stylesheet links'
    for (const [title, ext] of [
      ['Styles', '.css'],
      ['Scripts', '.js'],
    ]) {
      const p = document.createElement('p'),
        b = document.createElement('b')
      b.textContent = title + ' '
      p.append(b)
      for (const file of files.filter((f) => f.endsWith(ext))) {
        const c = document.createElement('code')
        c.textContent =
          mode === 'tailwind' && ext === '.css'
            ? file === 'playroom.css'
              ? 'playroom-theme'
              : 'playroom-theme/' + file
            : 'dist/' + file
        p.append(c, ' ')
      }
      if (!p.querySelector('code')) p.append(entry.bind ? 'Inline in snippet' : 'None required')
      $('needed').append(p)
    }
    source()
  }
  function commit(reset = false) {
    update(reset === true)
    if (location.hash !== current.hash) history.pushState(null, '', current.hash)
  }
  function open() {
    const [name, params] = location.hash.slice(1).split('?')
    const opts = new URLSearchParams(params)
    const setup = name === 'get-started'
    const id = setup ? 'get-started' : Object.hasOwn(library, name) ? name : 'select'
    const key = setup ? 'select' : id
    const entry = library[key]
    current = { id, entry, files: recipeFiles(key, entry) }
    if (types.includes(opts.get('type'))) mode = opts.get('type')
    $('title').textContent = setup ? 'Get started' : entry.title
    document.title = $('title').textContent + ' · Playroom'
    $('group').textContent = setup
      ? 'Playroom ' + kit.version
      : entry.group +
        '  /  ' +
        (entry.group === 'Art direction'
          ? 'Playroom.direction'
          : id === 'select'
          ? 'pr-input'
          : id === 'reactions'
          ? 'data-reaction'
          : ['radio', 'question', 'atlas'].includes(id)
          ? { radio: 'pr-choice', question: 'question.js', atlas: 'atlas.js' }[id]
          : 'pr-' + id)
    $('usage').textContent = setup
      ? 'Build your first form with Playroom. Use the prebuilt styles or compile your own with Tailwind CSS 4.1 and up.'
      : entry.use
    $('setup').hidden = !setup
    $('install').hidden = setup
    $('componentLink').toggleAttribute('aria-current', !setup)
    $('startLink').toggleAttribute('aria-current', setup)
    $(setup ? 'startLink' : 'componentLink').setAttribute('aria-current', 'page')
    $('check').textContent = entry.check
    $('tip').textContent = entry.tip || entry.check
    $('styles').hidden = !entry.variants
    choices($('variant'), entry.variants || [], opts.get('style'))
    choices($('palette'), PlayroomTheme.presets, opts.get('palette'))
    choices($('size'), sizes, opts.get('size'))
    const placement = entry.group === 'Art direction'
    $('sizes').hidden = id !== 'orb'
    $('lab').hidden = id !== 'orb' && !placement
    $('editRoute').textContent = placement ? 'Open Layout Lab ›' : 'Edit route in Lab ›'
    $('lab').querySelector('span').textContent = placement
      ? 'Choose a starter to try these controls on your own artwork.'
      : 'Move the stops, test widths and export a layout.'
    $('stillField').hidden = id !== 'object'
    $('still').checked = id === 'object' && opts.get('still') === '1'
    view = setup ? 'page' : 'snippet'
    $('output').parentElement.classList.remove('full')
    $('expand').setAttribute('aria-expanded', 'false')
    $('expand').textContent = 'Expand code'
    update(true)
    catalog()
    const active = $('catalog').querySelector('[aria-current]')
    if (active && matchMedia('(min-width:48.01rem)').matches) {
      const nav = $('results')
      if (
        active.offsetTop < nav.scrollTop ||
        active.offsetTop + active.offsetHeight > nav.scrollTop + nav.clientHeight
      )
        nav.scrollTop = active.offsetTop - nav.clientHeight / 2
    }
    const sites = recipeIndex[key].sites
    $('examples').replaceChildren()
    for (const demo of demos.filter((d) => sites.includes(d.id)).slice(0, 4)) {
      const a = document.createElement('a'),
        img = new Image()
      a.href = '../../gallery/index.html#' + demo.id
      img.src = '../../gallery/previews/' + demo.id + '.webp'
      img.alt = ''
      a.append(img, demo.name)
      $('examples').append(a)
    }
    $('related').hidden = !sites.length
    const mapped = componentsByDemo[key]
    $('more').href = '../../gallery/index.html' + (mapped ? '#?component=' + key : '')
    $('more').textContent = mapped
      ? 'Browse all ' + sites.length + ' related sites ›'
      : 'Browse all examples ›'
  }
  for (const id of ['variant', 'palette', 'size', 'still']) $(id).onchange = commit
  for (const b of document.querySelectorAll('[data-type]'))
    b.onclick = () => {
      mode = b.dataset.type
      try {
        localStorage.setItem('playroom.project', mode)
      } catch {}
      commit()
      catalog()
    }
  for (const b of document.querySelectorAll('[data-code]'))
    b.onclick = () => {
      view = b.dataset.code
      source()
    }
  $('restart').onclick = () => {
    for (const id of ['variant', 'palette', 'size']) $(id).selectedIndex = 0
    $('still').checked = false
    commit(true)
  }
  $('expand').onclick = () => {
    const full = $('output').parentElement.classList.toggle('full')
    $('expand').setAttribute('aria-expanded', String(full))
    $('expand').textContent = full ? 'Collapse code' : 'Expand code'
  }
  async function copy(value) {
    try {
      await navigator.clipboard.writeText(value)
      $('toast').textContent = 'Copied!'
      clearTimeout(shareTimer)
      shareTimer = setTimeout(() => ($('toast').textContent = ''), 1900)
    } catch {
      const textarea = $('manual').querySelector('textarea')
      textarea.value = value
      $('manual').showModal()
      textarea.select()
    }
  }
  $('copy').onclick = () => copy($('output').textContent)
  $('copyImports').onclick = () =>
    copy(
      mode === 'tailwind'
        ? PlayroomImports.css(current.files)
        : current.files
            .filter((f) => f.endsWith('.css'))
            .map((f) => '<link rel="stylesheet" href="' + root + f + '">')
            .join('\n')
    )
  $('copyFound').onclick = () => copy($('foundCSS').textContent)
  $('markup').oninput = () => {
    const result = PlayroomImports.inspect($('markup').value, kit.catalog)
    $('foundCSS').textContent = result.imports
    $('foundCSS').parentElement.hidden = !result.imports
    $('copyFound').disabled = !result.imports
    const matches = result.classes.map((name) => {
      const { style } = kit.catalog.classes[name]
      return style === 'playroom.css' ? name : name + ' (' + style + ')'
    })
    $('found').textContent = [
      matches.length ? 'Matched ' + matches.join(', ') + '.' : 'No Playroom classes found.',
      result.unknown.length
        ? 'Unrecognized classes include ' + result.unknown.join(', ') + '.'
        : '',
    ].join(' ')
  }
  $('share').onclick = () => copy(location.href.split('#')[0] + current.hash)
  addEventListener('hashchange', () => {
    open()
    window.scrollTo(0, 0)
  })
  open()
})()
