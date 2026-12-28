import { saveSlot, pages, path } from 'playroom-theme/progress'
import { grid, picker, react } from 'playroom-theme/playroom'
import { guide } from 'playroom-theme/guide'
import { $, el, esc, showErrors } from './ui.js'
import { db, commit, uid } from './store.js'
import { hiveBy, SIGNS, signBy, FRAME_KINDS, WEATHER, QUEEN, TEMPER, tally, judge, day, nice, due } from './data.js'
import { weatherScene, doorScene, queenScene, miteScene, cutaway, frameArt, marn, signArt } from './art.js'

const q = new URLSearchParams(location.search)
const hive = hiveBy(q.get('hive')), editing = q.get('edit')
const old = editing && db.inspections.find((r) => r.id === editing && r.hive === hive?.id)
if (!hive || (editing && !old)) {
  $('#walk').hidden = true
  $('#missing').hidden = false
  if (hive) { $('#missing-text').textContent = 'That inspection has been deleted.'; $('#back').href = 'hive.html?id=' + hive.id }
} else walk()

function walk() {
  const STEPS = ['arrive', 'entrance', 'frames', 'queen', 'mites', 'close']
  const form = $('#walk')
  const blank = { by: db.me, date: day(), weather: '', queen: '', frames: Array(10).fill(''), temper: 2, mites: '', signs: [], notes: '', reached: 0 }
  // An edit is a short visit, so its draft lives in this tab. A new inspection survives a closed browser.
  const draft = saveSlot('heather-hives.draft.' + (editing || hive.id), old ? { ...blank, ...pick(old), reached: 5 } : blank, { ...(old && { storage: sessionStorage }), validate: (d) => Array.isArray(d.frames) && d.frames.length === 10 && Array.isArray(d.signs) })
  const d = draft.data
  function pick(r) { return Object.fromEntries(Object.keys(blank).filter((k) => k in r).map((k) => [k, structuredClone(r[k])])) }

  document.title = `${old ? 'Edit inspection' : 'Inspecting'} ${hive.name} · Harrowmoor Bee Club`
  $('#which').textContent = `${hive.name}${old ? ' · editing ' + nice(old.date) : ''}`
  $('#back').textContent = hive.name
  $('#back').href = 'hive.html?id=' + hive.id
  $('#marn').src = 'data:image/svg+xml,' + encodeURIComponent(marn())
  if (draft.restored && !old) $('#draft').hidden = false
  $('#fresh').onclick = () => { draft.reset(); location.replace(location.pathname + location.search); location.reload() }
  form.elements.date.max = day()

  // Signs come from the field guide, so the two always agree.
  for (const box of form.querySelectorAll('[data-signs]')) {
    const where = box.dataset.signs
    box.append(...SIGNS.filter((s) => s.where === where || (where === 'Kit' && s.where === 'Bees')).filter((s) => s.id !== 'queen').map((s) => el(`<label class="pr-choice"><input type="checkbox" name="signs" value="${s.id}">${s.name}</label>`)))
  }
  const pocket = SIGNS.filter((s) => db.pins.includes(s.id))
  $('#pocket').append(pocket.length ? el(`<details class="pocket" open><summary>Your pinned signs</summary>${pocket.map((s) => `<details class="pin"><summary>${signArt[s.id]()}<span>${s.name}</span></summary><p>${s.look} <b>${s.next}</b></p></details>`).join('')}</details>`) : el('<p class="small">Pin a <a href="guide.html">field sign</a> and it will wait for you here.</p>'))

  // Put the draft on the page.
  for (const f of ['by', 'date', 'mites', 'temper', 'notes', 'weather', 'queen']) form.elements[f].value = d[f]
  for (const box of form.querySelectorAll('[name=signs]')) box.checked = d.signs.includes(box.value)

  let fill = 'brood'
  const kinds = Object.entries(FRAME_KINDS)
  $('#fillings').append(...kinds.map(([k, t]) => el(`<button type="button" class="pr-swatch" data-k="${k}">${frameArt(k)}<span>${t}</span></button>`)))
  picker($('#fillings'), 0, (i) => (fill = kinds[i][0]))
  const rack = $('#rack')
  rack.append(...d.frames.map((_, i) => el(`<button type="button" data-i="${i}"></button>`)))
  grid(rack, 5)
  rack.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    d.frames[b.dataset.i] = fill
    changed()
    react(b, 'pop')
  })
  const drawRack = () => {
    ;[...rack.children].forEach((b, i) => {
      const k = d.frames[i]
      if (b.dataset.kind === k) return
      b.dataset.kind = k
      b.innerHTML = (k ? frameArt(k) : '<i aria-hidden="true">?</i>') + `<span>${i + 1}</span>`
      b.setAttribute('aria-label', `Frame ${i + 1}, ${k ? FRAME_KINDS[k].toLowerCase() : 'not marked'}`)
    })
    const n = tally(d.frames), left = d.frames.filter((f) => !f).length
    const sum = kinds.filter(([k]) => n[k]).map(([k, t]) => `${n[k]} ${t.toLowerCase()}`).join(', ')
    $('#rack-sum').textContent = left === 10 ? 'No frames marked yet.' : sum + (left ? `. ${left} to go.` : '. All ten done.')
  }

  let step = 0
  const say = guide($('#say'), { portrait: null })
  const TALK = [
    ['Light the smoker first. Tell me who you are and what the sky is doing.', 'Rain, or colder than a cardigan? Leave them shut and come back.', 'Stand behind the hive. In front is their runway.'],
    ['Two minutes here can save you opening the box.', 'Loaded back legs mean there are young to feed.', 'Bees wrestling at the door? Look for wasps.'],
    ['Lift the end frame out first so you have room to work.', 'Brood looks like biscuit. Honey looks like white wax. Pollen is every other colour.', 'Hold each frame over the box. If she falls, she falls home.'],
    ['Eggs are enough. You do not have to find her.', 'Put the sun over your shoulder and look to the bottom of the cells.', 'Peanut shapes on the lower edge? Tell me at once.'],
    ['Mites look like tiny red-brown buttons, wider than long.', 'Tray in for three days with 18 mites on it? That is 6 a day.', 'More than 10 a day and we treat.'],
    ['Read it back before you walk down. You will not remember by the gate.', 'The jobs at the bottom go on the club list when you save.'],
  ]
  let hint = 0
  $('#hint').onclick = () => say.hint(TALK[step][1 + (hint++ % (TALK[step].length - 1))])

  const scene = $('#scene')
  function drawScene() {
    const html = [() => weatherScene(d.weather, hive.paint), () => doorScene(d.signs), null, () => queenScene(d.queen, d.signs), () => miteScene(Number(d.mites)), null][step]
    scene.hidden = !html
    if (html) scene.innerHTML = html()
  }
  function drawReview() {
    const r = record(), n = tally(d.frames)
    const row = (i, t, v) => `<div><dt>${t}</dt><dd>${v}</dd><dd><a href="#${STEPS[i]}" aria-label="Change ${t.toLowerCase()}">Change</a></dd></div>`
    const s = (w) => d.signs.filter((x) => w.includes(signBy(x).where)).map((x) => signBy(x).name).join(', ') || 'Nothing noted'
    $('#review').innerHTML = row(0, 'Visit', `${esc(d.by) || 'No name'}, ${d.date ? nice(d.date) : 'no date'}, ${(WEATHER[d.weather] || 'no weather').toLowerCase()}`) + row(1, 'Entrance', s(['Entrance'])) + row(2, 'Frames', kinds.map(([k, t]) => `${n[k]} ${t.toLowerCase()}`).join(', ')) + row(3, 'Queen', `${QUEEN[d.queen] || 'Not answered'}. ${s(['Comb'])}`) + row(4, 'Mites', `${d.mites === '' ? 'Not counted' : d.mites + ' a day'}. ${TEMPER[d.temper]}.`)
    const jobs = judge(r)
    $('#will').innerHTML = jobs.length ? `<h2 class="small-title">Saving will add</h2>${jobs.map((j) => `<p class="pr-list-item"><b>${esc(j.title)}</b><span class="pr-chip" data-tone="sky">${due(j.due)}</span></p>`).join('')}` : '<p class="pr-notice" data-tone="success">Nothing here needs a job.</p>'
  }
  const record = () => ({ id: old?.id || '', hive: hive.id, by: d.by.trim(), date: d.date, weather: d.weather, queen: d.queen, frames: [...d.frames], temper: Number(d.temper), mites: Number(d.mites) || 0, signs: [...d.signs], notes: d.notes.trim() })

  function changed() {
    draft.save()
    drawRack()
    drawScene()
    $('#temper').textContent = TEMPER[d.temper]
    if (step === 5) drawReview()
  }
  form.addEventListener('input', (e) => {
    const f = e.target
    if (f.name === 'signs') { const i = d.signs.indexOf(f.value); if (f.checked && i < 0) d.signs.push(f.value); else if (!f.checked && i >= 0) d.signs.splice(i, 1) }
    else if (f.name) d[f.name] = f.value
    changed()
  })

  const check = [
    () => ({ ...(!d.by.trim() && { by: 'Add your name so the next person knows who to ask.' }), ...((!d.date && { date: 'Choose the day you opened the hive.' }) || (d.date > day() && { date: 'That day has not happened yet.' })), ...(!d.weather && { weather: 'Choose the weather.' }) }),
    () => ({}), () => (d.frames.includes('') ? { frames: 1 } : {}),
    () => (d.queen ? {} : { queen: 'Choose one.' }),
    () => (d.mites === '' ? { mites: 'Enter a number. Zero is fine.' } : !/^\d+$/.test(d.mites) || Number(d.mites) > 300 ? { mites: 'Use a whole number from 0 to 300.' } : {}),
    () => ({}),
  ]
  const SEC = STEPS.map((s) => $(`[data-page=${s}]`))
  function valid(i) {
    const errors = check[i]()
    if (errors.frames) {
      const at = d.frames.indexOf('')
      $('#rack-sum').textContent = `${d.frames.filter((f) => !f).length} unmarked. Mark every frame, even the empty ones.`
      rack.children[at].focus()
      react(rack, 'shake')
      return false
    }
    return showErrors(SEC[i], errors)
  }

  const trail = path($('#steps'), { ordered: true, done: Array.from({ length: Math.min(d.reached, 5) }, (_, i) => i), onSelect: (i) => (location.hash = STEPS[i]) })
  const clamp = (hash) => { const i = STEPS.indexOf(hash); return i < 0 || i > d.reached ? d.reached : i }
  if (!STEPS.includes(location.hash.slice(1))) history.replaceState(null, '', '#' + STEPS[old ? 0 : clamp('')])
  pages(form, {
    resolve: (hash) => STEPS[clamp(hash)],
    change(name) {
      step = STEPS.indexOf(name)
      hint = 0
      if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name)
      trail.select(step)
      say.say(TALK[step][0])
      $('#prev').disabled = !step
      $('#go').textContent = step === 5 ? (old ? 'Save changes' : 'Save inspection') : 'Next'
      $('#where').textContent = `${step + 1} of 6`
      drawScene()
      if (step === 5) drawReview()
    },
  })
  $('#temper').textContent = TEMPER[d.temper]
  drawRack()
  $('#prev').onclick = () => (location.hash = STEPS[step - 1])
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    if (step < 5) {
      if (!valid(step)) return
      trail.complete(step)
      d.reached = Math.max(d.reached, step + 1)
      draft.save()
      location.hash = STEPS[step + 1]
      return
    }
    const bad = STEPS.findIndex((_, i) => Object.keys(check[i]()).length)
    if (bad >= 0) { addEventListener('hashchange', () => setTimeout(() => valid(bad)), { once: true }); location.hash = STEPS[bad]; return }
    const go = $('#go')
    go.disabled = true
    const r = record()
    r.id ||= uid()
    const ok = await commit((data) => {
      const at = data.inspections.findIndex((x) => x.id === r.id)
      if (at < 0) data.inspections.push(r); else data.inspections[at] = r
      data.me = r.by
      // An edited inspection replaces the jobs it raised, but never the finished ones.
      for (let i = data.jobs.length; i--;) if (data.jobs[i].from === r.id && !data.jobs[i].done) data.jobs.splice(i, 1)
      const kept = data.jobs.filter((j) => j.from === r.id).map((j) => j.title)
      data.jobs.push(...judge(r).filter((j) => !kept.includes(j.title)).map((j) => ({ id: uid(), hive: hive.id, ...j, done: '', from: r.id })))
    })
    go.disabled = false
    if (!ok) return ($('#save-error').textContent = 'That did not save. Your answers are still here. See the message at the top of the page.')
    draft.reset()
    location.replace(`hive.html?id=${hive.id}&saved=${r.id}`)
  })
}
