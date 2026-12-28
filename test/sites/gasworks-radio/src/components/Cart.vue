<script setup>
// Each show is a broadcast cartridge: coloured label, two reels, a hand-lettered strip.
import { computed } from 'vue'
const props = defineProps({ show: Object, plain: Boolean })
const bars = computed(() => {
  let seed = [...props.show.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
  return Array.from({ length: 22 }, (_, i) => {
    seed = (seed * 1103515245 + 12345) >>> 0
    return { x: 24 + i * 7, h: 5 + ((seed >>> 16) % 24) }
  })
})
const words = computed(() => {
  const lines = ['']
  for (const w of props.show.name.toUpperCase().split(' ')) {
    if ((lines.at(-1) + ' ' + w).trim().length > 15) lines.push(w)
    else lines[lines.length - 1] = (lines.at(-1) + ' ' + w).trim()
  }
  return lines
})
</script>
<template>
  <svg viewBox="0 0 200 124" class="cart" aria-hidden="true" focusable="false">
    <path d="M0 0h200v116l-8 8H8l-8-8z" fill="#222627" />
    <path d="M10 9h180v66H10z" :fill="show.colour" />
    <path d="M10 9h180v40H10z" fill="#f3f1e6" />
    <path d="M10 26h180M10 43h180" stroke="#b9c3c4" stroke-width="1" />
    <text v-for="(line, i) in words" :key="i" x="17" :y="(words.length > 1 ? 24 : 33) + i * 17" class="cart-text">{{ line }}</text>
    <path v-for="b in bars" :key="b.x" :d="`M${b.x} ${62 - b.h / 2.6}v${b.h / 1.3}`" stroke="#fff" stroke-width="3" opacity=".9" />
    <path d="M34 84h132v27H34z" fill="#0d0f10" />
    <g fill="none" stroke="#c4c8c1" stroke-width="3">
      <circle cx="62" cy="97.500" r="9" /><circle cx="138" cy="97.500" r="9" />
    </g>
    <path d="M71 92h58v11H71z" fill="#5a3b28" />
    <path d="M16 90h8v14h-8zM176 90h8v14h-8z" fill="#4b5153" />
  </svg>
</template>
