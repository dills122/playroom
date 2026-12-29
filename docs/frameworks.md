# A Playroom chart in React, Vue, Svelte or Astro

Build a small planetarium menu. Three ordinary links lead to working Playroom demos even before JavaScript runs. On a phone the links form a triangle. As the chart grows, the triangle opens into an arch. The labels stay in keyboard order.

See [Web Components](web-components.md) for tabs, a modal, Undo, a save slot, custom JSX types and Angular property binding. [The runnable framework samples](../test/frameworks) also cover Astro server rendering.

## Shared setup

For VS Code completions, required stylesheets and Astro font URLs, see [Developer tools](developer-tools.md).

Run `npm install playroom-theme` in your app. To test an unpublished build, run `npm pack` from the Playroom repository and install the resulting `.tgz` file in your app instead. Save this file as `planetarium.ts` beside the component you choose below. The examples use a bundler that supports TypeScript and CSS imports.

```ts
import 'playroom-theme/playroom.css'
import 'playroom-theme/composition.css'
import 'playroom-theme/direction.css'
import { direction, type DirectionOptions } from 'playroom-theme/direction'

const base = 'https://dills122.github.io/playroom/'
export const destinations = [
  { key: 'stars', title: 'Camp', href: base + 'capsule/stars/' },
  { key: 'station', title: 'Station', href: base + 'adventures/starhopper/' },
  { key: 'orbit', title: 'Orbit', href: base + 'capsule/orbit/' },
] as const

const options = {
  fluid: { from: 360, to: 800 },
  gap: 8,
  partial: true,
  budget: 20,
  phone: {
    kind: 'free',
    ratio: 130,
    links: { stars: [20, 70], station: [50, 22], orbit: [80, 70] },
  },
  wide: {
    kind: 'arc',
    start: 180,
    span: 180,
    cy: 66,
    rx: 34,
    ry: 45,
    ratio: 245,
    spacing: 'labels',
  },
} satisfies DirectionOptions

export function mountChart(board: HTMLElement) {
  const chart = direction(board, options)
  return () => chart.destroy()
}
```

Already using the [Tailwind entry point](theme-reference.md#use-in-a-tailwind-4-project)? Omit the first CSS import if the page loads the Playroom theme. Keep both layout styles. The examples leave full-screen fitting off so the chart can live inside a larger page.

## React

Save as `Planetarium.tsx`. The effect returns the cleanup function for development remounts and route changes.

```tsx
'use client'

import { useEffect, useRef } from 'react'
import { destinations, mountChart } from './planetarium'

export default function Planetarium() {
  const board = useRef<HTMLElement>(null)
  useEffect(() => {
    if (board.current) return mountChart(board.current)
  }, [])

  return (
    <nav ref={board} className="pr-composition" data-playroom="cosmic" aria-label="Planetarium">
      {destinations.map(({ key, title, href }) => (
        <a key={key} data-key={key} href={href} className="pr-button pr-anchor">
          {title}
        </a>
      ))}
    </nav>
  )
}
```

## Vue 3

Save as `Planetarium.vue`. Release the layout before Vue removes the board.

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { destinations, mountChart } from './planetarium'

const board = ref<HTMLElement | null>(null)
let release: (() => void) | undefined
onMounted(() => {
  if (board.value) release = mountChart(board.value)
})
onBeforeUnmount(() => release?.())
</script>

<template>
  <nav ref="board" class="pr-composition" data-playroom="cosmic" aria-label="Planetarium">
    <a v-for="item in destinations" :key="item.key" :data-key="item.key"
       :href="item.href" class="pr-button pr-anchor">{{ item.title }}</a>
  </nav>
</template>
```

## Svelte

Save as `Planetarium.svelte`. Keep the mount callback synchronous so Svelte receives its cleanup function.

```svelte
<script lang="ts">
  import { onMount } from 'svelte'
  import { destinations, mountChart } from './planetarium'

  let board: HTMLElement
  onMount(() => mountChart(board))
</script>

<nav bind:this={board} class="pr-composition" data-playroom="cosmic" aria-label="Planetarium">
  {#each destinations as item (item.key)}
    <a data-key={item.key} href={item.href} class="pr-button pr-anchor">{item.title}</a>
  {/each}
</nav>
```

## Astro

Save as `Planetarium.astro`. Astro renders the links in the page. The custom element starts and stops each chart as it enters and leaves the document.

```astro
---
import { destinations } from './planetarium'
---

<playroom-planetarium>
  <nav class="pr-composition" data-playroom="cosmic" aria-label="Planetarium">
    {destinations.map(({ key, title, href }) => (
      <a data-key={key} href={href} class="pr-button pr-anchor">{title}</a>
    ))}
  </nav>
</playroom-planetarium>

<script>
  import { mountChart } from './planetarium'

  class Planetarium extends HTMLElement {
    private release?: () => void

    connectedCallback() {
      const board = this.querySelector('nav')
      if (board && !this.release) this.release = mountChart(board)
    }

    disconnectedCallback() {
      this.release?.()
      this.release = undefined
    }
  }

  if (!customElements.get('playroom-planetarium')) {
    customElements.define('playroom-planetarium', Planetarium)
  }
</script>

<style>
  playroom-planetarium { display: block; }
</style>
```

## Check the result

Resize the surrounding element from 360 to 800 px. Tab through Camp, Station and Orbit, then navigate away and back. Each element should receive focus once. Replace the sample URLs with your own routes. For irregular artwork, linked controls or named viewport variants, see the [spatial engine guide](spatial-engine.md).
