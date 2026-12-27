const el = (id) => document.getElementById(id)
const groups = ['All', ...new Set(studies.map((s) => s.group))]
let current = 'All'
let base = 'art'
const picks = new Set()

function renderRadio() {
  const w = Number(el('width').value)
  el('size').textContent = w + ' px'
  const scale = Math.min(1, w / 400)
  const left = (720 - w) / 2,
    insetX = (w - 400 * scale) / 2,
    insetY = (250 - 250 * scale) / 2
  for (const id of ['grid', 'frame']) {
    el(id).setAttribute('width', w)
    el(id).setAttribute('x', left)
  }
  el('artwork').setAttribute('transform', `translate(${left + insetX},${insetY}) scale(${scale})`)
  let error = 0
  const pins = [100, 200, 300].map((center, i) => {
    const socketX = left + insetX + center * scale,
      socketY = insetY + 170 * scale
    const x = base === 'art' ? socketX : left + (w * center) / 400
    const y = base === 'art' ? socketY : 170
    error = Math.max(error, Math.hypot(socketX - x, socketY - y))
    return `<g class="pin"><path d="M${socketX} ${socketY}L${x} ${y}" stroke="#fff" stroke-width="4" stroke-dasharray="5 3"/>
    <use href="#knob" transform="translate(${x} ${y}) scale(${scale}) rotate(${[-40, 12, 52][i]})"/></g>`
  })
  el('pins').innerHTML = pins.join('')
  el('drift').textContent =
    error === 0
      ? '0 px drift · All three knobs line up'
      : error.toFixed(2).replace(/\.00$/, '') + ' px drift · Largest gap from a socket'
}
el('width').oninput = renderRadio
for (const button of document.querySelectorAll('[data-base]')) {
  button.onclick = () => {
    base = button.dataset.base
    for (const b of document.querySelectorAll('[data-base]'))
      b.setAttribute('aria-pressed', b === button)
    renderRadio()
  }
}
renderRadio()

function studyCard(s, compact = false) {
  const card = document.createElement('article')
  card.className = 'card'
  card.innerHTML = `<div class="drawing" data-group="${s.group}">${diagram(s.id)}</div>
 <div class="copy">
 <div class="kicker"><a href="#${s.group.toLowerCase()}">${s.group} ↓</a> <span>${s.year}</span></div>
 <h3>${s.name}</h3><p>${s.note}</p>
 <p class="try"><strong>Try</strong> &nbsp;${s.tryit}</p></div>
 <div class="links">
 ${s.img ? `<a target="_blank" rel="noopener" href="${s.img}">Screenshot ↗</a>` : ''}
 <a target="_blank" rel="noopener" href="${s.url}">${s.img ? 'Museum' : 'Paper & figures'} ↗</a></div>`
  if (!compact) {
    const button = document.createElement('button')
    card.id = 'site-' + s.id
    button.dataset.pick = s.id
    button.setAttribute('aria-label', 'Pick ' + s.name + ' for comparison')
    button.onclick = () => {
      if (picks.has(s.id)) picks.delete(s.id)
      else if (picks.size < 2) picks.add(s.id)
      updateSelection()
      if (picks.size === 2) showPair()
    }
    card.querySelector('.links').append(button)
  } else {
    const label = card.querySelector('.kicker a')
    label.replaceWith(label.textContent.replace(' ↓', ''))
  }
  return card
}
function names() {
  return [...picks].map((id) => studies.find((s) => s.id === id))
}
function updateSelection() {
  const full = picks.size === 2
  el('compare').disabled = !full
  el('clear').hidden = !picks.size
  el('selected').textContent = full
    ? 'Comparing ' +
      names()
        .map((s) => s.name)
        .join(' and ') +
      '. Clear picks to start over.'
    : picks.size
      ? names()[0].name + ' selected. Pick one more layout.'
      : ''
  for (const btn of document.querySelectorAll('[data-pick]')) {
    const on = picks.has(btn.dataset.pick)
    btn.setAttribute('aria-pressed', on)
    btn.textContent = on ? 'Picked ✓' : '+ Pick'
    btn.disabled = !on && full
  }
}
const questions = {
  Dashboards: 'Which control must stay attached to its illustration?',
  Contours: 'Where can a longer label grow without covering the focal point?',
  Landmarks: 'How would a visitor find the same destination with images off?',
  Panels: 'Which cluster could move as a single unit on a phone?',
  Frames: 'What can safely disappear outside the frame?',
}
function showPair() {
  el('side').replaceChildren(...names().map((s) => studyCard(s, true)))
  el('compareNote').textContent = [...new Set(names().map((s) => questions[s.group]))].join(' ')
  el('pair').showModal()
  el('pair').scrollTop = 0
}
el('newPair').onclick = () => {
  picks.clear()
  updateSelection()
}
el('compare').onclick = showPair
el('clear').onclick = () => {
  picks.clear()
  updateSelection()
  el('search').focus()
}
function renderCards() {
  const query = el('search').value.toLowerCase().trim()
  const matches = studies.filter(
    (s) =>
      (current === 'All' || current === s.group) &&
      [s.name, s.group, s.year, s.note, s.tryit].join(' ').toLowerCase().includes(query)
  )
  el('cards').replaceChildren(...matches.map((s) => studyCard(s)))
  el('count').textContent = matches.length + ' of ' + studies.length
  el('empty').hidden = !!matches.length
  for (const btn of el('filters').children)
    btn.setAttribute('aria-pressed', current === btn.dataset.group)
  updateSelection()
}
for (const group of groups) {
  const btn = document.createElement('button')
  btn.textContent = group
  btn.dataset.group = group
  btn.onclick = () => {
    current = group
    renderCards()
  }
  el('filters').append(btn)
}
el('reset').onclick = () => {
  current = 'All'
  el('search').value = ''
  renderCards()
  el('search').focus()
}
el('search').oninput = renderCards
renderCards()

const csvRows = [
  ['Study', 'Year', 'Group', 'Observation', 'Experiment', 'Source', 'Screenshot'],
  ...studies.map((s) => [s.name, s.year, s.group, s.note, s.tryit, s.url, s.img || '']),
]
const csv = csvRows
  .map((row) => row.map((cell) => '"' + String(cell).replaceAll('"', '""') + '"').join(','))
  .join('\r\n')
el('csv').href = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\uFEFF' + csv)
