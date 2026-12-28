<script setup>
import { computed } from 'vue'
import { clock, current, desk, evening, me, pile, requestState, upNext } from '../store.js'
import { HOURS, KINDS, SHOWS, showById } from '../data.js'
import Cart from '../components/Cart.vue'

const hourOf = (item) => HOURS.find((h) => h.key === item.hour)
const saved = computed(() => me.view.value.saved.map(showById).filter(Boolean))
const wall = computed(() => [...pile.view.value.requests].reverse().slice(0, 5))
const lit = (h) => Math.min(14, Math.round((h.secs / 3600) * 12))
const left = (h) => {
  const gap = Math.round((3600 - h.secs) / 60)
  return gap > 0 ? gap + ' min free' : gap < 0 ? -gap + ' min over' : 'Full'
}
const playedIn = (h) => h.items.filter((x) => x.played).length
</script>
<template>
  <section class="page home">
    <div class="deskface">
      <div class="masthead">
        <h1 tabindex="-1">Gasworks Radio</h1>
        <svg class="band-scale" viewBox="0 0 600 54" role="img" aria-label="Tuning scale from 87 to 90, set at 87.9">
          <g stroke="#f3f1e6"><path v-for="i in 31" :key="i" :d="`M${i * 19 - 4} 54v-${(i - 1) % 10 === 0 ? 26 : (i - 1) % 5 === 0 ? 18 : 10}`" stroke-width="2" /></g>
          <g class="band-text"><text x="8" y="20">87</text><text x="198" y="20">88</text><text x="388" y="20">89</text><text x="566" y="20">90</text></g>
          <path d="M186 0v54" stroke="#ff5a45" stroke-width="5" />
        </svg>
      </div>
      <div class="now" aria-live="polite">
        <p class="cue" :class="{ lit: current }"><span class="lamp" :class="{ lit: current }" aria-hidden="true"></span>{{ current ? 'On air' : 'Off air' }}</p>
        <template v-if="current">
          <p class="now-title">{{ current.title }}</p>
          <p>{{ current.artist || KINDS[current.kind] }}<template v-if="current.artist">, {{ clock(current.secs) }}</template>. {{ showById(hourOf(current).show).name }} with {{ showById(hourOf(current).show).host }}.</p>
        </template>
        <template v-else>
          <p class="now-title">{{ upNext ? 'Back at 7 with Bev Tranter' : 'That was tonight' }}</p>
          <p>{{ upNext ? 'The presenter has not opened the microphone yet. There is still time to get a song in.' : 'Every item on the list has been played.' }}</p>
        </template>
        <p v-if="current && upNext" class="next">Next: {{ upNext.title }}<template v-if="upNext.artist">, {{ upNext.artist }}</template></p>
        <p class="now-links pr-cluster"><a class="pr-button" href="#/request">Ask for a song</a><a class="pr-button" data-tone="paper" href="#/desk">Sit at the desk</a></p>
      </div>
      <ol class="strips">
        <li v-for="h in evening" :key="h.key">
          <a class="strip" :href="'#/shows/' + h.show">
            <span class="vu" aria-hidden="true"><i v-for="n in 14" :key="n" :class="{ on: n <= lit(h), hot: n > 12 }"></i></span>
            <span class="fader" aria-hidden="true"><b :style="{ bottom: Math.min(82, (h.secs / 3600) * 72) + '%' }"></b></span>
            <span class="strip-info"><strong>{{ h.label }}</strong><span>{{ left(h) }}</span><span v-if="playedIn(h)">{{ playedIn(h) }} of {{ h.items.length }} played</span></span>
            <span class="tape">{{ h.showInfo.name }}</span>
          </a>
        </li>
      </ol>
    </div>

    <div class="pr-sidebar home-lower">
      <section aria-labelledby="wall-title">
        <div class="row-head"><h2 id="wall-title" class="pr-heading">What people are asking for</h2><a href="#/request">Add yours</a></div>
        <ul class="wall">
          <li v-for="r in wall" :key="r.id">
            <div><strong>{{ r.song }}</strong><span v-if="r.artist"> by {{ r.artist }}</span>
              <p v-if="r.message">“{{ r.message }}”</p><p class="who">{{ r.name }}</p></div>
            <span class="pr-chip" :data-tone="requestState(r).tone">{{ requestState(r).text }}</span>
          </li>
        </ul>
      </section>
      <section aria-labelledby="saved-title" class="saved">
        <h2 id="saved-title" class="pr-heading">Your shows</h2>
        <template v-if="saved.length">
          <a v-for="s in saved" :key="s.id" class="saved-show" :href="'#/shows/' + s.id"><Cart :show="s" /><span>{{ s.name }}<small>{{ s.days.length === 7 ? 'Every night' : s.days.join(', ') }}</small></span></a>
        </template>
        <p v-else>Star a show and it will wait for you here. <a href="#/shows">Browse all {{ SHOWS.length }} shows</a></p>
      </section>
    </div>
  </section>
</template>
