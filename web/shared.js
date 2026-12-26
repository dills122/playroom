'use strict'
// Shared helpers for the examples only. Each site owns its data and URL fragments.
const $ = (id) => document.getElementById(id)
const all = (selector) => Array.from(document.querySelectorAll(selector))
function downloadCanvas(canvas, name) {
  const a = document.createElement('a')
  a.download = name + '.png'
  a.href = canvas.toDataURL('image/png')
  a.click()
}
function choose(items) {
  return items[Math.floor(Math.random() * items.length)]
}
