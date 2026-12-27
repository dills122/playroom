import { archedTitle, sceneDial, turnPage, thread } from 'playroom-theme/art'
import type { SelectionHandle, ThreadOptions } from 'playroom-theme/art'
import cjs = require('playroom-theme/art.js')

const board = document.createElement('div')
const arc = archedTitle(board, { size: 48, rise: 31 })
arc.destroy()
const dial: SelectionHandle = sceneDial(board, {
  start: -65,
  sweep: 130,
  items: board.querySelectorAll('button'),
  change: (index, button) => {
    button.value = String(index)
  },
})
const pages = turnPage(board, { loop: true, change: (_i, panel) => panel.focus() })
const selected: boolean = pages.select(dial.index)
const options: ThreadOptions = { material: 'vine', sag: selected ? 12 : -12 }
thread(board, options).refresh()
cjs.thread(board, options).destroy()
// @ts-expect-error Thread material must be a supported drawing.
thread(board, { material: 'lightning' })
// @ts-expect-error Station indexes are numbers.
dial.select('3')
