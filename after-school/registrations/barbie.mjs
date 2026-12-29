import { whenReady } from 'playroom-theme/elements'
import { defineCluster, defineConnected, defineControls, defineGrid, definePager, definePicker, defineSequence, defineStack, defineWorkspace, defineWorld } from 'playroom-theme/elements'

Object.assign(globalThis.Playroom ||= {}, { whenReady })
defineCluster()
defineConnected()
defineControls()
defineGrid()
definePager()
definePicker()
defineSequence()
defineStack()
defineWorkspace()
defineWorld()
