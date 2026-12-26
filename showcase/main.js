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
function exportTheme() {
  const css = PlayroomTheme.css(body)
  $('themeCode').textContent =
    '<body data-playroom="' + body.dataset.playroom + '">\n  <!-- Your page -->\n</body>'
  return css
}
function setPreset(name) {
  PlayroomTheme.apply(body, name)
  document
    .querySelectorAll('[data-preset]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === name)))
  for (const [id, key] of [
    ['corners', 'radius'],
    ['lift', 'depth'],
  ]) {
    $(id).value = parseFloat(value(key))
    $(id).oninput = () => {
      const number = $(id).value + 'px'
      $(id).labels[0].querySelector('output').value = number
      body.style.setProperty('--pr-' + key, number)
    }
    $(id).oninput()
  }
  for (const key of colors) {
    $('color-' + key).value = value(key)
    $('value-' + key).textContent = value(key)
  }
  exportTheme()
}
for (const key of colors) {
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
    $('value-' + key).textContent = e.target.value
  }
  $('swatches').append(item)
}
document.querySelectorAll('[data-preset]').forEach((b) => (b.onclick = () => setPreset(b.dataset.preset)))
$('export').onclick = () => copy(exportTheme())
$('reset').onclick = () => setPreset(body.dataset.playroom)
setPreset('shelf')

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
  item.className = 'pr-card flex flex-col gap-4'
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
