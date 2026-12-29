'use strict'
const $ = (id) => document.getElementById(id)
const root = $('layout'),
  canvas = $('canvas'),
  planet = $('hub').firstElementChild
const base = 'https://dills122.github.io/playroom/'
const names = ['Gallery', 'Colors', 'Workshop', 'Layouts', 'Controls', 'Studies']
const paths = [
  'gallery/',
  '#tokens',
  '#components',
  '#layouts',
  '#controls',
  'docs/research/kids-web-atlas/',
]
const fields = [
  ['radius-x', 'Horizontal radius', 10, 45, '%'],
  ['radius-y', 'Vertical radius', 12, 68, '%'],
  ['origin-x', 'Center across', 20, 80, '%'],
  ['origin-y', 'Center down', 20, 80, '%'],
  ['hub-size', 'Picture width', 12, 75, '%'],
  ['start', 'Start angle', -180, 180, 'deg'],
  ['sweep', 'Sweep', 20, 360, 'deg'],
]
const local = [
  ['x', 'Across', 0, 100, '%'],
  ['y', 'Down', 0, 100, '%'],
  ['tilt', 'Tilt', -45, 45, 'deg'],
]
const presets = {
  orbit: [38, 45, 50, 50, 40, 0, 360],
  arc: [38, 52, 50, 64, 35, 180, 180],
  free: [38, 45, 50, 50, 39, 0, 360],
}
const anchors = () => [...root.querySelectorAll('.pr-anchor')]
const prop = (k) => '--pr-' + k
const active = () => anchors()[$('selected').selectedIndex]
const reasons = {
  image: 'Waiting for artwork',
  width: 'Narrow view',
  edge: 'A link or picture crosses the edge',
  overlap: 'Two elements are too close',
}
const stage = Playroom.composition(root, {
  change(reason) {
    $('status').textContent = reason
      ? reasons[reason] + ' — links moved below the artwork.'
      : 'The layout fits. All links have room.'
  },
})
let filename = '',
  url,
  drag
