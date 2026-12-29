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

## Put a label beside the star

Load `collection.css` after the base sheet. Keep the action text stable as `aria-pressed` changes. The label wraps at narrow widths. Use `class="pr-favorite" data-variant="label"` directly on a native button if your own script manages its state.

```html
<pr-favorite variant="label">
  <button type="button" aria-pressed="false"><span aria-hidden="true">☆</span>Save to shelf</button>
</pr-favorite>
```
