import { always, eventually, next } from '@antithesishq/bombadil'
import {
  actions,
  extract,
  getFingerprint,
  type ActionTemplate,
} from '@antithesishq/bombadil/browser'
export * from '@antithesishq/bombadil/browser/defaults/properties'

// Run the published Little Plot page without adding event listeners or test hooks.
const plot = extract(({ document, lastAction }) => {
  if (document.readyState !== 'complete') return null
  const buttons = (selector: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(selector))
  const tools = buttons('#seeds button')
  const beds = buttons('#plot button')
  const progress = document.querySelector('progress')
  const names = ['Carrot', 'Tomato', 'Lettuce', 'Empty']
  const selected = tools.filter(button => button.ariaPressed === 'true')
  const tabStops = beds.filter(button => button.tabIndex === 0)
  const focus = beds.findIndex(button => button === document.activeElement)
  const cells = beds.map((button, i) =>
    names.findIndex(name => button.ariaLabel === 'Square ' + (i + 1) + ', ' + name)
  )
  const counts = names.map((name, i) => name + ' · ' + cells.filter(value => value === i).length)
  const valid = tools.length === 4 && selected.length === 1 && beds.length === 12 &&
    tabStops.length === 1 && (focus < 0 || tabStops[0] === beds[focus]) &&
    beds.every((button, i) => cells[i] >= 0 && !!button.querySelector('svg') === (cells[i] !== 3)) &&
    progress?.max === 12 && progress.value === cells.filter(value => value !== 3).length &&
    document.querySelector('#count')?.textContent === counts.join('　')
  const clicks = [...tools, ...beds].flatMap((button, index) => {
    const r = button.getBoundingClientRect()
    const point = { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
    if (!button.contains(document.elementFromPoint(point.x, point.y))) return []
    return [{ index, click: { point, fingerprint: getFingerprint(button) } }]
  })
  const action = typeof lastAction === 'object' && lastAction
  return {
    valid, cells, focus, clicks,
    tool: tools.indexOf(selected[0]),
    point: action && 'Click' in action ? action.Click.point : null,
    key: action && 'PressKey' in action ? action.PressKey.code : null,
  }
})

export const planted = eventually(() => !!plot.current).within(5, 'seconds')
export const labelsAndCounts = always(() => plot.current === null || plot.current.valid)

// A count alone can't distinguish "planted the right crop" from "planted in the right square".
export const intentMatches = always(() => {
  const before = plot.current
  if (!before) return true
  return next(() => {
    const after = plot.current
    if (!after) return false
    let { focus, tool } = before
    const cells = before.cells.slice()
    if (after.point) {
      const { x, y } = after.point
      const hit = before.clicks.find(({ click }) => click.point.x === x && click.point.y === y)
      if (!hit) return false
      if (hit.index < 4) {
        tool = hit.index
        focus = -1
      } else {
        focus = hit.index - 4
        cells[focus] = tool
      }
    } else if (after.key !== null) {
      if (focus < 0) return false
      if (after.key === 37 && focus % 4 !== 0) focus--
      if (after.key === 39 && focus % 4 !== 3) focus++
      if (after.key === 38 && focus >= 4) focus -= 4
      if (after.key === 40 && focus < 8) focus += 4
      if (after.key === 32 || after.key === 13) cells[focus] = tool
    }
    return after.focus === focus && after.tool === tool && after.cells.join() === cells.join()
  })
})

export const tend = actions(() => {
  const state = plot.current
  if (!state) return ['Wait']
  const choices: ActionTemplate[] = state.clicks.map(({ click }) => ({ Click: click }))
  if (state.focus !== -1)
    for (const code of [37, 38, 39, 40, 32, 13]) choices.push({ PressKey: { code } })
  return choices.length ? choices : ['Wait']
})
