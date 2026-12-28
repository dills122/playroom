import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
import 'playroom-theme/studio.css'
import 'playroom-theme/collection.css'
import 'playroom-theme/stage.css'
import './style.css'
import {
  defineCatalog, defineCommand, defineData, defineDialog, defineFavorite,
  defineNav, definePicker, defineSplit, defineTabs, defineToast,
} from 'playroom-theme/elements'
import { createApp } from 'vue'
import App from './App.vue'
import { router } from './router.js'

// Register before Vue renders, so `:options` is set as a property and not an attribute.
for (const define of [defineCatalog, defineCommand, defineData, defineDialog, defineFavorite,
  defineNav, definePicker, defineSplit, defineTabs, defineToast]) define()

createApp(App).use(router).mount('#app')
