# Link controls with HTML

Put `data-pr-link="station"` on a row of buttons and a menu. Choose **Acorn FM** in either place. The other control follows, even if the stations are in a different order.

## Try a radio

```html
<section id="radio" data-playroom="garden" data-pr-scope>
  <pr-picker class="pr-nav" role="group" aria-label="Station" data-pr-link="station">
    <button type="button" data-key="pond">Pond Radio</button>
    <button type="button" data-key="acorn">Acorn FM</button>
  </pr-picker>
  <label>Channel
    <select class="pr-input" data-pr-link="station">
      <option value="acorn">Channel 2</option>
      <option value="pond" selected>Channel 1</option>
    </select>
  </label>
  <p>Station ID <output data-pr-output="station">pond</output></p>
  <section data-pr-panel="station" data-key="pond">Birdwatch</section>
  <section data-pr-panel="station" data-key="acorn" hidden>Story hour</section>
</section>
```

Run this module after the markup. Use your project's existing base theme if you already have one.

```js
import 'playroom-theme/native.css'
import 'playroom-theme/elements.css'
import { definePicker } from 'playroom-theme/elements'
import { autoLinks } from 'playroom-theme/auto-links'

definePicker()
const radio = document.querySelector('#radio')
const links = autoLinks(radio)
```

In plain HTML, link `dist/native.css` and `dist/elements.css` and load `dist/elements.js` and `dist/auto-links.js`. Call `Playroom.autoLinks()` after both scripts and the markup load. The classic helper includes its own copy of the linking logic.

## Connect a display

A single menu and an output or panel are enough. Try removing the picker from this example. Choose **Channel 2** and the output reads `acorn` while the active section shows **Story hour**.

- `data-pr-output="station"` writes the selected key as plain text. Keep it on a text-only element. Use a separate wrapper for icons and labels.
- `data-pr-panel="station"` shows a section when its `data-key` matches and hides it otherwise. Each key may have several sections or none. Set `hidden` in HTML for a sensible first paint before scripts run.
- Use `render` for anything computed, such as a localized label or an animated pointer. It runs **after** the controls, panels and outputs agree. A `null` source means initial setup, a reconnect or a silent restore.

