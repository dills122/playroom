import { always, eventually } from '@antithesishq/bombadil'
import {
  actions,
  extract,
  getFingerprint,
  type ActionTemplate,
} from '@antithesishq/bombadil/browser'
export * from '@antithesishq/bombadil/browser/defaults/properties'

const step = extract(({ document }) => {
  const audit = document.querySelector('#audit')?.textContent
  return document.body?.dataset.settled === 'yes' && audit ? JSON.parse(audit) : null
})
const inputs = extract(({ document }) => {
  const modal = document.querySelector('dialog[open]')
  const buttons = Array.from(
    (modal || document.querySelector('#tools') || document).querySelectorAll(
      'button:enabled:not([data-skip])'
    )
  )
  const clicks = buttons.flatMap((button) => {
    const r = button.getBoundingClientRect()
    const x = Math.round(r.left + r.width / 2)
    const y = Math.round(r.top + r.height / 2)
    return button.contains(document.elementFromPoint(x, y))
      ? [{ fingerprint: getFingerprint(button), point: { x, y } }]
      : []
  })
  const tab = document.activeElement?.matches('[role=tab]')
  const menu = document.activeElement?.matches('pr-select select')
  const star = document.activeElement?.matches('button[data-guide]')
  if (!modal && document.activeElement?.matches('[data-test-arrows] button')) {
    return { clicks, keys: [37, 38, 39, 40, 13, 32] }
  }
  return { clicks, keys: modal ? [27] : tab ? [37, 39, 36, 35] : menu ? [38, 40] : star ? [32, 13] : [] }
})
export const interact = actions(() => {
  if (!step.current) return ['Wait']
  const { clicks, keys } = inputs.current
  const choices: ActionTemplate[] = clicks.map((Click) => ({ Click }))
  // Spend more turns on keyboard navigation after focus lands on a tab or a menu.
  if (keys.includes(38) || keys.includes(37)) choices.splice(keys.includes(13) ? 6 : 3)
  for (const code of keys) choices.push({ PressKey: { code } })
  return choices.length ? choices : ['Wait']
})

export const mounted = eventually(() => step.current !== null).within(3, 'seconds')
export const responding = always(() => eventually(() => step.current !== null).within(5, 'seconds'))
export const noComponentErrors = always(() => !step.current?.errors.length)
export const selectionMatches = always(() => !step.current?.results.selection)
export const reportsMatch = always(() => !step.current?.results.reports)
export const ownershipMatches = always(() => !step.current?.results.ownership)
export const focusMatches = always(() => !step.current?.results.focus)
export const bindingsMatch = always(() => !step.current?.results.bindings)
export const persistenceMatches = always(() => !step.current?.results.persistence)
export const geometryMatches = always(() => !step.current?.results.geometry)
export const targetsMatch = always(() => !step.current?.results.targets)
export const progressMatches = always(() => !step.current?.results.progress)
export const fitMatches = always(() => !step.current?.results.fit)
export const motionMatches = always(() => !step.current?.results.motion)
export const travelMatches = always(() => !step.current?.results.travel)
