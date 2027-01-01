# Web Components in Playroom

Start with [Night watch](elements/index.html). Log a star, undo it, sort the table and switch palettes. The [component guide](components/index.html#tabs?code=element) can copy both the HTML and the Web Component version of individual examples.

[Browse all 150 tags and run 40 examples](elements/index.html#reference). The directory shows the native child, CSS file and setup for every tag. Start with the class for the 88 visual styles. Keep browser behavior for the 22 native wrappers. For the 40 interactive elements, start from the HTML example if possible, then supply the options or call the controller shown there. Store data with [saveSlot](data-helpers.md).

[Generate named registrations](check.md) with `playroom registrations`, [connect controls in HTML](auto-links.md) and [inspect a working radio](inspector/index.html).

For a first build, [connect a picker, menu and nested panels in HTML or Astro](../COMPOSING.md). The guide covers scoped refresh, typed controllers and teardown in React, Vue and Angular.

## Choose an entry point

| Project | CSS | JavaScript |
| --- | --- | --- |
| Plain HTML | Link `dist/playroom.css` and any additional style sheets | `<script defer src="dist/elements.js"></script>` registers all tags |
| Existing app with its own defaults | Import `playroom-theme/native.css` and add-ons | Register individual tags from `playroom-theme/elements` |
| Tailwind 4 | Import `tailwindcss`, `playroom-theme`, then add-ons | Use the same element module |
| Hand-built UI | Use your own styles or import `playroom-theme/tokens.css` | Use named [helpers](interaction-helpers.md) directly |

A tag and its class use the same CSS. Registration does not inject CSS or fonts. Keep `fonts/` beside `dist/` on disk. Use one base stylesheet. The native build omits global Preflight and utility classes. `hidden` works on every tag and class with both. With `native.css`, your own unlayered `display` rule can still override it. Take the [two-page starter](../starters/field-notes/index.html) for a no-script example.

```html
<link rel="stylesheet" href="dist/native.css">
<link rel="stylesheet" href="dist/elements.css">
<link rel="stylesheet" href="dist/studio.css">
<script defer src="dist/elements.js"></script>
<section data-playroom="midnight">
  <pr-tabs class="pr-tabs" role="tablist" aria-label="Notebook">
    <button type="button" role="tab" id="a" aria-controls="notes">Notes</button>
    <button type="button" role="tab" id="b" aria-controls="stars">Stars</button>
  </pr-tabs>
  <p role="tabpanel" id="notes" aria-labelledby="a">Watch the sky after dusk.</p>
  <p role="tabpanel" id="stars" aria-labelledby="b">Two stars so far.</p>
</section>
```

Before upgrade both panels are readable. Native buttons, links and inputs still work. Explicit classes keep the same styling during initial rendering. Without a class, registration adds it after connection. The browser controls form submission, validation and focus. Custom tags don't replace input elements. Use `<pr-button><button type="submit">Save</button></pr-button>`, or use the class alone. Put ARIA, form names, values and link destinations on the real control. A wrapper using `display: contents` still counts for CSS child combinators. In a nav or directly positioned layout, keep a direct native child with its class where a selector requires it.

### Try the interaction recipes

[Layout Lab 6](research/layout-lab/interactions.html) runs the same optional helpers on native controls and Connected drawings. Attach [safe placement](connected.md#keep-an-attached-link-reachable) through the map’s options. Drive [motion](motion.md) from a controller callback. Mount [travel](travel.md) once on the parent that owns the links. Keep each cleanup handle and call `destroy()` when its owner disconnects. See [Tidepool Detectives](../starters/loading/index.html) for a slow picture, retry and a checklist that survives Back.

### Avoid a flash on load

Load `elements.css` after your base sheet. Its roughly 700 compressed bytes give Playroom tags a box before registration and with scripts off. Explicitly put the visual class on the host or native control you want styled. Always give pictures intrinsic dimensions. For previews, give `pr-viewport` an iframe and set a height or aspect ratio if the default 16∶10 shape is unsuitable.

Keep both panels visible if the content must be available without JavaScript. If the rest of the page already provides access, mark inactive panels `hidden` and the opening tab `aria-selected="true"` to avoid shifting later content. For dialogs or commands that require a script, disable launch buttons until `pr-ready`. Put site defaults in `@layer base` with `native.css` so component rules can override them.

A scrolling `<pr-nav><nav class="pr-nav" data-layout="scroll">` brings the link with `aria-current="page"` into view when it starts or the current page changes. Wrap a wide table with `<div class="pr-data-scroll" tabindex="0" role="region" aria-label="Scores">`. Use `data-mobile="first"` on a sidebar with the supporting content first in the HTML to put it above the main content on phones.

## Modules and lifecycle

```js
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
import 'playroom-theme/studio.css'
import { defineToast, defineDialog, defineTabs } from 'playroom-theme/elements'

defineTabs()
defineDialog()
defineToast()
```

Use **named factories** when bundling. In a minified esbuild build of 0.19.0, `definePicker()` took 10.4 KiB gzipped while `definePlayroom('pr-picker')` took 42.8 KiB. Both register one element. The second ships the whole registry to resolve names at runtime. CSS and fonts are separate.

Factories register just those tags. `definePlayroom('pr-tabs', 'pr-dialog')` registers a list, and `definePlayroom()` registers the full collection. These calls tolerate repeats and do nothing on a server without a custom element registry. Run them on the client too. There is no global registration on module import.

- Each public CSS class has a matching tag. Presentational parts such as `pr-card` and `pr-stack` share the existing cascade. Stateful parts such as `pr-tabs`, `pr-data`, `pr-toast`, `pr-picker` and `pr-dialog` bind helpers. A tag whose helper expects data still needs that data. Storage, geometry, history and other pure operations remain functions.
- `control` resolves to a direct child marked `data-pr-root`, the expected native child, an existing class root, or the host. The optional `controller` exposes the helper's methods. A dialog wraps a real `<dialog>`. Call `element.controller.open()` or `element.controller.close()` after upgrade.
- Set `element.options` to an object with helper options. Changing only the top-level `change` callback keeps the existing controller. `pr-catalog` also keeps it when `render` or `only` changes, and draws the list again. So do `pr-path` when `onSelect` changes and `pr-command` when `run` changes. Other option changes rebind. For example, `pr-connected` needs `{ project }`, `pr-catalog` needs `{ items, render }`, and `pr-direction` takes direction options. Preserve stable references on framework renders. Use `refresh()` after deep child changes. Removal calls the controller's cleanup. An element that moves within the page [keeps its controller](events.md#moving-an-element). `manual` applies the style while leaving binding to existing app code.
- `tone` and `variant` mirror the corresponding data attributes. `disabled` forwards to a native child that supports it. Put disabled directly on the checkbox or radio inside a label. `active` and `columns` are zero-based selection and grid width respectively. `duration` uses milliseconds. `debug` enables diagnostics on supported bindings.
- A `pr-picker` keeps the same controller when its buttons are redrawn and emits `pr-redraw`. Replacing its `data-pr-root` wrapper or changing other options mounts a new one. Listen for bubbling `pr-ready` (control and controller), `pr-update` (value and args for every `change` call), `pr-change` (the same detail, when the visitor chooses something new), `pr-error` (setup error), and `pr-image` (state and src). Text fields still dispatch native input and change events. Attach `pr-update` listeners before setting options to observe initial setup. [When a change event fires](events.md) lists every element.

A `pr-connected` map emits `pr-activate` with `detail.key`, `detail.layer` and [`detail.context`](connected.md#follow-a-press) on a location press. Use `detail.context.opener` to return focus to the drawing or directory button that started the visit. Its `pr-update` is also a layout report and can fire on resize, while `pr-change` reports only a press that selects another place. Use [linkControls](link-controls.md) for a shared selection across different controls.

### Wait for the controller

Setup finishes a moment after you register a tag or set its options, so `controller` is still `undefined` on the next line. Listen for `pr-ready` before setting the options.

```js
const shelf = document.querySelector('pr-catalog')
shelf.addEventListener('pr-ready', () => {
  shelf.controller.update({ order: 'name' })
}, { once: true })
shelf.options = { items, render }
```

A catalog draws itself the first time, so you only need `update()` for later changes. In a click handler, `shelf.controller?.update()` is enough. You can set options in a later module script. Tags that need them wait for the page to load before reporting that they are missing.

To add an item, call `shelf.controller.replace([...items, owl])` or set `options` with a new array. Changing only `render` or `only` keeps the controller’s current data, filters, and ordering. After `items.push(owl)`, setting `options` again with the same array and functions changes nothing. Call `shelf.controller.update()` instead.

```html
<pr-toast role="status"></pr-toast>
<pr-picture preview="/images/tiny.webp">
  <picture>
    <source type="image/avif" srcset="/images/sky.avif">
    <img src="/images/sky.webp" width="640" height="320" alt="Clouds above the ridge">
  </picture>
</pr-picture>
```

```js
const toast = document.querySelector('pr-toast')
toast.addEventListener('pr-ready', () => {
  toast.controller.push('Note removed', {
    action: { label: 'Undo', run: restoreNote },
    dismiss: true,
  })
}, { once: true })
function restoreNote() { /* Restore your app state here. */ }
```

The preview is optional. Supply a small asset. Playroom waits for the real image and requests decoding, then reveals it. A failed source leaves the browser's alternative text available. Without JavaScript the real image remains visible. For a class-only implementation, put `<img data-preview alt="" src="…">` before the main image inside `.pr-picture` and call `picture(root)` from `playroom-theme/picture`. Call `destroy()` on removal.

### Restore a picker and sequence together

[Build a trail guide](https://dills122.github.io/playroom/docs/components/#trail-guide) combines the [picker](https://dills122.github.io/playroom/docs/components/#picker) and [sequence](https://dills122.github.io/playroom/docs/components/#sequence) with a [map](connected.md#pair-a-picture-with-a-menu). Try switching to Night at the pond, advancing one stop, then going Back. All three controls should agree on the place and time.

- **Edit the example.** Download the HTML ZIP, extract it and open `index.html`. In the list, change `<strong>Oak</strong>` to `<strong>Pine</strong>` and edit its two clues. Leave `id="oak"` alone. Reload `index.html#trail/oak/night`. The new name appears in both views and the old link still works.
- **Use your own project.** In Plain HTML, paste the head tags and the snippet. In Tailwind 4, copy the CSS entry, markup and JS module. The module registers the three tags. Load it after the markup and register each tag just once.
- **Keep one record of the visit.** [Link controls](link-controls.md) pairs the map and steps by stop key, keeps time independent and restores both on Back. The site supplies the clues.
- **Let slow scripts catch up.** Load `links.js` with `elements.js` before calling `Playroom.linkControls`. The helper waits for the participating controllers. Keep the original list readable until the first render.

See the [source](components/helper-recipes.js) and [fresh project test](../test/build-path.mjs).

In this smaller version of [Saturday TV](../after-school/kids-wb/saturday.js), a picker chooses a comic and a sequence turns its pages. Keep the links visible if the site script or Playroom fails to load. `manual` lets you set options before registration and hold off binding until both hosts are configured.

```html
<a href="owl.html">Read Owl</a> · <a href="fox.html">Read Fox</a>
<div id="reader" hidden>
  <pr-picker manual role="group" aria-label="Comic">
    <button type="button">Owl</button>
    <button type="button">Fox</button>
  </pr-picker>
  <pr-sequence manual>
    <p aria-live="polite"></p>
    <button type="button">Next panel</button>
  </pr-sequence>
</div>
```

Run this module after the markup. `whenReady` calls its callback once when every interactive host has a controller, including those already mounted. It ignores events from descendants. Use the returned function to cancel a pending wait, or pass `{ signal }` as a third argument. A manual or disabled host waits until you enable it. Keep the static route visible until setup succeeds.

```js
import { definePlayroom, whenReady } from 'playroom-theme/elements'

const reader = document.querySelector('#reader')
const picker = reader.querySelector('pr-picker')
const strip = reader.querySelector('pr-sequence')
const comics = [['Owl wakes.', 'The moon rises.'], ['Fox runs.', 'Fox rests.']]
const saved = history.state?.reader
let comic = Number.isInteger(saved?.comic) && comics[saved.comic] ? saved.comic : 0

picker.options = {
  change(index) {
    comic = index
    strip.controller.reset()
  }
}
strip.options = {
  items: () => comics[comic], initial: false, end: 'wrap',
  caption: strip.querySelector('p'), next: strip.querySelector('button'),
  change(_, panel) {
    try {
      history.replaceState({ ...history.state, reader: { comic, panel } }, '')
    } catch { /* Reading still works if the browser blocks saving. */ }
  }
}
whenReady([picker, strip], () => {
  picker.controller.select(comic)
  const panel = saved?.panel
  const index = Number.isInteger(panel) && comics[comic][panel] ? panel : 0
  strip.controller.select(index, { silent: true })
  reader.hidden = false
})
definePlayroom('pr-picker', 'pr-sequence')
for (const host of [picker, strip]) host.removeAttribute('manual')
```

Saving to the current history entry is optional. Silent selection updates the sequence caption and buttons without writing to history. Here “notify” means calling `change` and emitting `pr-update` for a nonempty list. Only a new choice by the visitor also emits `pr-change`.

| Action | Picker | Sequence |
| --- | --- | --- |
| Mount | Sets `aria-pressed` silently from `active` (default 0). | Selects and notifies before `pr-ready` unless `initial: false`. |
| Repeat | Pressing the selected button notifies again, without `pr-change`. | Each enabled Next press advances or follows `end`. Selecting the current index again notifies. |
| Reset | Call `controller(0)` to select silently. | `controller.reset()` selects index 0 and notifies. |
| Browser Back | On a fresh load, restore the comic silently. | Use `select(index, { silent: true })`. A cached page can keep both live controls without another `pr-ready`. |

See [the full picker and sequence behavior table](choices.md) for selection by key, keyboard activation and the original callable picker API.

### On a static site

Load the classic bundle before your setup script. Both run after parsing and in the order shown.

```html
<script defer src="./dist/elements.js"></script>
<script defer src="./reader.js"></script>
```

In `reader.js`, use the same example above, omit the import and `definePlayroom` call, and use `Playroom.whenReady` in place of `whenReady`. The bundle registers all the tags. Set options before releasing the manual hosts. See [Saturday TV](../after-school/kids-wb/saturday.js) for a complete static site.

## Open a dialog from HTML

Give a button or a summary `data-pr-open="letter"` and set `id="letter"` on the outer `pr-dialog`. [Follow the Moon Mail example](dialogs.md) to set up `bindDialogs()` and keep the same letter readable without a script.

## Preview a door and come back

[Try the three doors](../starters/doorway/index.html) or [download the starter](research/layout-lab/targets.html#starter). A link takes you somewhere. A button opens a preview. Keep Enter inside that preview as a normal link so it can open in another tab.

Load the base styles, `elements.css` and the deferred `elements.js` from the [entry points above](#choose-an-entry-point). This minimal example keeps the direct link until the preview works.

```html
<a id="direct" href="room.html">Enter the mailroom</a>
<button class="pr-button" id="door" hidden aria-haspopup="dialog">Preview the mailroom</button>
<pr-dialog id="preview">
  <dialog class="pr-dialog" aria-labelledby="room-title">
    <h2 id="room-title">A letter from the Moon</h2>
    <a href="room.html">Enter</a>
    <form method="dialog"><button>Back</button></form>
  </dialog>
</pr-dialog>
<script>
  const door = document.querySelector('#door')
  const preview = document.querySelector('#preview')
  function ready() {
    door.hidden = false
    const direct = document.querySelector('#direct')
    if (document.activeElement === direct) door.focus()
    direct.hidden = true
  }
  if (preview.controller) ready()
  else preview.addEventListener('pr-ready', ready, { once: true })
  door.onclick = () => {
    door.focus()
    preview.controller.open()
  }
</script>
```

**Closing a dialog** returns focus to the control active when it opened. Focusing the door explicitly covers browsers where clicking a button leaves focus elsewhere.

**Browser Back after navigation** can reload the first document. In [doors.js](../starters/doorway/doors.js), an ordinary Enter click saves the opener’s ID in the current history entry using `history.replaceState`. On `pageshow` the page closes any restored preview and focuses the matching door. A return link from the letter carries the same fragment. The door keeps its identity when the row becomes a list.

### Start a catalog once

The direct helper needs `catalog(items, options).update()` for its first draw. Setting `shelf.options = { items, ...options }` on `<pr-catalog>` draws it automatically. Listen for `pr-ready` if you need the controller. See [Nick’s pre-rendered directory](../after-school/nick/departments.js) and the [collection recipes](design-recipes.md#collection-helpers).

A missing parameter keeps the initial filter. With a select that starts on Action, an All option with `value=""` and `params: new URLSearchParams(location.search)`, `?type=` explicitly clears the category. When writing the parameters back to the address, preserve that empty value. For saved items in two tabs, use explicit `addAsync(id)` and `removeAsync(id)` and refresh on storage changes as in [letter.js](../starters/doorway/letter.js).

## React 19 and TypeScript

[Run the strict React fixture](../test/frameworks/playroom.tsx) for a complete example of tabs, a confirmation dialog, a toast with Undo and `saveSlot`. It is a client entry. For server rendering create the storage owner after mounting. Register before rendering so object properties such as `options` reach the element. The optional import below adds JSX tags and CSS variables to React types. Playroom itself has no React dependency.

```tsx
import type {} from 'playroom-theme/elements/react'
import { defineButton } from 'playroom-theme/elements'
import type { Tone, Palette, PlayroomStyle } from 'playroom-theme/types'

defineButton()
const theme: Palette = 'midnight'
const tone: Tone = 'danger'
const style: PlayroomStyle = { '--pr-radius': '16px' }
export function Remove() {
  return <section data-playroom={theme} style={style}>
    <pr-button tone={tone}><button type="button">Remove</button></pr-button>
  </section>
}
```

For direct helpers, return a cleanup from the effect. For instance, `const binding = tabs(ref.current!)` followed by `return () => binding.destroy()`. A custom element already takes care of this. Avoid binding twice.

You can write a catalog's `render`, `only` and `change` inline. Keep `items`, `filters` and `predicates` outside the component or in `useMemo`, since a new object sets the catalog up again on each render. In `change`, store the list you receive. A copy such as `found.map(...)` is new every time and can keep the component rendering.

## Vue 3

Tell Vite which tags are custom elements, or Vue reports each one as an unknown component.

```js
// vite.config.js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue({
    template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('pr-') } },
  })],
})
```

Register the tags before mounting the app, so Vue sets `:options` as a property instead of an attribute.

```js
// main.js
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
import 'playroom-theme/collection.css'
import { defineCatalog, defineFavorite } from 'playroom-theme/elements'
import { createApp } from 'vue'
import App from './App.vue'

defineCatalog()
defineFavorite()
createApp(App).mount('#app')
```

A save slot changes `slot.data` in place, which Vue doesn't track. Copy it into a `shallowRef` after each edit. Here the catalog searches and sorts while Vue draws the cards.

```vue
<!-- App.vue -->
<script setup>
import { onMounted, shallowRef, useTemplateRef } from 'vue'
import { saveSlot } from 'playroom-theme/progress'

const birds = [
  { id: 'owl', name: 'Owl' },
  { id: 'heron', name: 'Heron' },
]
const slot = saveSlot('birds', { seen: [] }, { sets: ['seen'] })
const seen = shallowRef([...slot.data.seen])
const found = shallowRef(birds)
const search = useTemplateRef('search')
const options = shallowRef()
onMounted(() => {
  options.value = { items: birds, search: search.value, change: (rows) => { found.value = rows } }
})
async function mark(id, on) {
  slot.data.seen = on ? [...slot.data.seen, id] : slot.data.seen.filter((x) => x !== id)
  seen.value = [...slot.data.seen]
  if (!await slot.saveAsync()) console.warn('Not saved', slot.status)
}
</script>

<template>
  <main data-playroom="garden">
    <label>Find a bird <input ref="search" type="search"></label>
    <p>{{ seen.length }} seen</p>
    <pr-catalog v-if="options" :options="options"></pr-catalog>
    <ul>
      <li v-for="bird in found" :key="bird.id">
        {{ bird.name }}
        <pr-favorite @pr-change="mark(bird.id, $event.detail.value)">
          <button type="button" :aria-label="'Seen ' + bird.name" :aria-pressed="seen.includes(bird.id)">★</button>
        </pr-favorite>
      </li>
    </ul>
  </main>
</template>
```

## Angular

[Angular fixture](../test/frameworks/angular.ts) shows a standalone wrapper with `CUSTOM_ELEMENTS_SCHEMA`, property binding via `[options]` and event binding via `(pr-change)`. Use the schema on the consuming component. Register the tags before bootstrapping. The direct compiler import in this test is for its bare esbuild harness.

[The Angular example](../test/frameworks/angular.ts) creates a link when its view is ready. A native select and the picker share one key. The original picker event still belongs to the picker. Use the link’s `onChange` for work that should run from either input, then abort its signal in `ngOnDestroy`.

## Astro

**[Build Pinecone FM](../starters/astro/index.html)** · [Download the project](../starters/astro/pinecone-fm.zip) · [Browse source](../examples/astro-radio/README.md)

| Start here | What to try |
| --- | --- |
| [One radio](../starters/astro/index.html) | Render buttons and options from one station array. Register only the three elements in use. |
| [Moving dial](../starters/astro/motion/index.html) | Switch from a button to an arrow mid-animation. Use the change signal to ignore a stale completion. |
| [Remember a choice](../starters/astro/memory/index.html) | Save on changes. Preview a station with `restore` and reload to see the last saved choice. |
| [Two radios](../starters/astro/reuse/index.html) | Reuse the component with separate keys. Navigate away and return to test cleanup. |

Import style sheets once in your shared layout. Pass simple strings like `slotKey` to [Radio.astro](../examples/astro-radio/src/components/Radio.astro). Each instance finds its own controls through its root, so the second radio needs no global IDs. Keep content and plain anchors in the HTML. Put browser-only imports in a [processed Astro script](https://docs.astro.build/en/guides/client-side-scripts/).

The example uses a small custom element wrapper to mount [the ordinary JS function](../examples/astro-radio/src/radio.js) on connection and abort it on disconnection. Reuse this pattern with or without [Astro’s ClientRouter](https://docs.astro.build/en/guides/view-transitions/). For a page-wide script instead, mount on `astro:page-load` and clean up on `astro:before-swap`. Pick one of those approaches for a given component. [LessonNav.astro](../examples/astro-radio/src/components/LessonNav.astro) owns the links and current-page marker.

[Astro fixture](../test/frameworks/src/pages/index.astro) renders the buttons on the server and registers `defineFavorite()` in a processed client script. It needs no framework island. Use `.js` for classic script paths and the extensionless module entry for named client imports.

### Search cards that Astro already rendered

Write the cards in the page, then return each existing card from `render`. The catalog filters and sorts those nodes, so nothing is drawn twice and every card shows without JavaScript.

```astro
---
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
import 'playroom-theme/collection.css'
const huts = [
  { id: 'pine', name: 'Pine Hut', height: 1240.5 },
  { id: 'lake', name: 'Lake Hut', height: 980 },
]
---
<html lang="en"><head><title>Huts</title></head>
<body data-playroom="garden"><main>
  <label>Find a hut <input id="search" type="search"></label>
  <label>Sort <select id="sort">
    <option value="featured">Trail order</option><option value="height">Lowest first</option>
  </select></label>
  <pr-catalog><ul>
    {huts.map((hut) => <li data-id={hut.id}>{hut.name}, {hut.height} m</li>)}
  </ul></pr-catalog>
  <script type="application/json" id="huts" set:html={JSON.stringify(huts).replaceAll('<', '\\u003c')} />
</main>
<script>
  import { defineCatalog } from 'playroom-theme/elements'
  defineCatalog()
  const shelf = document.querySelector('pr-catalog')
  const cards = new Map([...shelf.querySelectorAll('li')].map((card) => [card.dataset.id, card]))
  shelf.options = {
    items: JSON.parse(document.querySelector('#huts').textContent),
    search: document.querySelector('#search'),
    sort: document.querySelector('#sort'),
    render: (hut) => cards.get(hut.id),
  }
</script>
</body></html>
```

See [the framework layout guide](frameworks.md) for React, Vue, Svelte and Astro layout components. For custom editor integrations, read `playroom-theme/custom-elements.json` or `playroom-theme/catalog.json`. The guide's **Explore classes, elements, tokens and utilities** search shows the native child and stylesheet for each element.