[Playhouse Postcards](../after-school/playhouse/postcards.html#rocket) connects its picture picker and greeting sequence to two independent sets of panels. Its [script](../after-school/playhouse/valley.js) uses `render` to settle the stamp immediately on Back.

## Put two radios on one page

Copy the section and give the copy a different ID. Replace the single-radio setup with this module after registering the picker.

```js
import { whenReady } from 'playroom-theme/elements'

const first = document.querySelector('#radio')
whenReady([first.querySelector('pr-picker')], () => {
  const links = autoLinks(document)
  links.restore('station', 'acorn', first)
})
```

Each section has its own `data-pr-scope`. The nearest marked ancestor inside the root owns the group. Without one, the root owns it. The name can repeat in a different scope. Call the helper once per non-overlapping root. To connect hosts inside a shadow tree, pass its shadow root.

## Choose the keys

Give a control a partner, a panel or an output. All controls in a group need the same set of unique, nonempty string keys. The [linked controls guide](link-controls.md#choose-the-controls) covers each control's setup.

| Control | Keys |
| --- | --- |
| `pr-picker`, `pr-tabs` | Set `data-key` on each button or tab. Keep the tab's own `aria-controls` for its panel. |
| `select`, `pr-select` | Use single-selection option values. Mark the wrapper or the native field once. |
| `pr-sequence` | Give `options.items` an array of keys. Use `initial: false` so the link can set the starting position. |
| `pr-connected` | Use selectable control keys from the map. Its paired directory already follows the map. |

The helper waits for controllers to become ready. On initial connection it prefers the first native field's current value, then the first available shared key. A group without a native field starts from the first control's selection if available.

## Update a group

Change the buttons and option values for every partner in the same update. The helper observes changes inside its root, including added, replaced and removed controls. If a member remains and the old choice is still available, the group keeps it. A changed group reconnects silently. Unrelated groups keep their listeners and any pending work.

Call `links.refresh()` to rescan immediately after a DOM edit. When a Web Component still needs to initialize, its `pr-ready` event triggers another pass. The helper preserves your HTML fallback until the first connection. If that connection later loses all usable choices, it clears its outputs and hides its panels until it can reconnect. For a playlist whose steps depend on a search result, use the [changing list recipe](link-controls.md#when-the-list-itself-changes).

## Diagnose a connection

Read `links.groups` for fresh snapshots. Each gives you the group's `name`, owning `scope`, `controls`, `status`, current `value` and a `message` for unfinished connections.

```js
console.table(links.groups.map(({ name, status, value, message }) =>
  ({ name, status, value, message })))
```

- **waiting** — check that the control and its partner or display share a scope and register the interactive tags.
- **error** — try renaming a single option to `oak`. The message identifies the key mismatch. Change the matching button to `oak` and the group recovers.
- **ready** — try the picker with a keyboard. Each new selection updates both views once.

An optional `onError(group)` callback receives an error snapshot. The same details are available on the bubbling `pr-link-error` event.

## Save once and clean up

Use `onChange(detail)` or listen for the bubbling `pr-link-change` event on a parent. The detail includes `name`, `scope`, `source`, `value`, `previous` and an abort `signal`. It fires after the controls agree, once per changed group on input or form reset. Repeated presses, initial setup, fallback and restoration are silent. Use the signal to cancel work when a new choice arrives, the group reconnects or the owner stops.

When an app removes the root itself, call `links.destroy()` or pass a lifetime `signal` to `autoLinks` and abort it during component cleanup. Removing a control inside a running root is handled automatically. The controls keep their own actions when linking stops.

Use [linkControls](link-controls.md) directly for an explicit initial choice, grouped form resets or built-in hash history. Give each control one owner.

## Refresh a separate label after deleting a choice

A reconnect updates displays even when it falls back to another key. For a custom label, use this setup in place of the single-radio call above. Add `<p id="program"></p>` inside the section.

```js
const links = autoLinks(radio, {
  render({ scope, value }) {
    scope.querySelector('#program').textContent = value === 'pond' ? 'Birdwatch' : 'Story hour'
  },
  onChange({ value }) {
    console.log('Listener tuned to', value)
  },
})
```

Delete the selected option and its matching button together. The label follows the remaining station. The console stays quiet. If a framework renders the choices, let it finish the DOM update before forcing a synchronous `links.refresh()`.

## Restore a saved key

```js
const restored = links.restore('station', 'acorn')
if (!restored) console.log('Keeping the current station')
```

`restore(name, key, scope)` targets one ready group. Its scope defaults to the root passed to `autoLinks`. Pass the exact `data-pr-scope` element for a nested group. A successful restore returns `true`, cancels the group's pending work and renders with a null source. It never emits a change or writes history. A missing group, a waiting controller or an unavailable key returns `false`. When controls load late, initialize the group after [the components are ready](#put-two-radios-on-one-page).

## Mount the radio in Astro

For static Astro pages, use the radio module above in a normal `<script>`. With Astro's client-side page swaps, install the connection once per page and remove it before the next swap. The example assumes the same radio markup and theme imports as above.

```astro
<script>
  import { autoLinks } from 'playroom-theme/auto-links'
  import { definePicker } from 'playroom-theme/elements'

  definePicker()
  let lifetime: AbortController | undefined

  document.addEventListener('astro:page-load', () => {
    lifetime?.abort()
    const radio = document.querySelector('#radio')
    if (!radio) return
    lifetime = new AbortController()
    autoLinks(radio, { signal: lifetime.signal })
  })

  document.addEventListener('astro:before-swap', () => lifetime?.abort())
</script>
```

For React, return `links.destroy()` from the cleanup function of the effect that created the connection. An Angular host can register the same cleanup with `DestroyRef`. Keep URL updates in the framework and call `restore` when its chosen key changes. See the [Astro starter](../examples/astro-radio/README.md) for a working multi-page example.
