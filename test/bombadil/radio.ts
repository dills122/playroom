import { always, eventually } from '@antithesishq/bombadil'
import {
  actions,
  extract,
  getFingerprint,
  type ActionTemplate,
} from '@antithesishq/bombadil/browser'
export * from '@antithesishq/bombadil/browser/defaults/properties'

// Click only the station buttons and demo controls. Keep navigation out of the test.
const controls = extract(({ document, window }) =>
  Array.from(document.querySelectorAll('#preview,#remount,tree-radio pr-picker button')).flatMap(
    (button) => {
      const box = button.getBoundingClientRect()
      const x = Math.round(box.x + box.width / 2),
        y = Math.round(box.y + box.height / 2)
      if (!button.contains(document.elementFromPoint(x, y))) return []
      return [{ fingerprint: getFingerprint(button), point: { x, y } }]
    }
  )
)
// Tab from the station buttons into the station menu and then into the
// visible episode menu. Never tab past a receiver into the guide links.
const keys = extract(({ document }) => {
  const node = document.activeElement
  if (node?.matches('tree-radio pr-picker button')) return [9]
  if (node?.matches('tree-radio select[data-pr-link=station]')) return [9, 38, 40]
  if (node?.matches('tree-radio select[data-pr-link=episode]')) return [38, 40]
  return []
})
export const tune = actions(() => {
  const choices: ActionTemplate[] = controls.current.map((Click) => ({ Click }))
  for (const code of keys.current) choices.push({ PressKey: { code } }, { PressKey: { code } })
  return choices.length ? choices : ['Wait']
})

const radio = extract(({ document }) => {
  if (document.readyState !== 'complete') return null
  const units = Array.from(document.querySelectorAll('tree-radio'))
  return units.map((unit) => ({
    station: unit.querySelector<HTMLSelectElement>('select[data-pr-link=station]')?.value ?? '',
    picked: Array.from(unit.querySelectorAll('button[aria-pressed=true]')).map((b) =>
      b.getAttribute('data-key')
    ),
    panels: Array.from(unit.querySelectorAll('section[data-pr-panel]:not([hidden])')).map((b) =>
      b.getAttribute('data-key')
    ),
    episodes: Array.from(unit.querySelectorAll('[data-pr-panel]')).every(
      (p) => p.querySelector('select')?.value === p.querySelector('output')?.value
    ),
  }))
})
export const mounted = eventually(() => radio.current?.length === 2).within(5, 'seconds')
export const bothMounted = always(() => radio.current === null || radio.current.length === 2)
export const linked = always(
  () =>
    radio.current === null ||
    radio.current.every(
      (r) =>
        r.station !== '' &&
        r.picked.length === 1 &&
        r.panels.length === 1 &&
        r.station === r.picked[0] &&
        r.station === r.panels[0] &&
        r.episodes
    )
)
