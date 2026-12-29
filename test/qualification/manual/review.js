'use strict'

const candidate = window.playroomCandidate
const ready = typeof candidate?.version === 'string' && candidate.version.trim() &&
  typeof candidate.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(candidate.sha256)
const download = document.querySelector('#download')
const summary = document.querySelector('#progress')
const update = document.querySelector('#update')
const tasks = Array.from(document.querySelectorAll('details[name=tasks]'))
const confirmations = {
  'screen-reader': 'I tried both activities with a screen reader running.',
  phone: 'I tried the diary on a physical phone.',
  print: 'I tried printing on a physical printer.',
}
// No automatic saves. Only a deliberate, complete submission is evidence.
const results = new Map()
if (ready) {
  document.querySelector('#unavailable').hidden = true
  document.querySelector('#build').hidden = false
  document.querySelector('#candidate').textContent =
    'Candidate ' + candidate.version + ' · ' + candidate.sha256.slice(0, 12)
  document.querySelector('#digest').textContent = 'SHA-256 ' + candidate.sha256
}

function refresh() {
  summary.textContent = results.size + ' of ' + tasks.length + ' recorded'
  download.disabled = !results.size
  update.textContent = ''
}

for (const task of tasks) {
  const form = task.querySelector('form')
  form.append(document.querySelector('#fields').content.cloneNode(true))
  const badge = task.querySelector('.state')
  const feedback = task.querySelector('.feedback')
  const confirmation = form.elements.confirmed
  const outcome = form.elements.outcome
  const orientation = form.elements.orientation
  form.querySelector('.pr-choice span').textContent = confirmations[task.id]
  form.reset()
  form.querySelector('button').disabled = !ready
  form.addEventListener('input', (event) => {
    event.target.setCustomValidity('')
    orientation?.setCustomValidity('')
    if (event.target !== confirmation) confirmation.checked = false
    if (results.delete(task.id)) {
      badge.textContent = 'Pending'
      delete badge.dataset.result
      feedback.textContent = 'Changed. Record this check again.'
      refresh()
    }
  })
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (!ready) return
    const fields = {}
    for (const field of form.querySelectorAll('input:not([type=checkbox]), select, textarea')) {
      const value = field.value.trim()
      if (!value) {
        field.setCustomValidity('Enter the observed details.')
        field.reportValidity()
        return
      }
      fields[field.name] = value
    }
    if (orientation && outcome.value === 'passed' && orientation.selectedIndex !== 1) {
      orientation.setCustomValidity('Try both orientations before recording a pass.')
      orientation.reportValidity()
      return
    }
    const { outcome: status, notes, ...environment } = fields
    results.set(task.id, { status, notes, environment, recordedAt: new Date().toISOString() })
    badge.textContent = outcome.selectedOptions[0].textContent
    badge.dataset.result = status
    feedback.textContent = 'Recorded. Export JSON to keep it.'
    refresh()
  })
}

download.addEventListener('click', () => {
  if (!ready || !results.size) return
  const evidence = {
    version: candidate.version,
    sha256: candidate.sha256,
    exportedAt: new Date().toISOString(),
    checks: tasks.map(({ id }) => ({ id, ...(results.get(id) || { status: 'pending' }) })),
  }
  const blob = new Blob([JSON.stringify(evidence, null, 2) + '\n'], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = 'playroom-manual-' + candidate.sha256.slice(0, 12) + '.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  update.textContent = 'Download requested. Unrecorded tasks are listed as pending.'
})
