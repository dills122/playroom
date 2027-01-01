import { always, eventually } from '@antithesishq/bombadil'
import { actions, extract, getFingerprint } from '@antithesishq/bombadil/browser'
export * from '@antithesishq/bombadil/browser/defaults/properties'

const ready = extract(({ document }) => document.body?.dataset.settled === 'yes')
const buttons = extract(({ document }) =>
  Array.from(document.querySelectorAll('button')).flatMap((button) => {
    const rect = button.getBoundingClientRect()
    const x = Math.round(rect.left + rect.width / 2)
    const y = Math.round(rect.top + rect.height / 2)
    if (!button.contains(document.elementFromPoint(x, y))) return []
    return [{ fingerprint: getFingerprint(button), point: { x, y } }]
  })
)
export const visit = actions(() =>
  ready.current ? buttons.current.map((Click) => ({ Click })) : ['Wait']
)

const observed = extract(({ document }) => {
  const text = document.querySelector('#audit')?.textContent
  if (!text || document.body.dataset.settled !== 'yes') return null
  const v = JSON.parse(text)
  return {
    group: v.group ?? 'missing',
    want: v.want,
    field: v.field,
    picked: v.picked.join(),
    tab: v.tabs.join(),
    panel: v.visible.join(),
    mirror: v.output,
    last: v.last,
    interrupted: v.interrupted,
    saves: v.saves === v.expectedSaves && v.history.join() === v.expectedHistory.join(),
  }
})

// All the controls can agree on the wrong choice. Check against the model.
export const responding = always(() =>
  eventually(() => observed.current !== null).within(5, 'seconds')
)
export const controlsAgree = always(() => {
  const r = observed.current
  return (
    r === null || [r.group, r.field, r.picked, r.tab, r.panel, r.mirror].every((v) => v === r.want)
  )
})
export const onlyNewVisitorChoicesSave = always(() => observed.current?.saves !== false)
export const redrawPreservesSave = always(() => observed.current?.interrupted !== true)
