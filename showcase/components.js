// These examples run in the workshop. Only the dialog and swatch need event handlers.
;(() => {
  const hillside = `<svg viewBox="0 0 240 122" aria-hidden="true">
    <rect width="240" height="122" fill="#82d7f1"/>
    <circle cx="175" cy="48" r="31" fill="#ffe478" stroke="#814734" stroke-width="3"/>
    <path d="M165 43v4m19-4v4m-18 9q9 9 17 0" stroke="#5b301c" fill="none" stroke-width="4" stroke-linecap="round"/>
    <path d="M0 49Q60 42 130 75T240 63V122H0Z" fill="#56b897" stroke="#205c48" stroke-width="3"/>
    <path d="M0 122Q90 55 240 76V122Z" fill="#c2e878" stroke="#205c48" stroke-width="3"/>
    <path d="M73 110 110 54 150 110Z" fill="#f99f57" stroke="#682c33" stroke-width="4" stroke-linejoin="round"/>
    <path d="M97 110 110 83 124 110Z" fill="#682c33"/>
  </svg>`

  function selectPaint() {
    const buttons = document.querySelectorAll('#paints button')
    for (const item of buttons)
      item.onclick = () => {
        for (const other of buttons) other.setAttribute('aria-pressed', String(other === item))
        document.getElementById('paintName').textContent = item.getAttribute('aria-label')
      }
  }
  function openPass() {
    document.getElementById('getPass').onclick = () => document.getElementById('campPass').showModal()
  }
  const entries = {
    window: {
      title: 'Window',
      variants: ['classic', 'inset', 'floating', 'frameless'],
      tip: 'Put tools or a count in the title bar. Omit the padded body when a list should run to the edge.',
      render: (type) => `<section class="pr-window" data-variant="${type}">
  <h4 class="pr-window-title">Camp mailbox <span class="pr-chip">2 new</span></h4>
  <div class="pr-window-body">
    <strong>Meet at the boathouse</strong>
    <p>Bring your sketchbook. The herons are back!</p>
  </div>
</section>`,
    },
    'section-title': {
      title: 'Section title',
      variants: ['secondary', 'accent', 'primary'],
      tip: 'Use the heading level that fits your page. The title keeps the same treatment at any level.',
      render: (tone) => `<h4 class="pr-section-title" data-tone="${tone}">Today at camp</h4>`,
    },
    nav: {
      title: 'Navigation',
      tip: 'Use real links. Set aria-current on the current destination when the route changes.',
      render: () => `<nav class="pr-nav" aria-label="Workshop shortcuts">
  <a href="#components" aria-current="location">Components</a>
  <a href="#layouts">Layouts</a>
  <a href="#tokens">Colors</a>
</nav>`,
    },
    tile: {
      title: 'Media tile',
      variants: ['vertical', 'horizontal', 'icon'],
      tip: 'The first image or SVG follows the chosen layout. Use a link for a destination or a button for an action.',
      render: (layout) => `<a class="pr-tile" data-layout="${layout}" href="#layouts">
  ${hillside}
  <div><strong>Pitch a tent</strong><p>Explore layout recipes →</p></div>
</a>`,
    },
    'list-item': {
      title: 'List item',
      tip: 'A row can pair a thumbnail with a label, a score or an action. Use an ordinary list for a ranking.',
      render: () => `<ol class="pr-window">
  <li class="pr-list-item"><span class="pr-chip">1</span> Ruby <strong class="ml-auto">620</strong></li>
  <li class="pr-list-item"><span class="pr-chip" data-tone="mint">2</span> Fern <strong class="ml-auto">530</strong></li>
</ol>`,
    },
    swatch: {
      title: 'Swatch',
      tip: 'Try a paint. The check mark changes while the color stays put. The example includes the selection handler.',
      render: () => `<div class="pr-cluster" role="group" id="paints" aria-label="Paint color">
  <button type="button" class="pr-swatch" style="--pr-swatch:#ff9572" aria-label="Peach" aria-pressed="true"></button>
  <button type="button" class="pr-swatch" style="--pr-swatch:#78deb3" aria-label="Mint" aria-pressed="false"></button>
  <button type="button" class="pr-swatch" style="--pr-swatch:repeating-linear-gradient(45deg,#b9a4ee 0 6px,#fff 6px 12px)" aria-label="Lilac stripes" aria-pressed="false"></button>
  <output id="paintName">Peach</output>
</div>`,
      bind: selectPaint,
    },
    notice: {
      title: 'Notice',
      variants: ['info', 'hint', 'success', 'warning', 'danger'],
      tip: 'Always include the message in text. Add role="status" to a persistent region that receives live updates.',
      render: (tone) => {
        const message = {
          info: 'The nature walk starts at 10.',
          hint: 'Hint! Look for tracks near the lake.',
          success: 'You earned your first camp stamp!',
          warning: 'One picture left on your roll of film.',
          danger: 'The trail is closed today.',
        }
        return `<p class="pr-notice" data-tone="${tone}">${message[tone]}</p>`
      },
    },
    dialog: {
      title: 'Dialog',
      tip: 'Try the button, then press Escape. The browser handles focus and dismissal. Give each dialog a unique ID.',
      render: () => `<button type="button" class="pr-button" id="getPass">View camp pass</button>
<dialog id="campPass" class="pr-dialog pr-stack" aria-labelledby="passTitle">
  <header class="pr-dialog-header">
    <h4 class="pr-heading" id="passTitle">Camp pass</h4>
    <span class="pr-chip" data-tone="mint">Admit one</span>
  </header>
  <p>Good for a full day of adventures at Lantern Lake.</p>
  <form class="pr-dialog-actions" method="dialog">
    <button class="pr-button">Close</button>
  </form>
</dialog>`,
      bind: openPass,
    },
  }
  const picker = $('componentVariant')
  const preview = $('componentPreview')
  function choose(key) {
    const entry = entries[key]
    for (const b of $('componentMenu').children)
      b.setAttribute('aria-pressed', String(b.dataset.component === key))
    $('componentName').textContent = entry.title
    $('componentTip').textContent = entry.tip
    $('moduleName').textContent = 'playroom-theme/' + key + '.css'
    $('variantField').hidden = !entry.variants
    picker.replaceChildren()
    for (const value of entry.variants || []) picker.add(new Option(label(value), value))
    picker.onchange = () => {
      const html = entry.render(picker.value)
      preview.innerHTML = html
      entry.bind?.()
      $('componentCode').textContent =
        html + (entry.bind ? '\n<script>(' + entry.bind.toString() + ')()</script>' : '')
    }
    picker.onchange()
  }
  for (const [key, entry] of Object.entries(entries)) {
    const button = document.createElement('button')
    button.className = 'pr-button'
    button.type = 'button'
    button.textContent = entry.title
    button.dataset.component = key
    button.onclick = () => choose(key)
    $('componentMenu').append(button)
  }
  $('copyComponent').onclick = () => copy($('componentCode').textContent)
  choose('window')
})()
