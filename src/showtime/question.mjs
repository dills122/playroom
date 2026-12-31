// A small retry loop for a native dialog. The host owns progress and rewards.
export function question(dialog, { title, lesson, complete, react, suffix = '' }) {
  const body = dialog.querySelector('[data-body]')
  const response = dialog.querySelector('[role=status]')
  const leave = dialog.querySelector('[data-dismiss]')
  dialog.querySelector('h2').textContent = title
  response.textContent = ''
  delete response.dataset.tone
  let hint, why
  if (Array.isArray(lesson)) {
    const [prompt, answers, right] = lesson
    hint = lesson[3]
    why = lesson[4]
    const p = document.createElement('p')
    p.textContent = prompt
    const row = document.createElement('div')
    row.className = 'pr-cluster'
    answers.forEach((text, i) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'pr-button'
      button.textContent = text
      button.toggleAttribute('data-correct', i === right)
      row.append(button)
    })
    body.replaceChildren(p, row)
  } else {
    hint = lesson.dataset.hint
    why = lesson.dataset.why
    body.replaceChildren(lesson.content.cloneNode(true))
  }
  if (leave) leave.textContent = leave.dataset.dismiss
  body.onclick = (event) => {
    const answer = event.target.closest('button')
    if (!answer) return
    const success = answer.hasAttribute('data-correct')
    response.textContent = success ? '★ ' + why + suffix : hint
    response.dataset.tone = success ? 'success' : 'hint'
    react?.(response, success ? 'stamp' : 'shake', { contain: 'auto' })
    if (!success) return
    body.onclick = null
    const label = complete?.() || 'Done'
    const next = leave || document.createElement('button')
    next.textContent = label
    if (leave) {
      for (const button of body.querySelectorAll('button')) button.hidden = true
    } else {
      next.type = 'button'
      next.className = 'pr-button'
      next.onclick = () => dialog.close()
      body.replaceChildren(next)
    }
    next.focus()
  }
  if (!dialog.open) dialog.showModal()
  body.querySelector('button')?.focus()
}
