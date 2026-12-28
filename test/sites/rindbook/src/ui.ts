import { toastQueue } from 'playroom-theme/studio'
import type { PlayroomTags } from 'playroom-theme/elements'
import type { CheeseId, Stage } from './domain'

export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!
const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => entities[c])
export const art = (id: CheeseId, cls = 'size-8 shrink-0') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#art-${id}"/></svg>`
const tones: Record<Stage, string> = { Young: 'sky', Ripening: 'sky', Ready: 'mint', 'Past best': 'rose', 'On hold': 'danger', Reserved: 'primary', Sent: 'success' }
export const chip = (s: Stage) => `<span class="pr-chip whitespace-nowrap" data-tone="${tones[s]}">${s}</span>`
export const wheelLink = (id: string) => `<a class="link" href="#wheel/${id}">${id}</a>`

/** Redraw a region and put focus back on the control with the same id or data-key. */
export function paint(root: HTMLElement, html: string) {
  const a = document.activeElement as HTMLElement | null
  const held = a && a !== root && root.contains(a) ? a : null
  const find = held?.id ? '#' + CSS.escape(held.id) : held?.dataset.key ? `[data-key="${CSS.escape(held.dataset.key)}"]` : ''
  root.innerHTML = html
  if (held) {
    const next = (find && root.querySelector<HTMLElement>(find)) || root.querySelector<HTMLElement>('h1, h2')
    if (next && !next.matches('a, button, input, select, textarea')) next.tabIndex = -1
    next?.focus({ preventScroll: true })
  }
}

type DialogTag = PlayroomTags['pr-dialog']
export const openDialog = (id: string) => (document.getElementById(id) as DialogTag).controller?.open()
export const closeDialog = (id: string) => (document.getElementById(id) as DialogTag).controller?.close()

let queue: ReturnType<typeof toastQueue> | undefined
const toastEl = document.getElementById('toast') as PlayroomTags['pr-toast']
/** Show a message. With an undo, give people eight seconds to use it. */
export function say(text: string, undo?: () => void) {
  queue ??= toastEl.controller
  queue?.dismiss()
  queue?.push(text, undo ? { duration: 8000, dismiss: true, action: { label: 'Undo', run: undo } } : {})
}

/** Write field errors and a linked summary. Returns true when there are none. */
export function showErrors(prefix: string, errors: Record<string, string>, fields: string[], focus = true) {
  for (const f of fields) {
    const input = document.getElementById(`${prefix}-${f}`)
    if (input) { if (errors[f]) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid') }
    const out = document.getElementById(`${prefix}-${f}-error`)
    if (out) out.textContent = errors[f] ?? ''
  }
  const list = Object.entries(errors).filter(([, v]) => v)
  const box = document.getElementById(`${prefix}-errors`)
  if (box) {
    box.hidden = !list.length
    box.innerHTML = list.length ? `<p>Fix ${list.length === 1 ? 'this' : 'these'} first:</p><ul class="list-disc ps-5">${list.map(([f, v]) => `<li><button type="button" class="underline cursor-pointer text-start" data-act="goto" data-to="${prefix}-${f}">${esc(v)}</button></li>`).join('')}</ul>` : ''
  }
  if (list.length && focus) (box ?? document.getElementById(`${prefix}-${list[0][0]}`))?.focus()
  return !list.length
}
export const num = (s: string) => (/^\d+([.,]\d+)?$/.test(s.trim()) ? Number(s.trim().replace(',', '.')) : NaN)
