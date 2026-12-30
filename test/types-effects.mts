import { coverEffect, zoomTo, type EffectResult, type CoverEffect } from 'playroom-theme/effects'
import { travel } from 'playroom-theme/travel'
import 'playroom-theme/effects.js'

const dial: CoverEffect = coverEffect('dial')
travel(document, { ...dial })
const panels = Playroom.coverEffect('gate', { effect: 'split' })
const controller = travel(document, {
  cover: panels.cover,
  async leave({ link, signal }) {
    const zoom = zoomTo(document.body, link, { signal, maxScale: 4, holdDrawing: true })
    const result: EffectResult = await panels.leave({ duration: 380, delay: 100, signal })
    if (result === 'cancelled') zoom.reset()
  },
  arrive: panels.arrive,
  reset: panels.reset,
})
controller.destroy()

// @ts-expect-error Misspelled effects shouldn't silently fall back to CSS.
coverEffect('gate', { effect: 'curtains' })
// @ts-expect-error Timing is in milliseconds.
panels.leave({ duration: '1s' })
// @ts-expect-error The target must be an element.
zoomTo(document.body, '.pin')
