import { whenReady } from 'playroom-theme/elements'
import { defineButton, defineCluster, defineConnected, defineControls, definePicker, defineSequence, defineStage, defineWindow, defineWorld } from 'playroom-theme/elements'

Object.assign(globalThis.Playroom ||= {}, { whenReady })
defineButton()
defineCluster()
defineConnected()
defineControls()
definePicker()
defineSequence()
defineStage()
defineWindow()
defineWorld()
