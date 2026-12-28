// The house illustration: numbered shoe soles and dashed paths, drawn from the same step data people practise with.
;(() => {
  const FLOOR = 110
  const does = {
    forward: ['Step forward onto your', 'foot'], back: ['Step back onto your', 'foot'],
    side: ['Step to the side onto your', 'foot'], close: ['Close your', 'foot beside the other'],
    place: ['Replace your weight on your', 'foot where it stands'], touch: ['Draw your', 'foot in and touch, no weight'],
  }
  const swap = { forward: 'back', back: 'forward' }

  Floor.walk = function (id, role = 'lead') {
    const dance = Floor.dances[id]
    const flip = role === 'follow'
    const spot = (foot, x, y) => flip ? { foot: foot === 'L' ? 'R' : 'L', x: 100 - x, y: FLOOR - y } : { foot, x, y }
    const start = Object.entries(dance.start).map(([foot, [x, y]]) => spot(foot, x, y))
    const steps = dance.steps.map(([foot, x, y, move, beats], i) => {
      const step = spot(foot, x, y)
      const [before, after] = does[(flip && swap[move]) || move]
      const side = step.foot === 'L' ? 'left' : 'right'
      const count = dance.beats === 2 ? (beats === 2 ? 'slow' : 'quick') : { 1: '', 0.5: 'half-beat' }[beats]
      return { ...step, n: i + 1, beats, count, text: `${before} ${side} ${after}.` }
    })
    return { start, steps }
  }

  const sole = '<path d="M0-15C6-15 7.4-7 5.2 1.6L-4.6 1.6C-6.6-5-6-15 0-15Z"/><path d="M-4.2 4H4.6C5.2 10 4 14 .2 14S-4.8 10-4.2 4Z"/>'
  function foot(s, cls, label) {
    return `<g class="sole ${cls}" data-foot="${s.foot}" transform="translate(${s.x} ${s.y})">` +
      `<g transform="scale(${s.foot === 'L' ? -1 : 1} 1)">${sole}</g>` +
      (label ? `<text y="-3.4">${label}</text>` : '') + '</g>'
  }

  // `at` is the current step index. Leave it out to show the whole figure at once.
  Floor.diagram = function (id, { role = 'lead', at, title } = {}) {
    const { start, steps } = Floor.walk(id, role)
    const last = Object.fromEntries(start.map((s) => [s.foot, s]))
    let lines = '', soles = ''
    steps.forEach((s, i) => {
      const from = last[s.foot]
      const state = at === undefined ? 'done' : i === at ? 'now' : i < at ? 'done' : 'next'
      if (from.x !== s.x || from.y !== s.y)
        lines += `<path class="${state}" d="M${from.x} ${from.y}Q${(from.x + s.x) / 2 + (s.y - from.y) * 0.14} ${(from.y + s.y) / 2 - Math.abs(s.x - from.x) * 0.2} ${s.x} ${s.y}"/>`
      last[s.foot] = s
      // The current sole is drawn last, so it sits on top where feet come back to the same boards.
      if (state !== 'now') soles += foot(s, state, s.n)
    })
    if (at !== undefined && steps[at]) soles += foot(steps[at], 'now', steps[at].n)
    const uncovered = (a) => !steps.some((b, i) => (at === undefined || i <= at) && b.foot === a.foot && b.x === a.x && b.y === a.y)
    const boards = [22, 44, 66, 88].map((y) => `M-150 ${y}H250`).join('') + 'M30 0V22M-60 0V22M150 0V22M72 22V44M-25 22V44M190 22V44M18 44V66M-90 44V66M125 44V66M60 66V88M-40 66V88M160 66V88M36 88V110M-75 88V110M135 88V110'
    return `<svg class="floor" viewBox="0 0 100 ${FLOOR}" ${title ? `role="img" aria-label="${title}"` : 'aria-hidden="true"'}>` +
      `<path class="boards" d="${boards}"/><g class="paths">${lines}</g>${start.filter(uncovered).map((s) => foot(s, 'start')).join('')}${soles}</svg>`
  }
})()
