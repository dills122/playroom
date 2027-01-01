import { defineToast, defineDialog, whenReady } from 'playroom-theme/elements'
import { watch, openJobs, startOver, slot } from './store.js'

export const $ = (q, root = document) => root.querySelector(q)
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild }

defineToast()
defineDialog()
const host = $('pr-toast')
export function toast(text, options) {
  whenReady([host], queue => queue.push(text, options))
}

watch(() => {
  const n = openJobs().length, badge = $('#badge')
  badge.textContent = n
  badge.hidden = !n
  badge.setAttribute('aria-label', n + ' open')
})

const reset = $('#reset')
const opener = $('#start-over')
whenReady([reset], dialog => {
  opener.disabled = false
  opener.onclick = () => dialog.open()
})
$('[data-reset]').onclick = async () => {
  const ok = await startOver()
  reset.controller.close()
  toast(ok ? 'Back to the starter records.' : 'Another tab has newer records. Load them first, then start over.')
}

/** Mark fields in a form. `errors` maps a field name to a message. Returns true if clean. */
export function showErrors(form, errors) {
  let first
  for (const old of form.querySelectorAll('.pr-error[data-for]')) {
    const m = errors[old.dataset.for]
    old.textContent = m || ''
    const field = form.querySelector(`[name="${old.dataset.for}"]`)
    if (!field) continue
    if (m) { field.setAttribute('aria-invalid', 'true'); field.setAttribute('aria-describedby', old.id); first ??= field }
    else { field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby') }
  }
  first?.focus()
  return !first
}
export { slot }
