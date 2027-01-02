import { always, eventually, next } from '@antithesishq/bombadil'
import { actions, extract, getFingerprint, type ActionTemplate } from '@antithesishq/bombadil/browser'
export * from '@antithesishq/bombadil/browser/defaults/properties'

// Real pointer events on the unmodified example. Predict the next selection
// from the previous hit rectangles, independently of the two Playroom controls.
const tree = extract(({ document, lastAction }) => {
  if (!document.documentElement.classList.contains('online') || document.readyState !== 'complete') return null
  const buttons = (selector: string) => Array.from(document.querySelectorAll<HTMLButtonElement>(selector))
  const rail = buttons('.rooms [data-room]')
  const pins = buttons('#pins button[data-key]')
  const views = buttons('[data-view]')
  const motion = buttons('#motion')[0]
  const selected = rail.filter(b => b.ariaPressed === 'true')
  const room = selected[0]?.dataset.room || ''
  const inside = views.some(b => b.dataset.view === 'inside' && b.ariaPressed === 'true')
  const opened = Array.from(document.querySelectorAll<SVGElement>('.door.open'), el => el.dataset.door)
  const closed = !!room && !opened.includes(room)
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.enter-pin, .enter-room'))
  const valid = rail.length === 6 && pins.length === 6 && selected.length <= 1 &&
    views.filter(b => b.ariaPressed === 'true').length === 1 &&
    rail.every(b => pins.some(p => p.dataset.key === b.dataset.room && p.ariaPressed === b.ariaPressed)) &&
    opened.length === (inside ? 6 : room && !closed ? 1 : 0) &&
    links.length === 2 && links.every(a => room && !closed
      ? !a.hidden && a.dataset.trip === room && a.pathname.endsWith('/' + room + '.html')
      : a.hidden && !a.hasAttribute('href')) &&
    motion.ariaPressed === String(document.documentElement.classList.contains('enabled'))
  const clicks = [...rail, ...pins, ...views, motion].flatMap(b => {
    const r = b.getBoundingClientRect()
    const point = { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }
    if (!b.contains(document.elementFromPoint(point.x, point.y))) return []
    return [{ key: b.dataset.key || b.id, click: { point, fingerprint: getFingerprint(b) } }]
  })
  const action = typeof lastAction === 'object' && lastAction
  const active = document.activeElement
  const keyboardRoom = active instanceof HTMLButtonElement && (rail.includes(active) || pins.includes(active))
    ? active.dataset.key ?? null : null
  return { valid, room, keyboardRoom, drawing: !!active?.matches('#pins button'),
    entry: active?.matches('.enter-pin') ? 'drawing' : active?.matches('.enter-room') ? 'directory' : null,
    enter: !!(action && 'PressKey' in action && action.PressKey.code === 13), closed, inside, moving: motion.ariaPressed === 'true', clicks,
    point: action && 'Click' in action ? action.Click.point : null,
    escape: !!(action && 'PressKey' in action && action.PressKey.code === 27) }
})

export const mounted = eventually(() => !!tree.current).within(5, 'seconds')
export const drawingAndDirectory = always(() => !tree.current || tree.current.valid)
export const intentMatches = always(() => {
  const before = tree.current
  if (!before) return true
  return next(() => {
    const after = tree.current
    if (!after) return false
    let { room, inside, closed, moving } = before
    if (after.escape) {
      room = ''
      closed = false
      if (before.entry && after.keyboardRoom !== before.room) return false
    } else if (after.enter) {
      if (!before.keyboardRoom) return false
      room = before.keyboardRoom === room && !closed ? '' : before.keyboardRoom
      closed = false
      if (room && after.entry !== (before.drawing ? 'drawing' : 'directory')) return false
    } else if (after.point) {
      const { x, y } = after.point
      const key = before.clicks.find(({ click }) => click.point.x === x && click.point.y === y)?.key
      if (!key) return false
      if (key === 'motion') moving = !moving
      else if (key === 'inside' || key === 'outside') {
        inside = key === 'inside'
        closed = !!room && !inside
      } else {
        room = key === room && !closed ? '' : key
        closed = false
      }
    }
    return after.room === room && after.inside === inside && after.closed === closed && after.moving === moving
  })
})
export const explore = actions(() => {
  if (!tree.current) return ['Wait']
  const choices: ActionTemplate[] = tree.current.clicks.map(({ click }) => ({ Click: click }))
  if (tree.current.keyboardRoom) choices.push({ PressKey: { code: 13 } })
  choices.push({ PressKey: { code: 27 } })
  return choices
})
