// The two examples get exactly the same layout. Only their available width changes.
;(() => {
  const stops = [
    ['Pond', 'Watch for frogs', `<path fill="#70dcff" d="M7 33Q14 20 38 25T72 28Q79 38 62 45T23 48Q0 47 7 33Z"/>
      <path fill="none" stroke="white" d="M20 36h10m9 6h14m4-11h6"/>
      <path fill="#73c460" d="M49 27a10 5 0 1 1 1-4l-9 1Z"/>
      <path stroke="#497345" d="M18 29V13m6 16 3-11"/><path stroke="#91512b" stroke-width="5" d="M18 16v-6m9 10 1-5"/>`],
    ['Woods', 'Look for tracks', `<path fill="#a66d3c" d="M19 34h7v18h-7zm31-2h7v21h-7z"/>
      <path fill="#4ba581" d="M22 6 9 27h6L5 42h35L29 27h6Z"/>
      <path fill="#80cf68" d="M54 2 39 26h7L33 44h41L62 26h6Z"/>`],
    ['Camp', 'Take a break', `<path fill="#ff9947" d="M25 10h27l23 37H44Z"/>
      <path fill="#ffe174" d="M4 47 25 10l22 37Z"/>
      <path fill="#77445c" d="M17 47 25 25l9 22Z"/>
      <path d="M25 10V0l15 4-15 4" fill="#ef5650"/>`],
  ]
  const drawing = (size, art) =>
    `<svg viewBox="0 0 ${size}" aria-hidden="true" fill="none" stroke="#263c52" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`
  const map = drawing('300 108', `
    <rect width="300" height="108" fill="#a3e4ff" stroke="none"/>
    <circle cx="257" cy="23" r="14" fill="#ffe173" stroke="#e59936"/>
    <path fill="white" stroke="none" d="M25 22q0-9 11-8 9-19 23-1 16-2 16 9Z"/>
    <path fill="#72bf91" stroke="#478365" d="M-3 65Q70 3 159 44T303 27v84H-3Z"/>
    <path fill="#c1e886" stroke="#76af56" d="M-3 42Q48 68 137 47T303 62v49H-3Z"/>
    <path d="M52 80C77 37 105 95 147 56S190 98 248 83" stroke="#724c32" stroke-dasharray="4 7" stroke-width="4"/>
    <g transform="translate(8 33)">${stops[0][2]}</g>
    <g transform="translate(106 4)">${stops[1][2]}</g>
    <g transform="translate(212 37)">${stops[2][2]}</g>`)
  const trail = `  <article class="pr-card text-center">
    <strong class="font-pr-display">Trail map</strong>
    <!-- Your map here -->
    <p>2 miles · Easy</p>
  </article>`
  const list = `  <aside class="pr-card">
    <strong class="font-pr-display">Stops</strong>
    <ol>
${stops.map(([name], i) => '      <li>' + (i + 1) + '. ' + name + '</li>').join('\n')}
    </ol>
  </aside>`
  const cards = stops.map(([name, detail]) => `  <article class="pr-card text-center">
    <!-- ${name} illustration -->
    <strong class="font-pr-display">${name}</strong>
    <p>${detail}</p>
  </article>`)
  const layouts = {
    sidebar: {
      note: 'A sidebar keeps supporting details beside the map. On a phone, the stops move below it.',
      title: 'Sidebar',
      panels: [trail, list],
    },
    workspace: {
      note: 'Use a workspace when visitors start with the list. It sits left of the map on a wide page and above it on a phone.',
      title: 'Workspace',
      panels: [list, trail],
    },
    collection: {
      note: 'A grid gives every stop the same space. Three cards fit across the wide page, with one per row on a phone.',
      title: 'Collection grid',
      panels: cards,
    },
  }

  const buttons = document.querySelectorAll('[data-layout-example]')
  function show(button) {
    const key = button.dataset.layoutExample
    const { title, note, panels } = layouts[key]
    const html = `<div class="pr-${key}">\n${panels.join('\n')}\n</div>`
    for (const option of buttons) option.setAttribute('aria-pressed', String(option === button))
    $('layoutNote').textContent = note
    $('layoutCode').textContent = html
    $('layoutGuide').hash = key
    $('layoutGuide').textContent = title + ' guide ›'

    // Keep the copyable starter short and mark where the reader's own artwork goes.
    let preview = html.replace('<!-- Your map here -->', map)
    for (const [name, , art] of stops) {
      preview = preview.replace('<!-- ' + name + ' illustration -->', drawing('80 58', art))
    }
    $('layoutPreview').innerHTML = preview
    $('phonePreview').innerHTML = preview
  }
  for (const button of buttons) button.onclick = () => show(button)
  $('copyLayout').onclick = () => copy($('layoutCode').textContent)
  $('inspectLayout').onclick = () => {
    const source = $('layoutSource')
    source.hidden = !source.hidden
    $('inspectLayout').textContent = source.hidden ? 'View HTML' : 'Hide HTML'
    $('inspectLayout').setAttribute('aria-expanded', String(!source.hidden))
  }
  show(buttons[0])
})()
