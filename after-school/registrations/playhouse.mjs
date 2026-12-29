import { whenReady } from 'playroom-theme/elements'
import { defineComposition, defineControls, defineCrumbs, defineGuide, definePager, definePicker, defineSequence, defineStorybook } from 'playroom-theme/elements'

Object.assign(globalThis.Playroom ||= {}, { whenReady })
defineComposition()
defineControls()
defineCrumbs()
defineGuide()
definePager()
definePicker()
defineSequence()
defineStorybook()
