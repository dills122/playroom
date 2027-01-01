'use strict'
// Every club has one composition, one row of targets and one status line.
const $ = (id) => document.getElementById(id)
const board = $('board')
const pads = [...board.querySelectorAll('.pr-anchor')]
const tell = (text) => ($('msg').textContent = text)

function arrange(layout) {
  // Preserve the fixed artwork scale unless the scene specifies adaptive targets.
  return Playroom.direction(board, { fit: { mode: 'contain', smart: false }, budget: 22, ...layout })
}
