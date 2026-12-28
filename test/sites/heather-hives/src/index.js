import { direction } from 'playroom-theme/direction'
import { connect } from 'playroom-theme/activities'
import { directory, motion } from 'playroom-theme/world'
import { $, el, esc, toast } from './ui.js'
import { db, watch, commit, mood, openJobs } from './store.js'
import { HIVES, hiveBy, due, day, nice } from './data.js'
import { bee } from './art.js'
import { MOOR } from './boards.js'

const board = $('#moor')
direction(board, MOOR)
connect(board, { points: ['shed', ...HIVES.map((h) => h.id)], material: 'dots', path: 'smooth' })

$('.swarm').innerHTML = [[14, 46, 'bob', 0], [34, 30, 'drift', 1], [52, 64, 'float', 0.4], [70, 26, 'drift', 1.7], [88, 60, 'bob', 0.9], [46, 90, 'drift', 2.2]]
  .map(([x, y, m, d], i) => `<svg viewBox="-34 -24 56 48" data-motion="${m}" style="left:${x}%;top:${y}%;--pr-delay:-${d}s;--pr-speed:${3 + (i % 3)}s;--pr-intensity:2.4">${bee(0, 0, 1, i * 47)}</svg>`).join('')
motion($('.swarm'), $('#still'))

const list = $('#list')
directory(board, list, $('#plain'))
const sync = () => (list.hidden = $('#plain').getAttribute('aria-pressed') !== 'true')
$('#plain').addEventListener('click', sync)
sync()

watch(() => {
  for (const h of HIVES) {
    const spot = $(`[data-key="${h.id}"]`, board), m = mood(h.id)
    $('[data-mood]', spot).textContent = m.text
    spot.dataset.tone = m.key
    spot.setAttribute('aria-label', `${h.name}. ${m.text}`)
  }
  const jobs = openJobs().slice(0, 4)
  $('#next').replaceChildren(...(jobs.length ? jobs.map((j) => {
    const row = el(`<label class="pr-list-item"><input type="checkbox" class="tick"><span><b>${esc(j.title)}</b><small>${hiveBy(j.hive).name} · ${due(j.due)}</small></span></label>`)
    $('input', row).onchange = async () => {
      const ok = await commit((d) => { const x = d.jobs.find((x) => x.id === j.id); if (x) x.done = day() })
      ;($('#next input') || $('#next-title + div a'))?.focus()
      if (ok) toast('Done: ' + j.title, { action: { label: 'Undo', run: () => commit((d) => { const x = d.jobs.find((x) => x.id === j.id); if (x) x.done = '' }) } })
    }
    return row
  }) : [el('<p class="empty">Nothing waiting. Go and sit by the wall for a bit.</p>')]))
  const kg = db.harvests.reduce((n, h) => n + h.kg, 0)
  const slot = db.bookings.filter((b) => b.mine && b.date >= day()).sort((a, b) => a.date.localeCompare(b.date))[0]
  $('#stats').innerHTML = `<p class="pr-stat"><span>Honey on the shelf</span><b>${kg.toFixed(1)} kg</b></p><p class="pr-stat"><span>Inspections</span><b>${db.inspections.length}</b></p><p class="pr-stat"><span>Your extractor slot</span><b><a href="honey.html?tab=extractor">${slot ? nice(slot.date) + ', ' + slot.slot.toLowerCase() : 'Book one'}</a></b></p>`
})
