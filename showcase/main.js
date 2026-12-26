const $ = (id) => document.getElementById(id)
const colors = PlayroomTheme.colors
const body = document.body
const value = (name) =>
  getComputedStyle(body)
    .getPropertyValue('--pr-' + name)
    .trim()
let timeout
function announce(message) {
  clearTimeout(timeout)
  $('notice').textContent = message
  timeout = setTimeout(() => ($('notice').textContent = ''), 2200)
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text)
    announce('Copied!')
  } catch {
    const area = $('manual').querySelector('textarea')
    area.value = text
    $('manual').showModal()
    area.select()
  }
}
const label = (name) => name.replace('-', ' ').replace(/^./, (c) => c.toUpperCase())
const editable = [...colors, ...PlayroomTheme.roles]
const sliders = { shape: ['corners', 'radius'], depth: ['lift', 'depth'] }

function syncColors() {
  const values = PlayroomTheme.read(body)
  for (const key of editable) {
    $('color-' + key).value = values[key]
    $('value-' + key).textContent = values[key]
  }
}
function syncSettings() {
  for (const [axis, options] of Object.entries(PlayroomTheme.axes)) {
    $('axis-' + axis).value = body.dataset[axis] || options[0]
  }
  for (const [id, key] of Object.values(sliders)) {
    $(id).value = parseFloat(value(key))
    $(id).labels[0].querySelector('output').value = value(key)
  }
  $('themeCode').textContent =
    '<body ' + PlayroomTheme.attributes(body) + '>\n  <!-- Your page -->\n</body>'
}
function setPreset(name) {
  PlayroomTheme.apply(body, name)
  document
    .querySelectorAll('[data-preset]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === name)))
  syncSettings()
  syncColors()
}

for (const name of PlayroomTheme.presets) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'pr-button'
  button.dataset.preset = name
  button.textContent = label(name)
  button.onclick = () => setPreset(name)
  $('palettes').append(button)
}
for (const [axis, options] of Object.entries(PlayroomTheme.axes)) {
  const field = document.createElement('label')
  field.className = 'grid gap-1 font-bold min-w-0'
  field.textContent = label(axis)
  const select = document.createElement('select')
  select.className = 'pr-input w-full'
  select.id = 'axis-' + axis
  for (const option of options) select.add(new Option(label(option), option))
  select.onchange = () => {
    if (sliders[axis]) body.style.removeProperty('--pr-' + sliders[axis][1])
    PlayroomTheme.configure(body, { [axis]: select.value })
    syncSettings()
  }
  field.append(select)
  $('axes').append(field)
}
for (const [id, key] of Object.values(sliders)) {
  $(id).oninput = () => {
    body.style.setProperty('--pr-' + key, $(id).value + 'px')
    syncSettings()
  }
}
for (const key of editable) {
  const item = document.createElement('div')
  item.className = 'swatch'
  item.innerHTML =
    '<input type="color" aria-label="Edit ' +
    key +
    '" id="color-' +
    key +
    '"><div class="flex flex-wrap items-center gap-1 justify-between"><button type="button" class="copyName" aria-label="Copy variable --pr-' +
    key +
    '">--pr-' +
    key +
    '</button><code id="value-' +
    key +
    '"></code></div>'
  item.querySelector('button').onclick = () => copy('var(--pr-' + key + ')')
  item.querySelector('input').oninput = (e) => {
    body.style.setProperty('--pr-' + key, e.target.value)
    syncColors()
  }
  $(colors.includes(key) ? 'swatches' : 'roles').append(item)
}
$('export').onclick = () => copy(PlayroomTheme.css(body))
$('markup').onclick = () => copy($('themeCode').textContent)
$('reset').onclick = () => {
  for (const key of Object.keys(PlayroomTheme.axes)) delete body.dataset[key]
  setPreset(body.dataset.playroom)
}
setPreset(body.dataset.playroom)

