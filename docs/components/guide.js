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
  guideDirectory.render(link)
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
    const input = $('find').value.trim().toLowerCase()
    const markup = input.includes('<') ? PlayroomImports.inspect(input, kit.catalog) : null
    const query = (markup?.elements[0] || markup?.classes[0] || input)
      .replace(/^\.(?=pr-)/, '')
      .replace(/^<(pr-[\w-]+)>?$/, '$1')
      .replace(/\s+/g, ' ')
    const terms = query.split(' ')
    const owner =
      kit.catalog.classes[query]?.guide ||
      kit.catalog.elements[query]?.guide ||
      new Map(
        Object.entries({
          linkcontrols: 'link-controls',
          'playroom.linkcontrols': 'link-controls',
          'link controls': 'link-controls',
          'connect controls': 'link-controls',
          'shared selection': 'link-controls',
          'search results': 'browse-results',
          'filter results': 'browse-results',
          'link components': 'link-controls',
          'pr-activate': 'connected',
          whenready: 'trail-guide',
          'playroom.whenready': 'trail-guide',
          'connect components': 'link-controls',
          'combine components': 'trail-guide',
          'browser back': 'trail-guide',
          connected: 'connected',
          sequence: 'sequence',
          picker: 'picker',
          'pair a picture with a menu': 'connected',
          'map and menu': 'connected',
          'day night': 'picker',
          'previous next': 'sequence',
          react: 'tabs',
          typescript: 'tabs',
          menu: 'command',
          error: 'errors',
          save: 'path',
          'full screen': 'fit-screen',
          blur: 'picture',
          font: 'prose',
          'game card': 'tile',
          input: 'input',
          grid: 'collection',
          star: 'favorite',
          icon: 'favorite',
          icons: 'favorite',
          'drag and drop': 'movable',
          'sliders': 'range',
          'header': 'section-title',
          'spacer': 'stack',
          'slider': 'range',
          'accessibility': 'directory',
          'carousel': 'viewer',
          'phone menu': 'nav',
          'label a picture': 'scene',
          'custom element': 'tabs',
          'error message': 'errors',
          confirm: 'dialog',
          delete: 'errors',
          scroll: 'sort-table',
          undo: 'toast',
          tooltip: 'callout',
          mobile: 'sidebar',
          footer: 'prose',
          empty: 'skeleton',
        })
      ).get(query)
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
    const destinations = guideDirectory.search(query)
    count += destinations.length
    $('hits').textContent = query
      ? count
        ? count + ' matching ' + (count === 1 ? 'entry' : 'entries')
        : 'No matches for “' + input.slice(0, 40) + '”. Check your spelling or browse the families.'
      : ''
    const fragment = document.createDocumentFragment()
    function shortcuts() {
      if (query && !count) destinations.push(['Index', 'Browse all components', '#'])
      if (!destinations.length) return
      const heading = document.createElement('h2')
      heading.textContent = 'On this site'
      fragment.append(heading)
      for (const [kind, title, url] of destinations) {
        const item = document.createElement('a')
        item.href = url
        const badge = document.createElement('small')
        badge.textContent = kind
        item.append(document.createTextNode(title), badge)
        fragment.append(item)
      }
    }
    // Keep exact titles and pasted class names ahead of broader site suggestions.
    const spec = kit.catalog.elements[query]
    const liveTag = spec?.binding && query !== 'pr-' + spec.guide && !input.startsWith('.')
    const preferRecipe = !liveTag && (owner || groups.get('Best matches').some((id) => exact(id)))
    if (!preferRecipe) shortcuts()
    for (const [name, ids] of groups) {
      if (!ids.length) continue
      const heading = document.createElement('h2')
      heading.textContent = name
      fragment.append(heading)
      ids.sort(
        (a, b) =>
          Number(exact(b)) - Number(exact(a)) || library[a].title.localeCompare(library[b].title)
      )
      for (const id of ids) {
        const a = document.createElement('a')
        a.href = link(id)
        a.textContent = library[id].title
        if (current.id === id) a.setAttribute('aria-current', 'page')
        fragment.append(a)
      }
    }
    if (preferRecipe) shortcuts()
    $('catalog').replaceChildren(fragment)
    $('results').scrollTop = 0
  }
  $('find').oninput = () => {
    browse(true)
    catalog()
  }
  $('find').onfocus = () => browse(true)
  $('find').onkeydown = (e) => {
    if (e.key === 'Escape') {
      $('find').value = ''
      catalog()
      browse(false)
    }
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
  $('toExample').onclick = (e) => {
    e.preventDefault()
    browse(false)
    const target = current.id ? $('example') : $('content')
    target.scrollIntoView({ block: current.id ? 'center' : 'start' })
    target.focus({ preventScroll: true })
  }
  $('skip').onclick = (e) => {
    e.preventDefault()
    $('content').focus()
  }
  // Preserve literal whitespace inside embedded scripts and text controls.
  function indent(markup, spaces) {
    const pad = ' '.repeat(spaces)
    return (
      pad +
      markup.replace(/<(script|textarea|pre)\b[^>]*>[\s\S]*?<\/\1>|\n/gi, (part) =>
        part === '\n' ? '\n' + pad : part
      )
    )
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
${indent(css.join('\n'), 4)}
    <style>
      body { margin: 0; color: var(--pr-ink); font: 1rem/1.5 var(--pr-body);${
        preview ? '' : ' background: var(--pr-canvas);'
      } }
      main { max-width: 40rem; padding: 1rem; margin: auto; }
      main > :only-child { margin-inline: auto; }
      main > button:only-child { display: block; }${preview && $('still').checked ? '\n      [data-motion] { animation: none !important; }' : ''}
    </style>${js.length ? '\n' + indent(js.join('\n'), 4) : ''}
  </head>
  <body data-playroom="${palette}">
    <main>
${indent(html, 6)}
    </main>
  </body>
</html>`
  }
  // The iframe uses the actual page markup and exact dependency list. Only the base path differs.
  const frame = $('example')
  frame.onload = () => {
    const doc = frame.contentDocument
    if (!doc?.querySelector('main')) return
    if (current.id === 'trail-guide' && current.stop) {
      frame.contentWindow.location.replace('about:srcdoc#trail/' + current.stop)
      current.stop = ''
    }
    if (current.id === 'link-controls') {
      // Show the actual keys, not the positions of the controls.
      const read = () => {
        const key = doc.querySelector('#stations [aria-pressed=true]')?.dataset.key
        const value = doc.querySelector('#channels')?.value
        $('buttonKey').textContent = 'data-key="' + key + '"'
        $('optionKey').textContent = 'value="' + value + '"'
        $('sharedKey').textContent = key === value ? 'station = "' + key + '"' : 'Waiting for a match'
      }
      doc.addEventListener('pr-update', read)
      doc.addEventListener('change', read)
      read()
    }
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
    const authored = current.files.includes('elements.js') && current.html.includes('<pr-')
    const split = tw && authored && current.entry.bind
    const element = view === 'element' ? toolsForGuide.element(current, root) : ''
    const hasModule = current.files.some((f) => f.endsWith('.js')) || current.entry.bind
    const hasElement =
      authored || kit.catalog.elements['pr-' + (current.id === 'get-started' ? 'select' : current.id)]
    if (
      (!tw && view === 'css') ||
      (view === 'module' && (!tw || !hasModule)) ||
      (view === 'element' && !element)
    )
      view = 'snippet'
    for (const b of document.querySelectorAll('[data-type]'))
      b.setAttribute('aria-pressed', String(b.dataset.type === mode))
    for (const b of document.querySelectorAll('[data-code]')) {
      b.hidden =
        (!tw && b.dataset.code === 'css') ||
        (b.dataset.code === 'module' && (!tw || !hasModule)) ||
        (b.dataset.code === 'element' && (!hasElement || !toolsForGuide.element(current, root)))
      b.setAttribute('aria-pressed', String(view === b.dataset.code))
    }
    $('instructions').textContent =
      view === 'css' ? 'Paste these npm imports in your Tailwind CSS entry file.' :
      view === 'page' ? (tw
        ? 'Use this as index.html with the dist/ and fonts/ folders from the Tailwind ZIP.'
        : 'Save as index.html. Styles and scripts load from jsDelivr. For offline use, download the HTML ZIP.') :
      split ? 'Paste this markup in your page. Copy CSS entry and JS module into your project, then load the module after the markup.' :
      authored ? 'Paste this snippet into the body. Use Copy head tags below to load its styles and script, or download the HTML ZIP for an offline page.' :
      'Paste into your HTML. Load the required files listed below before using the example.'
    $('copy').textContent =
      view === 'snippet' ? (split ? 'Copy markup' : 'Copy snippet') : view === 'css' ? 'Copy CSS' : 'Copy full page'
    $('starter').textContent = tw ? 'Download Tailwind ZIP ↓' : 'Download HTML ZIP ↓'
    $('startHelp').textContent = tw
      ? 'Extract the ZIP and open index.html. To rebuild after editing, run npm install and then npm run build inside the extracted folder.'
      : 'Extract the ZIP and open index.html. Edit that file to change the options. Keep dist/ and fonts/ together.'
    $('save').textContent = tw ? 'Tailwind ZIP ↓' : 'HTML ZIP ↓'
    $('downloadExample').textContent = tw ? 'Download Tailwind ZIP ↓' : 'Download HTML ZIP ↓'
    $('output').parentElement.dataset.snippet =
      view === 'css' ? 'css' : view === 'module' ? 'javascript' : 'html'
    $('output').textContent =
      view === 'snippet'
        ? `<section data-playroom="${current.palette}">\n${indent(split ? current.entry.render($('variant').value) : current.html, 2)}\n</section>`
        : view === 'css'
          ? '@import "tailwindcss";\n' + PlayroomImports.css(current.files)
          : page(tw ? 'dist/' : root)
    if (view === 'module' || view === 'element') {
      const module = view === 'module'
      $('output').textContent = module
        ? toolsForGuide.modules(current.files, current.entry.bind, current.html)
        : element
      $('instructions').textContent = module
        ? split ? 'Use this module with the markup and CSS entry. It registers just the elements in the example.'
        : 'Import from the npm package in your JavaScript entry. Use the snippet without its inline script and run this module after the HTML loads.'
        : 'Paste into HTML. This standalone example includes styles and registration from jsDelivr. Keep the native controls inside the tags.'
      $('copy').textContent = module ? 'Copy module' : 'Copy component'
    }
    for (const a of $('buildPath').querySelectorAll('a')) a.href = link(a.dataset.step)
    if ($('markup').value) $('markup').oninput()
    $('output').parentElement.scrollTop = 0
    $('codeTitle').textContent = split && view === 'snippet' ? 'HTML markup · npm' : view === 'element' ? 'Web Component · CDN HTML'
      : view === 'module' ? 'JavaScript module · npm'
      : view === 'css' ? 'Tailwind CSS · npm'
      : view === 'page' ? (tw ? 'Full page · local files' : 'Full page · CDN')
      : 'HTML snippet'
    $('quickCopy').textContent = $('copy').textContent
  }
  const encode = (text) => new TextEncoder().encode(text)
  $('downloadExample').onclick = $('starter').onclick = $('save').onclick = () => {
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
    if (view !== (current.id === 'get-started' ? 'page' : 'snippet')) opts.set('code', view)
    current.hash = '#' + current.id + (opts.size ? '?' + opts : '')
    current.palette = palette
    current.html = recipeCode(entry, style, { size }).replace(
      /href="#(tokens|controls|layouts|components|setup)"/g,
      'href="https://dills122.github.io/playroom/#$1"'
    )
    frame.title = entry.title + ' preview'
    const preview = page('../../dist/', true)
    if (!reset && current.id === 'trail-guide' && frame.srcdoc !== preview)
      current.stop = frame.contentWindow.location.hash.split('#trail/')[1]
    if (reset || frame.srcdoc !== preview) frame.srcdoc = preview
    $('canvas').dataset.playroom = palette
    $('editRoute').href = current.id === 'connected' ? '../research/layout-lab/targets.html' :
      '../research/layout-lab/index.html' + (current.id === 'orb' ? '#orb?' + opts : '')
    $('needed').replaceChildren()
    $('copyImports').textContent = mode === 'tailwind' ? 'Copy CSS imports' :
      files.includes('elements.js') ? 'Copy head tags' : 'Copy stylesheet links'
    for (const [title, ext] of [
      ['Styles', '.css'],
      ['Scripts', '.js'],
    ]) {
      const p = document.createElement('p'),
        b = document.createElement('b')
      b.textContent = title + ' '
      p.append(b)
      if (ext === '.js' && mode === 'tailwind' && files.includes('elements.js')) {
        p.append('See JS module for imports from playroom-theme/elements' +
          (files.includes('links.js') ? ' and playroom-theme/links' : ''))
        $('needed').append(p)
        continue
      }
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
    const [requested, params] = location.hash.slice(1).split('?')
    const name = kit.catalog.elements[requested]?.guide || requested
    const opts = new URLSearchParams(params)
    const setup = name === 'get-started'
    const id = setup || Object.hasOwn(library, name) ? name : ''
    $('directory').hidden = !!id
    $('detail').hidden = !id
    $('toExample').textContent = id ? 'Go to current example' : 'Go to component families'
    for (const [item, active] of [['componentLink', !setup], ['startLink', setup]]) {
      if (active) $(item).setAttribute('aria-current', 'page')
      else $(item).removeAttribute('aria-current')
    }
    browse(false)
    $('find').value = ''
    if (!id) {
      watcher?.disconnect()
      frame.removeAttribute('srcdoc')
      current = { id }
      document.title = 'Components · Playroom'
      $('missing').hidden = !name
      if (name) {
        try { $('find').value = decodeURIComponent(name) } catch { $('find').value = name }
        $('missing').textContent = 'No guide called “' + $('find').value.slice(0, 80) + '”. Try a search or choose a family below.'
      }
      catalog()
      return
    }
    const key = setup ? 'select' : id
    const entry = library[key]
    current = { id, entry, files: recipeFiles(key, entry) }
    const stop = opts.get('stop')
    if (id === 'trail-guide' && /^[a-z][\w-]{0,63}\/(day|night)$/.test(stop)) current.stop = stop
    $('downloadExample').hidden = !['link-controls', 'trail-guide', 'browse-results'].includes(id)
    if (types.includes(opts.get('type'))) mode = opts.get('type')
    $('title').textContent = setup ? 'Get started' : entry.title
    document.title = $('title').textContent + ' · Playroom'
    $('group').textContent = setup
      ? 'Playroom ' + kit.version
      : id === 'link-controls' ? 'Build with Playroom  /  linkControls'
      : ['trail-guide', 'browse-results'].includes(id) ? 'Worked example  /  Three Web Components'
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
    $('check').textContent = entry.check
    $('wiring').hidden = id !== 'link-controls'
    $('tip').textContent = entry.tip || entry.check
    $('styles').hidden = !entry.variants
    choices($('variant'), entry.variants || [], opts.get('style'))
    choices($('palette'), PlayroomTheme.presets, opts.get('palette'))
    choices($('size'), sizes, opts.get('size'))
    const placement = entry.group === 'Art direction'
    $('sizes').hidden = id !== 'orb'
    $('lab').hidden = id !== 'orb' && id !== 'connected' && !placement
    $('editRoute').textContent = id === 'connected' ? 'Compare targets ›' : placement ? 'Open Layout Lab ›' : 'Edit route in Lab ›'
    $('lab').querySelector('span').textContent = id === 'connected'
      ? 'See how six real sites handle narrow screens and keyboard focus.' : placement
      ? 'Choose a starter to try these controls on your own artwork.'
      : 'Move the stops, test widths and export a layout.'
    $('stillField').hidden = id !== 'object'
    $('still').checked = id === 'object' && opts.get('still') === '1'
    view = ['snippet', 'css', 'module', 'element', 'page'].includes(opts.get('code'))
      ? opts.get('code')
      : setup
        ? 'page'
        : 'snippet'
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
    const choicesPath = ['link-controls', 'picker', 'select', 'tabs', 'connected', 'sequence', 'trail-guide']
    const resultsPath = ['browse-results', 'catalog', 'sequence', 'drawer']
    const route = [...new Set([
      ...(choicesPath.includes(id) ? choicesPath : []),
      ...(resultsPath.includes(id) ? resultsPath : []),
      ...(['link-controls','trail-guide'].includes(id) ? ['browse-results'] : []),
      ...(id === 'browse-results' ? ['link-controls'] : []),
    ])]
    const steps = $('buildPath')
    steps.hidden = !route.length
    steps.replaceChildren()
    if (!steps.hidden) {
      const heading = document.createElement('strong')
      heading.textContent = 'Use together'
      steps.append(heading)
      for (const step of route) {
        const a = document.createElement('a')
        a.dataset.step = step
        a.href = link(step)
        a.textContent = step === 'sequence' ? 'Previous / Next' : library[step].title
        if (step === id) a.setAttribute('aria-current', 'page')
        steps.append(a)
      }
    }
    // Show sites that really use all three parts, without labeling them as trail guides.
    const sites = id === 'trail-guide'
      ? recipeIndex.connected.sites.filter(site =>
          recipeIndex.picker.sites.includes(site) && recipeIndex.sequence.sites.includes(site))
      : recipeIndex[key].sites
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
    $('related').querySelector('h2').textContent = id === 'trail-guide'
      ? 'Sites that use all three controls' : 'In real sites'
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
      update()
      history.replaceState(null, '', current.hash)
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
  $('quickCopy').onclick = $('copy').onclick = () => copy($('output').textContent)
  $('showCode').onclick = () => {
    $('codeTitle').focus({ preventScroll: true })
    $('codeTitle').scrollIntoView({ block: 'start' })
  }
  $('copyImports').onclick = () =>
    copy(
      mode === 'tailwind'
        ? PlayroomImports.css(current.files)
        : current.files
            .filter((f) => f.endsWith('.css') || f === 'elements.js' || f === 'links.js')
            .map((f) => f.endsWith('.js') ? '<script defer src="' + root + f + '"></script>' :
              '<link rel="stylesheet" href="' + root + f + '">')
            .join('\n')
    )
  $('copyRegistration').onclick = () => copy($('foundJS').textContent)
  $('copyFound').onclick = () => copy($('foundCSS').textContent)
  $('markup').oninput = () => {
    const result = PlayroomImports.inspect($('markup').value, kit.catalog)
    const tw = mode === 'tailwind'
    const linked = /\bPlayroom\.linkControls\s*\(/.test($('markup').value)
    $('copyFound').textContent = tw ? 'Copy matched imports' : 'Copy matched links'
    $('foundCSS').parentElement.dataset.snippet = tw ? 'css' : 'html'
    $('foundCSS').textContent = tw
      ? result.imports
      : [
          ...result.styles.map((f) => '<link rel="stylesheet" href="' + root + f + '">'),
          ...(result.elements.length
            ? ['<script defer src="' + root + 'elements.js"></script>']
            : []),
          ...(linked ? ['<script defer src="' + root + 'links.js"></script>'] : []),
        ].join('\n')
    $('foundJS').textContent = tw ? (linked
      ? "import * as Playroom from 'playroom-theme/links'\n" : '') + PlayroomImports.registration(result.elements) : ''
    $('registration').hidden = !$('foundJS').textContent
    $('foundCSS').parentElement.hidden = !result.imports
    $('copyFound').disabled = !result.imports
    const matches = result.classes.map((name) => {
      const { style } = kit.catalog.classes[name] || kit.catalog.elements[name]
      return style === 'playroom.css' ? name : name + ' (' + style + ')'
    })
    $('found').textContent = [
      matches.length ? 'Matched ' + matches.join(', ') + '.' : 'No Playroom classes found.',
      tw && result.elements.length
        ? 'Copy CSS imports and register the tags below.'
        : '',
      result.unknown.length
        ? 'Unrecognized classes include ' + result.unknown.join(', ') + '.'
        : '',
    ].join(' ')
  }
  $('share').onclick = () => {
    const link = location.href.split('#')[0] + current.hash
    const route = current.id === 'trail-guide' && frame.contentWindow.location.hash.match(/^#trail\/(.+)$/)
    copy(route ? link + '&stop=' + encodeURIComponent(route[1]) : link)
  }
  addEventListener('hashchange', () => {
    open()
    window.scrollTo(0, 0)
    focusTool()
  })
  function focusTool() {
    const show = new URLSearchParams(location.hash.split('?')[1]).get('show')
    if (current.id && ['finder', 'dictionary'].includes(show)) {
      $(show).open = true
      $(show).querySelector('input,textarea').focus()
      $(show).scrollIntoView({ block: 'center' })
    }
  }
  open()
  focusTool()
})()
