# Connecting Playroom controls

Start with the relationship between the parts. A picker and a menu might choose the **same** radio station. A search box, on the other hand, produces a **new list** for the reader. These need different connections.

| What the visitor does | What to use | Try it |
| --- | --- | --- |
| Picks a station by name or number | Give both views the same keys and use `linkControls` | [Radio](https://dills122.github.io/playroom/docs/components/#link-controls) |
| Visits a spot on a map, changes the time of day, goes Back | Link the map and steps. Keep time in a second group and opt into a URL prefix | [Trail guide](https://dills122.github.io/playroom/docs/components/#trail-guide) |
| Searches, pages through the matches and opens details | Pass results from `change(rows)` to a sequence and show the current row in a drawer | [Field notes](https://dills122.github.io/playroom/docs/components/#browse-results) |
| Opens another page from an illustration | Keep the destination in a real link and use a [command directory](connected.md#pair-a-picture-with-a-menu) | [Bedroom](../after-school/barbie/index.html) |

## Connect two views

Pick keys that describe the content. These two views intentionally use opposite orders.

```html
<section data-playroom="garden">
  <pr-picker id="stations" class="pr-nav" role="group" aria-label="Station">
    <button type="button" data-key="pond">Pond Radio</button>
    <button type="button" data-key="acorn">Acorn FM</button>
  </pr-picker>
  <label>Channel
    <select id="channels" class="pr-input">
      <option value="acorn">Channel 2</option>
      <option value="pond" selected>Channel 1</option>
    </select>
  </label>
  <output id="show">Birdwatch</output>
</section>
```

For Tailwind, import `playroom-theme` and `playroom-theme/elements.css` after Tailwind in your CSS entry. Run this module after the markup.

```js
import { definePicker } from 'playroom-theme/elements'
import { linkControls } from 'playroom-theme/links'

definePicker()
const stations = document.querySelector('#stations')
const channels = document.querySelector('#channels')
const shows = { pond: 'Birdwatch', acorn: 'Story hour' }
const radio = linkControls({ station: [stations, channels] }, {
  render({ station }) {
    document.querySelector('#show').textContent = shows[station]
  },
})
```

For plain HTML, load the base theme, `dist/elements.css`, `dist/elements.js` and `dist/links.js`. The scripts register the tags and expose `Playroom.linkControls`. Use the code from `const stations` onward with that spelling after both scripts load. **Download HTML ZIP** in the [live example](https://dills122.github.io/playroom/docs/components/#link-controls) gives you a complete offline folder.

Try renaming Acorn FM or moving it to the top of the menu. Keep the key `acorn` in both places. Change that key in only one place to see a diagnostic naming the group, control and missing key.

## Choose the controls

| Control | Where the keys come from |
| --- | --- |
| `pr-picker` | `data-key` on each button |
| `pr-tabs` | `data-key` on each tab. Keep its `aria-controls` pointing to its own panel |
| `select` or `pr-select` | Each option's value in a single-choice select |
| `pr-sequence` | A fixed array of strings in `options.items`. Use `initial: false` to let the group set the starting position |
| `pr-connected` | Selectable control keys in the map. The paired text directory already follows the map |

Set each host's options as usual. A group accepts one element or an array of elements. Use unique, nonempty string keys. All views in a group need the same set, including across map layouts. Keep keys consistent when refreshing a component. To switch to a different set, destroy the link and create a new one.

## Restore a visit

```js
const trail = linkControls({ stop: [map, walk], shift: time }, {
  initial: { stop: 'gate', shift: 'day' },
  hash: 'trail',
  render({ stop, shift }, source) {
    showNote(stop, shift)
    if (source) recordVisit(stop)
  },
})
```

Here `showNote` and `recordVisit` are site functions. [See the complete trail](components/helper-recipes.js). A valid address like `#trail/pond/night` overrides the initial choices. Group order determines the order in the address, so keep it stable. Omit `hash` if your router already manages the address.

- The link waits for all participating controllers. `value` is undefined until they are ready. The default is the first key of each group's first control.
- `render(value, source)` runs after the views agree. The source is the originating control on input, including a repeat press. It is null on startup, Back, Forward and `restore`. Map measurement does not count as input.
- `trail.restore({ shift: 'night' })` updates the group and calls render without writing history. It returns false for an unknown or unavailable key. Use this to follow an app router. Avoid setting the same controls again inside render.
- `trail.destroy()` or an `AbortSignal` passed as `signal` releases the listeners. The original components keep working. Unmount the link before replacing hosts in a framework.
- Invalid groups throw during immediate setup. If a host upgrades later, listen for the bubbling `pr-error` event and read `event.detail.error`. An element with `manual` will wait until you mount it.

## When the list itself changes

In [Browse search results](https://dills122.github.io/playroom/docs/components/#browse-results), the catalog owns search, and the sequence reads the latest match list with `items: () => matches`. Its first step changes whenever a query changes. The drawer reads the selected record only when opened. Try returning zero results after opening a fact. The old fact should be unavailable.

The [Saturday TV source](../after-school/kids-wb/saturday.js) combines both patterns. Three tuners and a channel sequence share a show slug. The comic sequence reads the current show's panels separately. The site owns focus and the saved panel number.

Run `npm run test:build-path` from a checkout with Playwright browsers installed to exercise the [fresh project](../test/build-path.mjs) and [linked control tests](../test/linked-controls.mjs).
