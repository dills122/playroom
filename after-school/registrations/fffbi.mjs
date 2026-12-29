import { whenReady } from 'playroom-theme/elements'
import { defineComposition, defineDialog, defineSequence, defineSidebar, defineTabs, defineWorkspace } from 'playroom-theme/elements'

Object.assign(globalThis.Playroom ||= {}, { whenReady })
defineComposition()
defineDialog()
defineSequence()
defineSidebar()
defineTabs()
defineWorkspace()
