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

## Restore a choice on first load

A Web Component can finish registering after your script runs. Replace the last line of the module above with this setup to start on Acorn FM.

```js
const links = autoLinks(radio)
const cancel = links.whenReady('station', ({ name, scope }) => {
  links.restore(name, 'acorn', scope)
})
```

`whenReady` runs once, immediately if the group is already ready. It waits for a usable group, including late registration or a repaired key. Call the returned `cancel()` to withdraw the request, or `links.destroy()` to stop everything. Without a scope, a name found in several places warns and ends the request; register again with the scope element. Use `links.restore(name, key, scope)` directly after startup. It returns false when the group or key is unavailable. Neither path saves or plays a sound.

### Which ready callback should I use?

| When you need… | Use | What you receive |
| --- | --- | --- |
| A controller for a specific element | `whenReady([picker], callback, { signal })` from `playroom-theme/elements` | The element controllers in order |
| A choice shared by a picker and a field | `links.whenReady('station', callback, scope)` | A group with matching keys and a usable value |
| The state after your framework commits a redraw | `links.refresh('station', scope)` | A snapshot with `ready`, `waiting` or `error` status |

Both `whenReady` calls return a function that cancels the wait. Create a fresh lifetime signal for every mount. The linking helpers return an idle owner for an already aborted signal. Scene helpers such as `worlds` and `bindScene` require a live one. Wrap event callbacks as `() => links.refresh()` so a DOM event never stands in for a group name.

## Connect a display

A single menu and an output or panel are enough. Try removing the picker from this example. Choose **Channel 2** and the output reads `acorn` while the active section shows **Story hour**.

- `data-pr-output="station"` writes the selected key as plain text. Keep it on a text-only element. Use a separate wrapper for icons and labels.
- `data-pr-panel="station"` shows a section when its `data-key` matches and hides it otherwise. Each key may have several sections or none. Set `hidden` in HTML for a sensible first paint before scripts run.
- Use `render` for anything computed, such as a localized label or an animated pointer. It runs **after** the controls, panels and outputs agree. A `null` source means initial setup, a reconnect or a silent restore.