const recipes = {
  'Game portal': `<div class="pr-container pr-sidebar" data-side="start">
  <article class="pr-card pr-stack">
    <h3 class="pr-heading">Game of the week</h3>
    <p>Find the missing pieces of a treasure map.</p>
    <div class="pr-cluster">
      <span class="pr-chip">Puzzle</span>
      <span class="pr-chip" data-tone="mint">1 player</span>
    </div>
  </article>
  <aside class="pr-card pr-stack">
    <strong>Top scores</strong>
    <ol><li>1. Jules · 640</li><li>2. Robin · 580</li><li>3. Kit · 510</li></ol>
  </aside>
</div>`,
  'Art studio': `<div class="pr-workspace">
  <fieldset class="pr-card pr-stack">
    <legend class="pr-chip">Tools</legend>
    <label class="pr-choice"><input type="checkbox" checked>Show grid</label>
    <label class="pr-choice"><input type="checkbox">Mirror strokes</label>
  </fieldset>
  <div class="pr-card pr-cluster justify-center min-h-40 bg-pr-sky">
    <span class="pr-chip">Your canvas</span>
  </div>
</div>`,
  'Field guide': `<div class="pr-collection">
  <article class="pr-card"><h3 class="pr-heading">Pond</h3><p>Frogs &amp; newts</p></article>
  <article class="pr-card"><h3 class="pr-heading">Meadow</h3><p>Butterflies &amp; bees</p></article>
  <article class="pr-card"><h3 class="pr-heading">Woods</h3><p>Foxes &amp; badgers</p></article>
</div>`,
}
for (const name of Object.keys(recipes)) $('recipe').add(new Option(name, name))
$('recipe').onchange = () => {
  const html = recipes[$('recipe').value]
  $('layoutPreview').innerHTML = html
  const classes = html.match(/pr-(?:container|sidebar|workspace|collection|stack|cluster)\b/g)
  $('classes').textContent = [...new Set(classes)].join(' · ')
}
$('copyLayout').onclick = () => copy(recipes[$('recipe').value])
$('recipe').onchange()
const patterns = [
  [
    'Native choices',
    '<div class="grid gap-2"><label class="pr-choice"><input type="checkbox" checked>Pack a flashlight</label><label class="pr-choice"><input type="checkbox">Pack a sketchbook</label></div>',
  ],
  [
    'Range input',
    '<label class="font-bold">Number of plates<input class="pr-range" type="range" min="2" max="8" step="2" value="4"></label>',
  ],
  [
    'Progress',
    '<label class="grid gap-2 font-bold">3 of 4 spotted<progress class="pr-progress" max="4" value="3"></progress></label>',
  ],
  [
    'Radio group',
    '<fieldset class="grid gap-2"><legend class="font-bold mb-2">Craft session</legend><label class="pr-choice"><input type="radio" name="craft" checked value="fold">Fold a paper bird</label><label class="pr-choice"><input type="radio" name="craft" value="print">Print a leaf</label></fieldset>',
  ],
  [
    'Buttons',
    '<div class="flex items-center flex-wrap gap-3">\n  <button type="button" class="pr-button">Start</button>\n  <button type="button" class="pr-button" data-tone="blue">Save</button>\n  <button type="button" class="pr-button" data-tone="paper">Back</button>\n  <button type="button" class="pr-button" disabled>Locked</button>\n</div>',
  ],
  [
    'Labels',
    '<div class="flex items-center flex-wrap gap-2">\n  <span class="pr-chip">Gold</span>\n  <span class="pr-chip" data-tone="mint">Ready</span>\n  <span class="pr-chip" data-tone="rose">Fragile</span>\n  <span class="pr-chip" data-tone="sky">New</span>\n</div>',
  ],
  [
    'Text input',
    '<label class="flex flex-col gap-2">\n  <span class="pr-label">Player name</span>\n  <input class="pr-input" type="text" autocomplete="nickname" placeholder="Enter a nickname">\n</label>',
  ],
  [
    'Toolbox panel',
    '<div class="pr-panel flex flex-wrap items-center gap-3 justify-between">\n  <strong class="font-pr-display">Packing list</strong>\n  <span class="pr-chip" data-tone="mint">4 of 5 loaded</span>\n</div>',
  ],
  [
    'Card & heading',
    '<article class="pr-card">\n  <p class="pr-label">Friday</p>\n  <h3 class="pr-heading">Field trip</h3>\n  <p>Bring your best binoculars.</p>\n</article>',
  ],
  [
    'Banner & title',
    '<div class="pr-banner p-5 rounded-pr">\n  <h3 class="pr-display text-4xl">Show &amp; tell</h3>\n</div>',
  ],
]
for (const [title, html] of patterns) {
  const item = document.createElement('div')
  item.className = 'pr-card pr-stack gap-4'
  item.innerHTML =
    '<div class="flex flex-wrap justify-between gap-3 items-center"><h3>' +
    title +
    '</h3><button type="button" class="snippet" aria-label="Copy HTML for ' +
    title +
    '">Copy HTML</button></div>' +
    html
  item.querySelector('.snippet').onclick = () => copy(html)
  $('patternsGrid').append(item)
}
function starCollector() {
  const stars = document.getElementById('stars')
  const add = document.getElementById('more')
  const reset = document.getElementById('restart')
  let count = 2
  function paint() {
    stars.innerHTML = Array.from(
      { length: 5 },
      (_, i) =>
        '<svg width="64" height="64" style="max-width:17%;height:auto;opacity:' +
        (i < count ? 1 : 0.18) +
        '" viewBox="0 0 64 64"><use href="#star"/></svg>'
    ).join('')
    const status = document.getElementById('count')
    status.textContent = count === 5 ? '★ You’re a star!' : count + ' of 5 stars collected'
    status.classList.toggle('pr-chip', count === 5)
    add.disabled = count === 5
  }
  add.onclick = () => {
    count++
    paint()
  }
  reset.onclick = () => {
    count = 0
    paint()
  }
  paint()
}
const preview = $('demo').cloneNode(true)
preview.firstElementChild.querySelector('button').remove()
document.querySelector('[data-copy="preview"]').onclick = () =>
  copy(
    document.querySelector('svg.absolute').outerHTML +
      '\n' +
      preview.outerHTML +
      '\n<script>(' +
      starCollector.toString() +
      ')()</script>'
  )
starCollector()
