<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SHOWS } from './data.js'
import { desk, me, pile, seat, sit, toast, current } from './store.js'

const route = useRoute()
const router = useRouter()
const links = [
  ['/', 'On air'], ['/shows', 'Shows'], ['/request', 'Ask for a song'], ['/desk', 'Running order'], ['/log', 'Played tonight'],
]
const here = (to) => (to === '/' ? route.path === '/' : route.path.startsWith(to))
const finder = ref(null)
const setToast = (el) => { toast.value = el }
const finderOptions = {
  run(id) {
    if (id === 'seat') {
      sit(seat.role === 'Presenter' ? 'Producer' : 'Presenter')
      router.push('/desk')
    } else router.push(id)
  },
}
addEventListener('keydown', (e) => {
  if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.target.closest?.('input,textarea,select,dialog') || document.querySelector('dialog[open]')) return
  e.preventDefault()
  finder.value.controller?.open()
})
const broken = computed(() => {
  const states = [desk, pile, me].map((s) => s.status.value)
  if (states.includes('memory')) return 'This browser is not letting us save. Changes will last until you close this tab.'
  if (states.includes('invalid')) return 'Something saved here could not be read, so you are seeing the original evening. Your next change will replace the damaged copy.'
  return ''
})
</script>

<template>
  <a class="skip" href="#main" @click.prevent="$refs.main.focus()">Skip to content</a>
  <header class="top">
    <a class="mark" href="#/" aria-label="Gasworks Radio 87.9, home">
      <span class="lamp" :class="{ lit: current }" aria-hidden="true"></span>
      <span>Gasworks Radio</span> <span class="freq">87.9</span>
    </a>
    <pr-nav>
      <nav class="pr-nav" data-layout="scroll" aria-label="Main">
        <a v-for="[to, text] in links" :key="to" :href="'#' + to" :aria-current="here(to) ? 'page' : undefined">{{ text }}</a>
      </nav>
    </pr-nav>
    <button type="button" class="pr-button find" data-tone="paper" @click="finder.controller?.open()">Find <kbd aria-hidden="true">/</kbd></button>
  </header>

  <p v-if="broken" class="pr-notice band" data-tone="warning" role="alert">{{ broken }}</p>
  <p v-if="desk.dirty.value && route.path !== '/desk'" class="pr-notice band" data-tone="warning" role="status">
    You have running order changes that the other desk cannot see yet. <a href="#/desk">Go and share them</a>
  </p>

  <main id="main" ref="main" tabindex="-1">
    <router-view :key="route.path" />
  </main>

  <footer class="foot">
    <p><strong>Gasworks Radio</strong>, Unit 3, the old meter house, Tallow Wharf. Run by forty volunteers and one paid caretaker.</p>
    <p>This is an invented station. Requests, saved shows and the running order stay in this browser and are never sent anywhere.</p>
  </footer>

  <pr-command ref="finder" :options="finderOptions">
    <dialog class="pr-command" aria-label="Find a page or show">
      <input type="search" class="pr-input finder-input" aria-label="Find a page or show" placeholder="Page or show name">
      <button v-for="[to, text] in links" :key="to" type="button" :data-command="to">{{ text }}</button>
      <button type="button" data-command="seat">Swap to the {{ seat.role === 'Presenter' ? 'producer' : 'presenter' }} desk</button>
      <button v-for="s in SHOWS" :key="s.id" type="button" :data-command="'/shows/' + s.id">{{ s.name }}, {{ s.host }}</button>
      <p role="status"></p>
      <form method="dialog"><button class="pr-button" data-tone="paper">Close</button></form>
    </dialog>
  </pr-command>
  <pr-toast :ref="setToast" class="pr-toast" role="status"></pr-toast>
</template>
