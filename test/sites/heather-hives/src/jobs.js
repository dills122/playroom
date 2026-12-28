import { catalog } from 'playroom-theme/collection'
import { $, el, esc, toast, showErrors } from './ui.js'
import { db, watch, commit, uid } from './store.js'
import { hiveBy, KINDS, signBy, due, day, nice } from './data.js'

const params = new URLSearchParams(location.search)
const rows = () => db.jobs.map((j) => ({ id: j.id, name: j.title, title: j.title, hive: j.hive, hiveName: hiveBy(j.hive).name, kind: j.kind, kindName: KINDS[j.kind], state: j.done ? 'done' : 'open', due: j.due }))
const job = (id) => db.jobs.find((j) => j.id === id)

const list = catalog(rows(), {
  search: $('#q'), sort: $('#f-sort'), filters: { hive: $('#f-hive'), kind: $('#f-kind'), state: $('#f-state') },
  plurals: true, params, list: $('#jobs'), empty: $('#none'), render: draw,
  change(found) {
    history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''))
    $('#count').textContent = `${found.length} ${found.length === 1 ? 'job' : 'jobs'}`
    const narrowed = $('#q').value || $('#f-hive').value || $('#f-kind').value
    $('#none').innerHTML = narrowed ? '<p>No jobs match. Try fewer filters.</p>' : $('#f-state').value === 'done' ? '<p>Nothing ticked off yet.</p>' : '<p>All done. The bees will think of something.</p>'
  },
})
watch(() => list.replace(rows(), {}))

function draw(row) {
  const j = job(row.id), late = !j.done && j.due <= day()
  const li = el(`<li class="job" data-id="${j.id}"${j.done ? ' data-done' : ''}><label><input type="checkbox" class="tick" data-action="done"${j.done ? ' checked' : ''}><span><b>${esc(j.title)}</b><small><a href="hive.html?id=${j.hive}">${row.hiveName}</a> · ${row.kindName}${j.sign ? ` · <a href="guide.html#${j.sign}">${esc(signBy(j.sign).name)}</a>` : ''}</small></span></label><span class="pr-chip" data-tone="${j.done ? 'success' : late ? 'danger' : 'mint'}">${j.done ? 'Done ' + nice(j.done) : due(j.due)}</span><span class="row-tools"><button type="button" class="pr-button" data-tone="paper" data-action="edit" aria-label="Edit ${esc(j.title)}">Edit</button><button type="button" class="pr-button" data-tone="paper" data-action="delete" aria-label="Delete ${esc(j.title)}">Delete</button></span></li>`)
  $('input', li).onchange = (e) => tick(j.id, e.target.checked, li)
  $('[data-action=edit]', li).onclick = () => open(j)
  $('[data-action=delete]', li).onclick = () => remove(j.id, li)
  return li
}
// A row that leaves the list takes focus with it, so hand it to a neighbour.
function neighbour(li) { return (li.nextElementSibling || li.previousElementSibling)?.dataset.id }
function land(id, was) {
  if (document.querySelector(`[data-id="${was}"]`)) return
  const to = id && $(`[data-id="${id}"] input`)
  if (to) to.focus(); else { $('#count').tabIndex = -1; $('#count').focus() }
}
async function tick(id, on, li) {
  const next = neighbour(li), title = job(id).title
  const saved = commit(() => { job(id).done = on ? day() : '' })
  land(next, id)
  if (await saved) toast(on ? 'Done: ' + title : 'Back on the list: ' + title, { action: { label: 'Undo', run: () => commit(() => { if (job(id)) job(id).done = on ? '' : day() }) } })
}
async function remove(id, li) {
  const next = neighbour(li), gone = { ...job(id) }
  const saved = commit((d) => d.jobs.splice(d.jobs.findIndex((j) => j.id === id), 1))
  land(next, id)
  if (await saved) toast('Deleted: ' + gone.title, { action: { label: 'Undo', run: () => commit((d) => d.jobs.push(gone)) } })
}

const dialog = $('#job'), form = $('#job-form')
let editing = ''
function open(j) {
  editing = j?.id || ''
  $('#job-title').textContent = j ? 'Edit job' : 'Add a job'
  for (const k of ['title', 'hive', 'kind', 'due']) form.elements[k].value = j?.[k] ?? { title: '', hive: $('#f-hive').value || 'ling', kind: 'kit', due: day(1) }[k]
  showErrors(form, {})
  dialog.showModal()
}
$('#add').onclick = () => open()
$('[data-close]').onclick = () => dialog.close()
form.onsubmit = async (e) => {
  e.preventDefault()
  const v = Object.fromEntries(new FormData(form)), title = v.title.trim()
  if (!showErrors(form, { ...(title.length < 3 && { title: 'Say what needs doing, in a few words.' }), ...(!v.due && { due: 'Choose a day.' }) })) return
  dialog.close()
  const ok = await commit((d) => {
    const at = d.jobs.find((j) => j.id === editing)
    if (at) Object.assign(at, v, { title }); else d.jobs.push({ id: uid(), sign: '', from: '', done: '', ...v, title })
  })
  if (!ok) return
  const shown = list.visible.some((r) => r.title === title)
  toast((editing ? 'Job saved.' : 'Job added.') + (shown ? '' : ' It is hidden by your filters.'))
}
