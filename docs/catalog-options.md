# Search visible fields and return to the same list

The [Nick field test](research/after-school-field-test/nick.md) found 58 matches for “html” because every page URL ended in `.html`. In 0.18, use `searchFields` to choose what a visitor can find. The same options work with the [Web Component](web-components.md#start-a-catalog-once) and the [catalog helper](data-helpers.md).

```html
<label>Find a story <input type="search"></label>
<label>Kind <select><option value="">All</option><option>Comic</option></select></label>
<pr-catalog>
  <a href="owl.html" data-kind="Comic">Night Watch</a>
  <a href="fox.html" data-kind="Story">The Red Trail</a>
</pr-catalog>
<script>
  const shelf = document.querySelector('pr-catalog')
  const items = [...shelf.children].map(link => ({
    id: link.href, title: link.textContent, kind: link.dataset.kind, link
  }))
  shelf.options = {
    items, search: document.querySelector('input[type=search]'),
    searchFields: ['title'], rankBy: 'title',
    filters: { kind: document.querySelector('select') },
    restoreOnShow: true,
    render: item => item.link
  }
</script>
<script defer src="dist/elements.js"></script>
```

The links work before registration. The element draws once on mount. With the direct helper, use `const controller = catalog(items, options)` and pass a `list` node in the options. Call `controller.update()` for the first draw and `controller.destroy()` on removal.

**Choose searchable keys.** Use top-level keys, including fields with arrays of tags. Each word can match a different field. Accent and apostrophe folding, optional `plurals` and `rankBy` still apply. Rendering and saved filtering receive the original row and ID. Omit `searchFields` to match all enumerable values. An empty array gives no matches for a nonempty search.

**Return with Back.** A browser can restore or clear a field without firing an input event. With `restoreOnShow: true`, the catalog checks search, sort and filter controls one task after `pageshow`. Only changed controls that affect the current query trigger a redraw and the usual change notification. Explicit `update({ query, where, order, onlySaved })` values still take precedence during that check. Call `update()` to read all controls again. The option stores no history or draft and defaults to off.

## Keep keyboard focus when a result disappears

Catalog keeps focus on a surviving item's matching control across redraws. Give items stable IDs. If removing a saved item also removes its row, opt into `focusOnRemove` to choose where focus goes next. A fixed target works well when a results counter explains what changed.

```js
const count = document.querySelector('#found') // <p id="found" tabindex="-1">
const shelf = catalog(items, {
  list, render, focusOnRemove: count,
  change(results) { count.textContent = results.length + ' items left' },
})
shelf.update()
```

For repeated actions, set a stable `data-action` on each button, such as `data-action="pin"`. Return a neighboring action or the filter when nothing is left.

```js
const pins = collection(items.map(item => item.id), {
  key: 'shelf-pins', change: () => shelf.update(),
})
const shelf = catalog(items, {
  list, saved: pins, only: () => pinnedOnly.checked,
  render(item) {
    const row = document.createElement('li')
    const pin = document.createElement('button')
    pin.type = 'button'
    pin.dataset.action = 'pin'
    pin.textContent = 'Pin ' + item.title
    pins.mark(pin, item.id)
    pin.onclick = () => pins.toggle(item.id)
    row.append(pin)
    return row
  },
  focusOnRemove: ({ next, previous }) => next ?? previous ?? pinnedOnly,
})
pinnedOnly.addEventListener('change', () => shelf.update())
shelf.update()
```

A changed pin redraws nothing by itself. The collection's `change` callback asks the shelf to draw again, so an unpinned row leaves the pinned view and focus moves on.

The `only` callback reads an external checkbox. The listener on that checkbox asks the shelf to evaluate it again. To add sorting, pass `sort: document.querySelector('#order')` with these options.

```html
<label>Title <select id="order">
  <option value="title">A to Z</option>
  <option value="-title">Z to A</option>
</select></label>
```

Close a detail dialog before an intentional deletion. If results refresh while it stays open, see [how dialogs find a replacement opener](dialogs.md).

The callback receives the removed `key` (the item's ID or the item), its previous zero-based `index`, the detached `control`, its `action` string or null, and `next` and `previous` candidate controls. The search starts at the old position in the new results and scans forward, then looks backward before that position. Candidates need the same tag, control type and nonempty action. Catalog skips ambiguous matches, disabled controls, and hidden or inert subtrees. Each candidate can be null.

The callback runs after the empty state, count and `change` callback update. Return null or undefined to leave focus alone. A search field or another control that already received focus keeps it. Omit the option to retain the browser's normal removal behavior. The same option works on `pr-catalog`.

## Put a label beside the star

Load `collection.css` after the base sheet. Keep the action text stable as `aria-pressed` changes. The label wraps at narrow widths. Use `class="pr-favorite" data-variant="label"` directly on a native button if your own script manages its state.

```html
<pr-favorite variant="label">
  <button type="button" aria-pressed="false"><span aria-hidden="true">☆</span>Save to shelf</button>
</pr-favorite>
```
