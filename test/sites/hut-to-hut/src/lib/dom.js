import { root as base } from './root.js'
export const $ = (s, el = document) => el.querySelector(s)
export const $$ = (s, el = document) => [...el.querySelectorAll(s)]
/** Tiny element builder. Text is always set as text. */
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...kids.flat().filter((k) => k != null && k !== false))
  return el
}
const NS = 'http://www.w3.org/2000/svg'
export function s(tag, props = {}, ...kids) {
  const el = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v)
  el.append(...kids.flat())
  return el
}
export const url = (path) => base + path
export const hutUrl = (id) => base + 'huts/' + id + '.html'
export const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
/** Show an error beside a field, or clear it. Returns true when the field is fine. */
export function mark(input, message) {
  const note = document.getElementById(input.id + '-error')
  input.setAttribute('aria-invalid', String(!!message))
  if (!message) input.removeAttribute('aria-invalid')
  note.textContent = message || ''
  note.hidden = !message
  return !message
}
let toaster
export function toast(text, options) {
  toaster ??= document.querySelector('pr-toast')
  if (toaster.controller) { toaster.controller.dismiss(); toaster.controller.push(text, options) }
  else toaster.addEventListener('pr-ready', () => toaster.controller.push(text, options), { once: true })
}
export const undo = (text, run) => toast(text, { duration: 9000, action: { label: 'Undo', run } })