[Playhouse Postcards](../after-school/playhouse/postcards.html#rocket) connects its picture picker and greeting sequence to two independent sets of panels. Its [script](../after-school/playhouse/valley.js) uses `render` to settle the stamp immediately on Back.

## Put two radios on one page

Try [Treehouse Radio](composing/index.html) for a complete, copyable HTML example. Change episodes independently, then disconnect and reconnect one radio. Its saved station and episodes return silently.

Copy the section and give the copy a different ID. Replace the single-radio setup with this module after registering the picker.

```js
const first = document.querySelector('#radio')
const links = autoLinks(document)
links.whenReady('station', () => {
  links.restore('station', 'acorn', first)
}, first)
```

Each section has its own `data-pr-scope`. The nearest marked ancestor inside the root owns the group. Without one, the root owns it. The name can repeat in a different scope. To connect hosts inside a shadow tree, pass its shadow root.

A component can call `autoLinks` on its own root, even when the page around it has an owner. The nested root keeps its controls, whichever owner mounts first. Panels and outputs follow the controls: one whose own group has no control inside the component still follows the outer choice. Call `destroy()` when the component unmounts, and the outer owner takes over any controls left on the page.

Mount order does change the starting value. A page owner that mounts first links the component’s controls until the component mounts, so it may write its choice into them or report keys that differ. Mount components first, as React and Vue effects do, to avoid this.

## Give a panel its own controls

A channel can show an episode list that remembers its place. Put the panel **outside** the child scope. The panel listens to the channel group and everything inside the scope uses its own episode keys. Copy a second child scope into another channel to give each a separate memory while the page stays mounted.

```html
<main id="tv">
  <label>Channel
    <select data-pr-link="channel">
      <option value="red">Red</option>
      <option value="blue">Blue</option>
    </select>
  </label>
  <section data-pr-panel="channel" data-key="red">
    <div data-pr-scope>
      <label>Episode
        <select data-pr-link="episode">
          <option value="kite">Kite day</option>
          <option value="owl">Night flight</option>
        </select>
      </label>
      <output data-pr-output="episode">kite</output>
    </div>
  </section>
  <section data-pr-panel="channel" data-key="blue" hidden>Live TV</section>
</main>
```

```js
import { autoLinks } from 'playroom-theme/auto-links'

const tv = document.querySelector('#tv')
const channels = autoLinks(tv)
const strip = tv.querySelector('[data-pr-scope]')
channels.whenReady('episode', () => channels.restore('episode', 'owl', strip), strip)
```

A panel with its own `data-pr-scope` looks for the channel inside itself. Move that scope one level inward if the channel changes and the panel stays put. Inside a picker, nest another picker or a separate scope to isolate its buttons. Put `data-pr-command` on an unrelated action like Help. Alternatively wrap only the picker’s own buttons in `<div data-pr-root>`.

## Read a child after changing its options

If you reuse one pair of episode menus for several channels, finish updating both menus before reading the child. A channel’s `onChange` guarantees the channel controls agree. Child controls changed by your own rendering may still be waiting for the next automatic scan.

```js
// Call after both lists have been rendered.
function saveEpisode() {
  const episode = channels.refresh('episode', strip)
  if (episode.status === 'ready') {
    console.log('Save this episode', episode.value)
  } else {
    console.warn(episode.message)
  }
}
```

`refresh(name, scope)` checks one group synchronously. It returns a snapshot with a string `value` when ready, or a `message` when waiting or in error. The scope is the element marked `data-pr-scope` or the mounted root. Leave it out to use the root’s group, or else the only group with that name. A missing group reports `waiting`, and so does a name found in several scopes. If a framework owns the menus, call this after it commits both changes. The method cannot wait for network requests or future renders. Use `refresh()` without arguments for a full rescan after moving controls between groups.

## Choose the keys

Give a control a partner, a panel or an output. All controls in a group need the same set of unique, nonempty string keys. The [linked controls guide](link-controls.md#choose-the-controls) covers each control's setup.

| Control | Keys |
| --- | --- |
| `pr-picker`, `pr-tabs` | Set `data-key` on each button or tab. Keep the tab's own `aria-controls` for its panel. |
| `select`, `pr-select` | Use single-selection option values. Mark the wrapper or the native field once. |
| `pr-sequence` | Give `options.items` an array of keys. Use `initial: false` so the link can set the starting position. |
| `pr-connected` | Use selectable control keys from the map. Its paired directory already follows the map. |

The helper waits for controllers to become ready. On initial connection it prefers the first native field's current value, then the first available shared key. A group without a native field starts from the first control's selection if available. A disabled `select` still counts, so a saved value in a read-only or loading form stays. A picker or tabs with every button disabled does not. Assigning a field’s `value` alone sends no event. To restore from code, use `links.restore('station', key)` even while the select is disabled. Dispatching `change` models input and can start a save.

Native radio buttons and checkboxes cannot join a group directly. For one choice, use a single `select` or put the visible choices in a `pr-picker`. The [saved gallery](../COMPOSING.md#build-a-saved-gallery) shows a picker with an inner grid, a menu and a catalog sharing one filter.

When a form must keep native radio semantics, leave `data-pr-link` off its inputs. Give the form `id="tuner"` and its two radios `name="station"`. Use `value="acorn"` and `value="pond"` to match the linked controls above. Use this in place of the single `autoLinks` call. Both paths call your own `saveStation` once for a new choice.

```js
const form = document.querySelector('#tuner')
const life = new AbortController()
const links = autoLinks(radio, {
  signal: life.signal,
  render({ value }) { form.elements.namedItem('station').value = value },
  onChange({ value }) { saveStation(value) },
})
form.addEventListener('change', event => {
  const input = event.target
  if (input.name !== 'station' || !input.checked) return
  if (links.restore('station', input.value)) saveStation(input.value)
}, { signal: life.signal })
// Call life.abort() when removing the widget.
```

The form still owns its reset and disabled options. If you reset it, read its new radio value after the native reset finishes and call `restore` for a silent update. Use `data-pr-output="station"` to show the selected key.

A `pr-grid` inside a picker arranges its choices. Buttons owned by `pr-command`, `pr-toast`, `pr-actions`, `pr-path` and `pr-inspector` are separate controls. Mark your own extra button with `data-pr-command`. A nested picker owns its own buttons.

## Update a group

Change the buttons and option values for every partner in the same update. The helper observes changes inside its root, including added, replaced and removed controls. If a member remains and the old choice is still available, the group keeps it. When that choice disappears or becomes disabled, Playroom tries the first native menu's explicit HTML default (`selected`), then the first control's first key enabled on all partners. This keeps a browser’s temporary selection during a DOM patch from deciding the fallback. A changed group reconnects silently. Unrelated groups keep their listeners and any pending work.

Options can arrive one control at a time. While their keys differ, the group reports `error` and saves nothing. It keeps the last choice and restores it when the keys agree again, unless the visitor chooses something else or resets the form in the meantime. A canceled reset changes nothing. A choice that is gone from the finished set falls back as above, and is not restored if the key returns later.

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

A group that stays unconnected for five seconds also logs a console warning. [Find a broken connection](wiring-warnings.md) lists each warning code and how to silence the ones your page already handles.

## Save once and clean up

Choose one save point. `onChange(detail)` and the bubbling `pr-link-change` event report one new choice after the controls agree. Both supply `name`, `scope`, `source`, `value`, `previous` and a per-change `signal`. A parent listener hears the event once. `onHost(control, 'pr-link-change')` can hear it on any partner. [When a change event fires](events.md#linked-groups) covers repeated presses, code and form resets.

| During a pending save | What happens to its signal |
| --- | --- |
| Redraw buttons, reorder partners or replace a whole picker while its select stays | The write stays current if the scope, group name and selected key survive. |
| Move the picker into a second scope | The save stays with the original group if a partner survives there. The new scope keeps its own selection. |
| Choose a new value, successfully restore, lose the key or replace all partners at once | The old signal is aborted. Only changed visitor input starts a new save. |
| Destroy the owner | All its pending signals are aborted. |

Check `signal.aborted` before committing a deferred result. Cancellation cannot undo a completed write. Give a save that must survive unmounting its own lifetime outside the widget. If you replace a sequence's external buttons, supply the new references in its options. See the [saved gallery](../COMPOSING.md#build-a-saved-gallery) for redraw, focus recovery and cleanup in plain HTML, Astro and React.

When an app removes the root itself, call `links.destroy()` or pass a lifetime `signal` to `autoLinks` and abort it during component cleanup. Removing a control inside a running root is handled automatically. The controls keep their own actions when linking stops.

Use [linkControls](link-controls.md) directly for an explicit initial choice, grouped form resets or built-in hash history. Give each control one owner. Two mounts on the same root reach the same input, even through a `pr-select` wrapper. Playroom keeps the first binding and reports the conflict on the second. Stop the first owner and call `links.refresh(name, scope)` on the second to retry, or remove the redundant mount. Use a single `autoLinks` owner around repeated widgets and give each widget its own `data-pr-scope`.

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

`restore(name, key, scope)` targets one ready group. Without a scope it uses the root’s group, or else the only group with that name, judged by what is on the page at that moment. Pass the exact `data-pr-scope` element when several scopes share the name, or it warns and returns `false`. A successful restore returns `true`, cancels the group's pending work and renders with a null source. It never emits a change or writes history. A missing group, a waiting controller or an unavailable key returns `false`. When controls load late, initialize the group after [the components are ready](#put-two-radios-on-one-page).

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
