<script setup>
import { computed, ref } from 'vue'
import { KINDS } from '../data.js'
import { allItems, clock, total } from '../store.js'

const filters = [['all', 'Everything'], ['song', 'Songs'], ['speech', 'Speech'], ['request', 'Requests']]
const active = ref(0)
const pick = { change: (i) => { active.value = i } }
const played = computed(() => allItems.value.filter((x) => x.played))
const test = { all: () => true, song: (x) => x.kind === 'song', speech: (x) => x.kind !== 'song', request: (x) => x.requestId }
const rows = computed(() => played.value.filter(test[filters[active.value][0]]))
const songs = computed(() => played.value.filter((x) => x.kind === 'song'))
const requests = computed(() => played.value.filter((x) => x.requestId))
function download() {
  const cell = (v) => {
    const s = String(v)
    return '"' + (/^[=+\-@\t\r]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
  }
  const lines = [['Time', 'Title', 'Artist', 'Kind', 'Seconds', 'Request'], ...rows.value.map((x) => [x.at, x.title, x.artist, KINDS[x.kind], x.secs, x.requestId ? 'Yes' : 'No'])]
  const url = URL.createObjectURL(new Blob([lines.map((l) => l.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: 'gasworks-played-tonight.csv' })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>
<template>
  <section class="page">
    <div class="page-head"><h1 class="pr-heading" tabindex="-1">Played tonight</h1><p>The official record, used to pay songwriters and settle arguments. Times are from the running order.</p></div>
    <dl class="totals">
      <div class="pr-stat"><dt>Items played</dt><dd>{{ played.length }}</dd></div>
      <div class="pr-stat"><dt>Airtime</dt><dd>{{ clock(total(played)) }}</dd></div>
      <div class="pr-stat"><dt>Music</dt><dd>{{ clock(total(songs)) }}</dd></div>
      <div class="pr-stat"><dt>Requests met</dt><dd>{{ requests.length }}</dd></div>
    </dl>
    <template v-if="played.length">
      <div class="log-tools">
        <pr-picker class="pr-cluster" role="group" aria-label="Show in the log" :active="active" :options="pick">
          <button v-for="[k, text] in filters" :key="k" type="button" class="pr-button" data-tone="paper">{{ text }}</button>
        </pr-picker>
        <button type="button" class="pr-button" :disabled="!rows.length" @click="download">Download as CSV</button>
      </div>
      <div v-show="rows.length" class="pr-data-scroll" tabindex="0" role="region" aria-label="Played items">
        <pr-data><table class="pr-data">
          <thead><tr><th data-sort="number">Time</th><th data-sort>Title</th><th data-sort>Artist</th><th data-sort>Kind</th><th data-sort="number">Length</th></tr></thead>
          <tbody><tr v-for="x in rows" :key="x.id"><td :data-sort-value="x.minute">{{ x.at }}</td><td>{{ x.title }} <span v-if="x.requestId" class="pr-chip" data-tone="sky">Request</span></td><td>{{ x.artist || 'Studio' }}</td><td>{{ KINDS[x.kind] }}</td><td :data-sort-value="x.secs">{{ clock(x.secs) }}</td></tr></tbody>
        </table></pr-data>
      </div>
      <p v-if="!rows.length" class="pr-notice" data-tone="hint">Nothing of that kind has been played yet tonight.</p>
    </template>
    <div v-else class="pr-notice empty" data-tone="hint">
      <p><strong>The log is empty.</strong></p><p>Items appear here as the desk plays them. <a href="#/desk">Go to the running order</a> and open the microphone.</p>
    </div>
  </section>
</template>
