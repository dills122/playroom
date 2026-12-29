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
  <output>Ready to tune</output>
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
const links = autoLinks(radio, {
  onChange({ value }) {
    radio.querySelector('output').textContent = value === 'pond' ? 'Birdwatch' : 'Story hour'
  },
})
```

In plain HTML, link `dist/native.css` and `dist/elements.css` and load `dist/elements.js` and `dist/auto-links.js`. Call `Playroom.autoLinks()` after both scripts and the markup load. The classic helper includes its own copy of the linking logic.

## Put two radios on one page

Copy the section and give the copy a different ID. Replace the single-radio setup with this module after registering the picker.

```js
const links = autoLinks(document, {
  onChange({ scope, value }) {
    scope.querySelector('output').textContent = value === 'pond' ? 'Birdwatch' : 'Story hour'
  },
})
```

Each section has its own `data-pr-scope`. The nearest marked ancestor inside the root owns the group. Without one, the root owns it. The name can repeat in a different scope. Call the helper once per non-overlapping root. To connect hosts inside a shadow tree, pass its shadow root.

## Choose the keys

Each group needs at least two controls with the same set of unique, nonempty string keys. The [linked controls guide](link-controls.md#choose-the-controls) covers each control's setup.

| Control | Keys |
| --- | --- |
| `pr-picker`, `pr-tabs` | Set `data-key` on each button or tab. Keep the tab's own `aria-controls` for its panel. |
| `select`, `pr-select` | Use single-selection option values. Mark the wrapper or the native field once. |
| `pr-sequence` | Give `options.items` an array of keys. Use `initial: false` so the link can set the starting position. |
| `pr-connected` | Use selectable control keys from the map. Its paired directory already follows the map. |

The helper waits for controllers to become ready. On initial connection it prefers the first native field's current value, then the first available shared key. A group without a native field starts from the first control's selection if available.

## Update a group

Change the buttons and option values for every partner in the same update. The helper observes changes inside its root, including added, replaced and removed controls. If a member remains and the old choice is still available, the group keeps it. A changed group reconnects silently. Unrelated groups keep their listeners and any pending work.

Call `links.refresh()` to rescan immediately after a DOM edit. When a Web Component still needs to initialize, its `pr-ready` event triggers another pass. For a playlist whose steps depend on a search result, use the [changing list recipe](link-controls.md#when-the-list-itself-changes).

## Diagnose a connection

Read `links.groups` for fresh snapshots. Each gives you the group's `name`, owning `scope`, `controls`, `status`, current `value` and a `message` for unfinished connections.

```js
console.table(links.groups.map(({ name, status, value, message }) =>
  ({ name, status, value, message })))
```

- **waiting** — check that the second control is in the same scope and register the interactive tags.
- **error** — try renaming a single option to `oak`. The message identifies the key mismatch. Change the matching button to `oak` and the group recovers.
- **ready** — try the picker with a keyboard. Each new selection updates both views once.

An optional `onError(group)` callback receives an error snapshot. The same details are available on the bubbling `pr-link-error` event.

## Save once and clean up

Use `onChange(detail)` or listen for the bubbling `pr-link-change` event on a parent. The detail includes `name`, `scope`, `source`, `value`, `previous` and an abort `signal`. It fires after the controls agree, once per changed group on input or form reset. Repeated presses and initial setup are silent. Use the signal to cancel work when a new choice arrives, the group reconnects or the owner stops.

When an app removes the root itself, call `links.destroy()` or pass a lifetime `signal` to `autoLinks` and abort it during component cleanup. Removing a control inside a running root is handled automatically. The controls keep their own actions when linking stops.

Use [linkControls](link-controls.md) directly for an explicit initial choice, silent restoration, grouped form resets or URL history. Give each control one owner.

## Refresh a separate label after deleting a choice

A reconnect is silent. If a visitor removes the active room in a tour, read the current menu after repairing both sets of options. Don't count this fallback as another visitor choice.

```js
function removeStation(key) {
  const select = radio.querySelector('select')
  if (select.options.length < 2) return
  const button = [...radio.querySelectorAll('button[data-key]')].find(b => b.dataset.key === key)
  const option = [...select.options].find(o => o.value === key)
  if (!option || !button) return
  option.remove()
  button.remove()
  links.refresh()
  radio.querySelector('output').textContent = select.value === 'pond' ? 'Birdwatch' : 'Story hour'
}
```

If the UI comes from a framework, wait for the DOM update first. Use the [inspector](inspector/index.html) to see whether the group is ready.
