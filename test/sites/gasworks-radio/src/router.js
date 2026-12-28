import { createRouter, createWebHashHistory } from 'vue-router'
import Home from './pages/Home.vue'
import Shows from './pages/Shows.vue'
import Show from './pages/Show.vue'
import Request from './pages/Request.vue'
import Desk from './pages/Desk.vue'
import Log from './pages/Log.vue'
import Missing from './pages/Missing.vue'
import { nextTick } from 'vue'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: Home, meta: { title: 'On air' } },
    { path: '/shows', component: Shows, meta: { title: 'Shows' } },
    { path: '/shows/:id', component: Show, meta: { title: 'Show' } },
    { path: '/request', component: Request, meta: { title: 'Ask for a song' } },
    { path: '/desk', component: Desk, meta: { title: 'Running order' } },
    { path: '/log', component: Log, meta: { title: 'Played tonight' } },
    { path: '/:rest(.*)*', component: Missing, meta: { title: 'Page not found' } },
  ],
  scrollBehavior: (to, from, saved) => (to.path === from.path ? undefined : saved || { top: 0 }),
})
export const setTitle = (text) => { document.title = text + ' | Gasworks Radio 87.9' }
router.afterEach(async (to, from) => {
  if (to.path === from.path && from.matched.length) return
  setTitle(to.meta.title)
  if (!from.matched.length) return
  await nextTick()
  document.querySelector('main h1')?.focus({ preventScroll: true })
})
