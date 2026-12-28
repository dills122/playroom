import { defineTabs, defineCatalog, defineData, defineFavorite } from 'playroom-theme/elements'
import { huts } from '../lib/data.mjs'
import { saved } from '../lib/store.js'
import { $, $$, plural } from '../lib/dom.js'

// The cards are already in the page. The catalog reorders and filters those same nodes.
const cards = new Map($$('#shelf > li').map((li) => [li.dataset.id, li]))
const rows = new Map($$('#table tbody tr').map((tr) => [tr.dataset.id, tr]))
const params = new URLSearchParams(location.search)
const only = $('#only')
only.checked = params.has('saved')
const shelf = $('pr-catalog')

for (const [id, card] of cards) {
  const button = $('.pr-favorite', card)
  button.setAttribute('aria-pressed', String(saved.has(id)))
  card.querySelector('pr-favorite').options = {
    change(on) {
      if (on) saved.add(id); else saved.remove(id)
      if (only.checked) shelf.controller.update()
    },
  }
}
shelf.options = {
  items: huts.map((h) => ({ ...h, month: ['05', '06', '07', '08', '09', '10'].filter((m) => h.open.slice(0, 2) <= m && h.close.slice(0, 2) >= m) })),
  render: (hut) => cards.get(hut.id),
  search: $('#q'),
  filters: { area: $('#area'), month: $('#month'), features: $('#features') },
  sort: $('#order'),
  plurals: true,
  saved,
  only: () => only.checked,
  empty: $('#none'),
  total: $('#total'),
  params,
  change(found) {
    const ids = new Set(found.map((h) => h.id))
    for (const [id, tr] of rows) tr.hidden = !ids.has(id)
    $('#total').textContent = found.length === huts.length ? `All ${huts.length} huts` : plural(found.length, 'hut') + ` of ${huts.length}`
    $('#none-text').textContent = only.checked && !saved.size ? 'You have not saved a hut yet. Press the star on any card to keep it here.' : 'No hut matches all of that.'
    if (only.checked) params.set('saved', '1'); else params.delete('saved')
    const q = params.toString()
    history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash)
  },
}
only.onchange = () => shelf.controller.update()
$('#filters').addEventListener('submit', (e) => e.preventDefault())
$('#clear-all').onclick = () => { $('#filters').reset(); $('#q').focus() }

const tabs = $('pr-tabs')
tabs.options = { active: params.get('view') === 'table' ? 1 : 0, change(i) {
  if (i) params.set('view', 'table'); else params.delete('view')
  const q = params.toString()
  history.replaceState(null, '', location.pathname + (q ? '?' + q : ''))
} }
defineTabs(); defineFavorite(); defineData(); defineCatalog()
