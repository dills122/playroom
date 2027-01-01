<script setup>
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DAYS, GENRES, SHOWS } from '../data.js'
import { me, say } from '../store.js'
import Cart from '../components/Cart.vue'

const route = useRoute()
const router = useRouter()
const visible = shallowRef(SHOWS)
const catalog = ref(null)
const options = shallowRef()
const filters = ref(null)
const params = new URLSearchParams(route.query)
let mounted = true

onMounted(() => {
  // The catalog reads real form controls, so its options need mounted elements.
  const { search, genre, day, saved, order } = filters.value.elements
  options.value = {
    items: SHOWS,
    search,
    filters: { genre, days: day, saved },
    predicates: { saved: (show) => me.view.value.saved.includes(show.id) },
    sort: order,
    rankBy: 'name',
    plurals: true,
    params,
    change(list) {
      if (!mounted) return
      visible.value = list
      router.replace({ path: '/shows', query: Object.fromEntries(params) })
    },
  }
})
watch(() => me.view.value.saved.join(), () => catalog.value?.controller?.update())
onBeforeUnmount(() => { mounted = false })

const isSaved = (id) => me.view.value.saved.includes(id)
async function star(show, on) {
  const ok = await me.edit((d) => { d.saved = d.saved.filter((x) => x !== show.id).concat(on ? show.id : []) })
  say(ok ? (on ? show.name + ' saved to your shows' : show.name + ' removed from your shows') : 'Kept for this visit only')
}
const time = (h) => (h % 12 || 12) + (h < 12 ? 'am' : 'pm')
</script>
<template>
  <section class="page">
    <div class="page-head"><h1 class="pr-heading" tabindex="-1">Shows</h1><p>Sixteen programmes, all made in the old meter house.</p></div>
    <form ref="filters" class="pr-filter-bar filters" role="search" @submit.prevent>
      <label class="wide">Search<input name="search" type="search" class="pr-input" placeholder="Show, host or subject"></label>
      <label>Kind<select name="genre" class="pr-input"><option value="">All kinds</option><option v-for="g in GENRES" :key="g">{{ g }}</option></select></label>
      <label>Day<select name="day" class="pr-input"><option value="">Any day</option><option v-for="d in DAYS" :key="d">{{ d }}</option></select></label>
      <label>Sort by<select name="order" class="pr-input"><option value="start">Start time</option><option value="name">Name</option><option value="-hours">Longest first</option></select></label>
      <label class="pr-choice"><input name="saved" type="checkbox" value="yes"> Only saved</label>
      <button type="reset" class="pr-button" data-tone="paper">Clear</button>
    </form>
    <p class="count" role="status">{{ visible.length }} of {{ SHOWS.length }} shows</p>
    <pr-catalog ref="catalog" class="pr-catalog" :options="options">
      <article v-for="s in visible" :key="s.id" class="show-card">
        <a :href="'#/shows/' + s.id" class="show-link"><Cart :show="s" /><h2>{{ s.name }}</h2></a>
        <p class="when">{{ s.days.length === 7 ? 'Every night' : s.days.length === 5 ? 'Weekdays' : s.days.join(', ') }}, {{ time(s.start) }}. {{ s.genre }}.</p>
        <p>{{ s.blurb }}</p>
        <div class="card-foot"><span>{{ s.host }}</span>
          <pr-favorite @pr-change.self="star(s, $event.detail.value)"><button type="button" class="pr-favorite" :aria-pressed="String(isSaved(s.id))" :aria-label="'Save ' + s.name">★</button></pr-favorite>
        </div>
      </article>
    </pr-catalog>
    <div v-if="!visible.length" class="pr-notice empty" data-tone="hint">
      <p><strong>Nothing on the schedule matches that.</strong></p>
      <p>Try another day or a shorter word. If you ticked “Only saved”, star a show first.</p>
    </div>
  </section>
</template>
