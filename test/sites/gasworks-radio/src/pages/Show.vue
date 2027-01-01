<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { HOURS, SHOWS, TRACKS, showById } from '../data.js'
import { clock, evening, me, say } from '../store.js'
import { setTitle } from '../router.js'
import Cart from '../components/Cart.vue'

const show = showById(useRoute().params.id)
if (show) queueMicrotask(() => setTitle(show.name))
const tonight = show && HOURS.find((h) => h.show === show.id)
const hour = computed(() => evening.value.find((h) => h.key === tonight?.key))
const songs = show ? show.playlist.map((id) => TRACKS.find((x) => x.id === id)) : []
const alike = show ? SHOWS.filter((s) => s.id !== show.id && (s.genre === show.genre || s.host === show.host)).slice(0, 3) : []
const saved = computed(() => me.view.value.saved.includes(show?.id))
const time = (h) => (h % 12 || 12) + (h % 24 < 12 ? 'am' : 'pm')
async function star(on) {
  await me.edit((d) => { d.saved = d.saved.filter((x) => x !== show.id).concat(on ? show.id : []) })
  say(on ? 'Saved to your shows' : 'Removed from your shows')
}
const ask = (x) => '#/request?' + new URLSearchParams({ song: x.title, artist: x.artist, ...(tonight && { hour: tonight.key }) })
</script>
<template>
  <section v-if="!show" class="page pr-stack">
    <h1 class="pr-heading" tabindex="-1">We do not have that show</h1>
    <p>It may have finished its run.</p>
    <p><a class="pr-button" href="#/shows">Browse the shows we do have</a></p>
  </section>
  <section v-else class="page">
    <nav class="pr-crumbs" aria-label="Breadcrumb"><a href="#/shows">Shows</a><span aria-current="page">{{ show.name }}</span></nav>
    <div class="show-top">
      <Cart :show="show" />
      <div class="pr-stack">
        <h1 class="pr-heading big" tabindex="-1">{{ show.name }}</h1>
        <p class="lede">{{ show.blurb }}</p>
        <dl class="facts">
          <div><dt>Presented by</dt><dd>{{ show.host }}</dd></div>
          <div><dt>On air</dt><dd>{{ show.days.length === 7 ? 'Every night' : show.days.join(', ') }}, {{ time(show.start) }} to {{ time(show.start + show.hours) }}</dd></div>
          <div><dt>Kind</dt><dd>{{ show.genre }}</dd></div>
        </dl>
        <p class="pr-cluster">
          <a v-if="tonight" class="pr-button" :href="'#/request?hour=' + tonight.key">Ask for a song tonight</a>
          <pr-favorite @pr-change.self="star($event.detail.value)"><button type="button" class="pr-favorite" :aria-pressed="String(saved)" :aria-label="'Save ' + show.name">★</button></pr-favorite>
          <span>{{ saved ? 'In your shows' : 'Save this show' }}</span>
        </p>
      </div>
    </div>
    <pr-tabs class="pr-tabs" role="tablist" aria-label="About this show">
      <button type="button" role="tab" id="tab-list" aria-controls="panel-list">{{ tonight ? 'Tonight' : 'Last playlist' }}</button>
      <button type="button" role="tab" id="tab-about" aria-controls="panel-about">About</button>
      <button v-if="tonight" type="button" role="tab" id="tab-past" aria-controls="panel-past">Last night</button>
    </pr-tabs>
    <div v-if="tonight" id="panel-list" role="tabpanel" aria-labelledby="tab-list" class="panel">
      <ol class="plain-order">
        <li v-for="x in hour.items" :key="x.id" :class="{ done: x.played }"><span class="time">{{ x.at }}</span><span><strong>{{ x.title }}</strong><template v-if="x.artist">, {{ x.artist }}</template></span><span v-if="x.requestId" class="pr-chip" data-tone="sky">Request</span><span v-if="x.played" class="pr-chip" data-tone="success">Played</span></li>
      </ol>
      <p v-if="!hour.items.length">Nothing is planned for this hour yet.</p>
    </div>
    <div :id="tonight ? 'panel-past' : 'panel-list'" role="tabpanel" :aria-labelledby="tonight ? 'tab-past' : 'tab-list'" class="panel">
      <div class="pr-data-scroll" tabindex="0" role="region" aria-label="Songs from the last show">
        <pr-data><table class="pr-data">
          <thead><tr><th data-sort>Song</th><th data-sort>Artist</th><th data-sort="number">Year</th><th data-sort="number">Length</th><th>Again?</th></tr></thead>
          <tbody><tr v-for="x in songs" :key="x.id"><td>{{ x.title }}</td><td>{{ x.artist }}</td><td>{{ x.year }}</td><td :data-sort-value="x.secs">{{ clock(x.secs) }}</td><td><a :href="ask(x)" :aria-label="'Ask for ' + x.title">Ask for it</a></td></tr></tbody>
        </table></pr-data>
      </div>
    </div>
    <div id="panel-about" role="tabpanel" aria-labelledby="tab-about" class="panel pr-prose"><p>{{ show.about }}</p></div>
    <template v-if="alike.length">
      <h2 class="pr-heading sub">If you like this</h2>
      <div class="alike"><a v-for="s in alike" :key="s.id" class="saved-show" :href="'#/shows/' + s.id"><Cart :show="s" /><span>{{ s.name }}<small>{{ s.host }}</small></span></a></div>
    </template>
  </section>
</template>
