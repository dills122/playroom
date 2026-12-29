import { whenReady } from 'playroom-theme/elements'
import { defineControls, defineDirection, defineGrille, definePager, definePicker, defineReadout, defineSequence, defineStorybook } from 'playroom-theme/elements'

Object.assign(globalThis.Playroom ||= {}, { whenReady })
defineControls()
defineDirection()
defineGrille()
definePager()
definePicker()
defineReadout()
defineSequence()
defineStorybook()
