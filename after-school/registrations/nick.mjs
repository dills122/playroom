import { whenReady } from 'playroom-theme/elements'
import { defineCatalog, defineDialog, defineFavorite, defineSequence } from 'playroom-theme/elements'

Object.assign(globalThis.Playroom ||= {}, { whenReady })
defineCatalog()
defineDialog()
defineFavorite()
defineSequence()
