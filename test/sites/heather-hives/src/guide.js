import { catalog, collection } from 'playroom-theme/collection'
import { $, el, esc, toast } from './ui.js'
import { db, watch, commit, records } from './store.js'
import { SIGNS, signBy, HIVES } from './data.js'
import { signArt } from './art.js'

const MOODS = { Good: ['Good sign', 'mint'], Watch: ['Keep an eye', 'gold'], Act: ['Act now', 'rose'] }
const pins = collection(SIGNS.map((s) => s.id), { owned: db.pins })
const params = new URLSearchParams(location.search), only = $('#f-pins')
only.checked = params.get('pinned') === 'yes'

const list = catalog(SIGNS, {
  search: $('#q'), filters: { where: $('#f-where'), mood: $('#f-mood') }, rankBy: 'name', plurals: true, params,
  saved: pins, only: () => only.checked, list: $('#signs'), empty: $('#none'), render: draw,
  change(found) {
    if (only.checked) params.set('pinned', 'yes'); else params.delete('pinned')
    history.replaceState(history.state, '', location.pathname + (params.size ? '?' + params : '') + location.hash)
    $('#count').textContent = `${found.length} of ${SIGNS.length} signs`
    $('#none').innerHTML = only.checked && !pins.size ? '<p>No pins yet. Use the star on any card.</p>' : '<p>Nothing matches. Try one plain word, like “white”.</p>'
  },
})
only.onchange = () => list.update()

function star(s) {
  const b = el(`<button type="button" class="pr-favorite" data-action="pin" aria-label="Pin ${s.name}">★</button>`)
  pins.mark(b, s.id)
  b.onclick = async () => {
    const card = b.closest('.sign'), near = (card?.nextElementSibling || card?.previousElementSibling)?.dataset.id
    let on
    const saved = commit(() => { pins.refresh(); on = pins.toggle(s.id) && pins.has(s.id) })
    pins.mark(b, s.id)
    if (card && only.checked && !on) ($(`#signs [data-id="${near}"] .pr-favorite`) || only).focus()
    if (await saved) toast(on ? `Pinned. ${s.name} will be beside you on inspections.` : `Unpinned ${s.name}.`)
  }
  return b
}
function draw(s) {
  const card = el(`<article class="pr-collectible sign" data-variant="listing" data-id="${s.id}">${signArt[s.id]()}<div><span class="pr-chip" data-tone="${MOODS[s.mood][1]}">${MOODS[s.mood][0]}</span><h2><a href="#${s.id}">${s.name}</a></h2><p>${s.look}</p></div></article>`)
  const b = star(s)
  b.dataset.position = 'corner'
  card.append(b)
  return card
}
watch(() => { pins.refresh(); list.update() })

const dialog = $('#sign')
let pushed = false, trigger = ''
document.addEventListener('click', (e) => { const a = e.target.closest('.sign h2 a'); if (a) { pushed = true; trigger = a.getAttribute('href').slice(1) } })
function fromHash() {
  const s = signBy(location.hash.slice(1))
  if (!s) { if (dialog.open) dialog.close(); return }
  const seen = HIVES.filter((h) => records(h.id)[0]?.signs.includes(s.id))
  dialog.innerHTML = `<div class="pr-stack"><div class="pr-dialog-header"><h2 class="pr-heading" id="sign-title">${s.name}</h2></div><div class="pr-screen sign-art">${signArt[s.id]()}</div><dl class="facts"><div><dt>Looks like</dt><dd>${s.look}</dd></div><div><dt>Means</dt><dd>${s.means}</dd></div><div><dt>Do this</dt><dd>${s.next}</dd></div><div><dt>Last seen at</dt><dd>${seen.length ? seen.map((h) => `<a href="hive.html?id=${h.id}">${esc(h.name)}</a>`).join(', ') : 'No hive right now'}</dd></div></dl><div class="pr-dialog-actions"><form method="dialog"><button class="pr-button">Close</button></form></div></div>`
  $('.pr-dialog-header', dialog).append(star(s))
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
dialog.addEventListener('close', () => {
  if (signBy(location.hash.slice(1))) { if (pushed) history.back(); else history.replaceState(null, '', location.pathname + location.search) }
  pushed = false
  if (trigger) $(`#signs a[href="#${trigger}"]`)?.focus()
})
addEventListener('hashchange', fromHash)
fromHash()