function allowed(value) {
  if (!value || /[\\\x00-\x1f]/.test(value) || value.startsWith('//')) return false
  try {
    return new URL(value, 'https://example.org/').protocol === 'https:'
  } catch {
    return false
  }
}
function update() {
  stage.refresh()
  const clone = canvas.cloneNode(true)
  clone.removeAttribute('class')
  clone.querySelector('nav').removeAttribute('data-arranged')
  clone.querySelector('nav').removeAttribute('data-fallback')
  for (const link of clone.querySelectorAll('a')) {
    link.style.removeProperty('--pr-step')
    link.removeAttribute('data-editing')
  }
  if (filename) clone.querySelector('img').setAttribute('src', encodeURIComponent(filename))
  const cdn = 'https://cdn.jsdelivr.net/npm/playroom-theme@0.19.1/dist/'
  $('source').value = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Explore</title>
<link rel="stylesheet" href="${cdn}playroom.css">
<link rel="stylesheet" href="${cdn}composition.css">
<style>
#canvas{max-width:52rem;margin:1rem auto;padding:.75rem;border:4px solid var(--pr-navy);border-radius:var(--pr-radius);background:radial-gradient(#fff9 1px,transparent 1.4px) 1px 1px/35px 35px,radial-gradient(ellipse,var(--pr-blue),var(--pr-navy))}
.pr-center>*{width:100%;max-width:23rem}
</style></head><body>
${clone.outerHTML}
<script src="${cdn}composition.js"></script>
<script>Playroom.composition(document.getElementById('layout'))</script>
</body></html>`
  $('source').dispatchEvent(new Event('input'))
  $('copied').textContent = ''
}
function point(b) {
  const a = b.getBoundingClientRect(),
    r = root.getBoundingClientRect()
  return [
    ((a.x + a.width / 2 - r.x) / r.width) * 100,
    ((a.y + a.height / 2 - r.y) / r.height) * 100,
  ].map(Math.round)
}
function showRanges() {
  for (const [key, , , , unit] of local) {
    const b = active()
    const value = parseFloat(b.style.getPropertyValue(prop(key))) || 0
    const auto = key !== 'tilt' && !b.style.getPropertyValue(prop(key))
    $(key).value = auto ? point(b)[key === 'x' ? 0 : 1] : value
    $(key + 'Out').textContent = auto ? 'Auto' : value + unit
  }
}
function select(index) {
  $('selected').selectedIndex = index
  const b = active()
  anchors().forEach((el) => el.toggleAttribute('data-editing', el === b))
  $('label').value = b.textContent
  $('target').value = b.getAttribute('href')
  $('urlNote').removeAttribute('data-error')
  $('urlNote').textContent = 'Use a page path, #section or HTTPS URL.'
  $('add').disabled = anchors().length >= 12
  $('remove').disabled = anchors().length <= 1
  showRanges()
}
function menu(index) {
  $('selected').replaceChildren(...anchors().map((b, i) => new Option(i + 1 + ' · ' + b.textContent)))
  select(index)
}
function range(group, [key, title, min, max, unit]) {
  const label = document.createElement('label')
  label.innerHTML =
    title +
    '<output id="' +
    key +
    'Out" for="' +
    key +
    '"></output><input type="range" id="' +
    key +
    '" min="' +
    min +
    '" max="' +
    max +
    '">'
  $(group).append(label)
  $(key).oninput = () => {
    const val = $(key).value + unit
    ;(group === 'geometry' ? root : active()).style.setProperty(prop(key), val)
    $(key + 'Out').textContent = val
    update()
    showRanges()
  }
}
function preset(mode) {
  root.dataset.layout = mode
  for (const b of $('presets').children) b.setAttribute('aria-pressed', b.dataset.mode === mode)
  fields.forEach(([key, , , , unit], i) => {
    const value = presets[mode][i]
    $(key).value = value
    $(key + 'Out').textContent = value + unit
    root.style.setProperty(prop(key), value + unit)
    $(key).parentElement.hidden =
      mode === 'free' && !['hub-size', 'origin-x', 'origin-y'].includes(key)
  })
  anchors().forEach((b, i) => {
    b.removeAttribute('style')
    if (mode === 'free') {
      const points = [
        [16, 17],
        [46, 10],
        [84, 21],
        [86, 69],
        [56, 90],
        [13, 65],
      ]
      const [x, y] = points[i] || [15 + (i - 6) * 13, 42]
      b.style.setProperty('--pr-x', x + '%')
      b.style.setProperty('--pr-y', y + '%')
    }
    b.style.setProperty('--pr-tilt', (i % 2 ? 5 : -6) + 'deg')
  })
  update()
  showRanges()
}
function move(b, x, y) {
  for (const [k, v] of [
    ['x', x],
    ['y', y],
  ])
    b.style.setProperty(prop(k), Math.min(100, Math.max(0, Math.round(v))) + '%')
  update()
  showRanges()
}
function end() {
  if (drag) {
    drag.ghost?.remove()
    drag = null
  }
}
function add(name, target) {
  const b = document.createElement('a')
  b.className = 'pr-button pr-anchor'
  b.textContent = name
  b.href = target
  b.draggable = false
  b.onclick = (e) => {
    e.preventDefault()
    select(anchors().indexOf(b))
  }
  b.onfocus = () => select(anchors().indexOf(b))
  b.onkeydown = (e) => {
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]
    if (!dir || !root.hasAttribute('data-arranged')) return
    e.preventDefault()
    move(b, ...point(b).map((n, i) => n + dir[i] * (e.shiftKey ? 5 : 1)))
  }
  b.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary || !root.hasAttribute('data-arranged')) return
    b.setPointerCapture(e.pointerId)
    select(anchors().indexOf(b))
    drag = { b, x: e.clientX, y: e.clientY, start: point(b) }
  }
  b.onpointermove = (e) => {
    if (drag?.b !== b || !e.isPrimary) return
    if (!drag.ghost) {
      drag.ghost = b.cloneNode(true)
      drag.ghost.id = 'ghost'
      drag.ghost.inert = true
      canvas.append(drag.ghost)
    }
    Object.assign(drag.ghost.style, { left: e.clientX + 'px', top: e.clientY + 'px' })
  }
  b.onlostpointercapture = b.onpointercancel = end
  b.onpointerup = (e) => {
    if (drag?.b !== b || !e.isPrimary) return
    const { start, x, y } = drag
    end()
    if (Math.hypot(x - e.clientX, y - e.clientY) > 3)
      move(
        b,
        start[0] + (100 * (e.clientX - x)) / root.clientWidth,
        start[1] + (100 * (e.clientY - y)) / root.clientHeight
      )
  }
  root.append(b)
}
function reset() {
  end()
  if (url) URL.revokeObjectURL(url)
  filename = ''
  $('alt').value = $('image').value = ''
  $('artNote').textContent =
    'Previewed locally. Replace the sample planet with your own art before publishing.'
  $('hub').replaceChildren(planet)
  canvas.classList.remove('narrow')
  $('phone').setAttribute('aria-pressed', 'false')
  canvas.dataset.playroom = $('palette').value = 'shelf'
  anchors().forEach((b) => b.remove())
  names.forEach((name, i) => add(name, base + paths[i]))
  menu(0)
  preset('orbit')
}
for (const name of PlayroomTheme.presets) $('palette').add(new Option(name, name))
$('palette').onchange = () => {
  canvas.dataset.playroom = $('palette').value
  update()
}
fields.forEach((f) => range('geometry', f))
local.forEach((f) => range('local', f))
$('selected').onchange = () => select($('selected').selectedIndex)
$('label').oninput = () => {
  const b = active()
  b.textContent = $('label').value.trim() || 'Link'
  $('selected').selectedOptions[0].textContent =
    $('selected').selectedIndex + 1 + ' · ' + b.textContent
  update()
}
$('target').oninput = () => {
  const value = $('target').value.trim(),
    ok = allowed(value)
  $('urlNote').toggleAttribute('data-error', !ok)
  $('urlNote').textContent = ok
    ? 'Use a page path, #section or HTTPS URL.'
    : 'Invalid destination. Export will use #.'
  active().setAttribute('href', ok ? value : '#')
  update()
}
$('image').onchange = async () => {
  const file = $('image').files[0]
  if (!file) return
  const img = new Image(),
    src = URL.createObjectURL(file)
  img.src = src
  try {
    await img.decode()
    if ($('image').files[0] !== file) {
      URL.revokeObjectURL(src)
      return
    }
    if (url) URL.revokeObjectURL(url)
    url = src
    filename = file.name
    img.alt = $('alt').value
    $('hub').replaceChildren(img)
    $('artNote').textContent = 'Save ' + filename + ' alongside your HTML.'
    update()
  } catch {
    URL.revokeObjectURL(src)
    $('artNote').textContent = 'Choose a readable image file.'
  }
}
$('alt').oninput = () => {
  if (filename) {
    $('hub').firstElementChild.alt = $('alt').value
    update()
  }
}
$('add').onclick = () => {
  add('Link ' + (anchors().length + 1), '#')
  menu(anchors().length - 1)
  update()
}
$('remove').onclick = () => {
  active().remove()
  menu(0)
  update()
}
$('phone').onclick = () => {
  $('phone').setAttribute('aria-pressed', canvas.classList.toggle('narrow'))
  update()
}
for (const b of $('presets').children) b.onclick = () => preset(b.dataset.mode)
$('reset').onclick = reset
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('source').value)
    $('copied').textContent = 'Copied!'
  } catch {
    $('source').select()
    $('copied').textContent = 'Use your keyboard to copy the selection.'
  }
}
$('download').onclick = () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([$('source').value], { type: 'text/html' }))
  a.download = 'playroom-layout.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
reset()
