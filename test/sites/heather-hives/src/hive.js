import { direction } from 'playroom-theme/direction'
import { picker } from 'playroom-theme/playroom'
import { sortable } from 'playroom-theme/table'
import { $, el, esc, toast } from './ui.js'
import { db, watch, commit, records, openJobs } from './store.js'
import { hiveBy, signBy, tally, nice, due, day, WEATHER, QUEEN, TEMPER, FRAME_KINDS } from './data.js'
import { cutaway, PARTS } from './art.js'

const q = new URLSearchParams(location.search)
const hive = hiveBy(q.get('id'))
if (!hive) { $('#card').hidden = true; $('#missing').hidden = false; $('#crumb').textContent = 'Not found' } else show()

function show() {
  document.title = `${hive.name} · Harrowmoor Bee Club`
  $('#crumb').textContent = $('#name').textContent = hive.name
  $('#about').textContent = `${hive.place}. Kept by ${hive.keeper}. ${hive.year}.`
  $('#start').href = 'inspect.html?hive=' + hive.id
  const board = $('#cut'), first = Math.max(0, PARTS.findIndex((p) => '#' + p.id === location.hash))
  let part = PARTS[location.hash ? first : 3].id
  const paintArt = () => {
    const r = records(hive.id)[0]
    $('#art').innerHTML = cutaway(hive, r?.frames, { mites: r?.mites, low: r && tally(r.frames).honey < 2 })
  }
  paintArt()
  const layout = { kind: 'free', ratio: 600 / 6.6, artSize: 100, protect: 0, links: Object.fromEntries(PARTS.map((p) => [p.id, { socket: [79, p.y / 6.6] }])) }
  direction(board, { wide: layout, phone: layout, gap: 1, budget: 12 })
  picker(board, PARTS.findIndex((p) => p.id === part), (i) => {
    part = PARTS[i].id
    history.replaceState(null, '', '#' + part)
    note()
  })
  const badge = q.get('saved') && db.inspections.find((r) => r.id === q.get('saved'))
  if (badge) {
    const n = db.jobs.filter((j) => j.from === badge.id && !j.done).length
    $('#saved').hidden = false
    $('#saved').textContent = `Inspection saved for ${nice(badge.date)}. ${n ? `It added ${n} ${n === 1 ? 'job' : 'jobs'} below.` : 'Nothing needs doing.'}`
    q.delete('saved')
    history.replaceState(null, '', '?' + q + location.hash)
  }

  const link = (id) => `<a href="guide.html#${id}">${esc(signBy(id).name)}</a>`
  function note() {
    const r = records(hive.id)[0], p = PARTS.find((x) => x.id === part)
    $('#part-title').textContent = p.name
    if (!r) return ($('#part').innerHTML = '<p>Nobody has written anything down yet. Start an inspection and it will show here.</p>')
    const n = tally(r.frames), seen = (where) => r.signs.filter((s) => signBy(s).where === where)
    const signs = (where, none) => seen(where).length ? `<p>Noted: ${seen(where).map(link).join(', ')}.</p>` : `<p>${none}</p>`
    const kg = db.harvests.filter((h) => h.hive === hive.id).reduce((t, h) => t + h.kg, 0)
    $('#part').innerHTML = {
      roof: `<p>${WEATHER[r.weather]} on the day.</p>` + signs('Kit', 'Dry under the lid.'),
      super: `<p>${kg ? `<b>${kg.toFixed(1)} kg</b> taken so far.` : 'No honey taken yet.'}</p><p><a href="honey.html?hive=${hive.id}">Weigh in a harvest</a></p>`,
      excluder: `<p><b>${QUEEN[r.queen]}.</b> ${hive.year}.</p><p>This grid keeps her below, so the honey above stays free of brood.</p>`,
      brood: `<p>${Object.entries(FRAME_KINDS).filter(([k]) => n[k]).map(([k, t]) => `<b>${n[k]}</b> ${t.toLowerCase()}`).join(', ')}.</p>` + signs('Comb', 'Nothing unusual on the comb.'),
      floor: `<p><b>${r.mites}</b> mites a day. ${r.mites > 10 ? 'Too many. Treat.' : 'Under the club limit of 10.'}</p>` + signs('Bees', ''),
      door: signs('Entrance', 'Ordinary comings and goings.') + `<p>Temper: ${TEMPER[r.temper].toLowerCase()}.</p>`,
    }[part] + `<p class="when">Seen ${nice(r.date)} by ${esc(r.by)}</p>`
  }

  watch(() => {
    paintArt()
    note()
    const jobs = openJobs(hive.id)
    $('#todo').replaceChildren(jobs.length ? el(`<div class="pr-window">${jobs.map((j) => `<div class="pr-list-item"><span><b>${esc(j.title)}</b></span><span class="pr-chip" data-tone="${j.due <= day() ? 'danger' : 'mint'}">${due(j.due)}</span></div>`).join('')}<p class="more"><a href="jobs.html?hive=${hive.id}">Open these in Jobs</a></p></div>`) : el('<p class="empty">Nothing waiting for this hive.</p>'))
    drawPast()
  })

  function drawPast() {
    const list = records(hive.id)
    if (!list.length) return $('#past').replaceChildren(el('<p class="empty">No inspections yet.</p>'))
    const box = el(`<div class="pr-data-scroll" tabindex="0" role="region" aria-labelledby="past-title"><table class="pr-data"><thead><tr><th data-sort>Date</th><th data-sort="number">Brood</th><th data-sort="number">Honey</th><th data-sort="number">Mites</th><th data-sort>By</th><th><span class="sr">Actions</span></th></tr></thead><tbody></tbody></table></div>`)
    for (const r of list) {
      const n = tally(r.frames)
      const row = el(`<table><tbody><tr><td data-sort-value="${r.date}">${nice(r.date)}</td><td>${n.brood}</td><td>${n.honey}</td><td>${r.mites}</td><td>${esc(r.by)}</td><td><span class="row-tools"><a class="pr-button" data-tone="paper" href="inspect.html?hive=${hive.id}&edit=${r.id}" aria-label="Edit ${nice(r.date)}">Edit</a><button type="button" class="pr-button" data-tone="paper" aria-label="Delete ${nice(r.date)}">Delete</button></span></td></tr></tbody></table>`)
      $('button', row).onclick = async () => {
        const gone = { row: structuredClone(r), jobs: db.jobs.filter((j) => j.from === r.id && !j.done).map((j) => ({ ...j })) }
        const ok = await commit((d) => {
          d.inspections.splice(d.inspections.findIndex((x) => x.id === r.id), 1)
          for (const j of gone.jobs) d.jobs.splice(d.jobs.findIndex((x) => x.id === j.id), 1)
        })
        $('#past-title').tabIndex = -1
        $('#past-title').focus()
        if (ok) toast('Inspection deleted, with its open jobs.', { action: { label: 'Undo', run: () => commit((d) => { d.inspections.push(gone.row); d.jobs.push(...gone.jobs) }) } })
      }
      $('tbody', box).append($('tr', row))
    }
    $('#past').replaceChildren(box)
    sortable($('table', box))
  }
}
