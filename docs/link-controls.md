# Connecting Playroom controls

Start with the relationship between the parts. A picker and a menu might choose the **same** radio station. A search box, on the other hand, produces a **new list** for the reader. These need different connections.

| What the visitor does | What to use | Try it |
| --- | --- | --- |
| Chooses a picture or shows a label | Use [automatic panels and outputs](auto-links.md#connect-a-display) on the matching HTML | [Postcards](../after-school/playhouse/postcards.html#rocket) |
| Picks a station by name or number | Give both views the same keys and use `linkControls` | [Radio](https://dills122.github.io/playroom/docs/components/#link-controls) |
| Visits a spot on a map, changes the time of day, goes Back | Link the map and steps. Keep time in a second group and opt into a URL prefix | [Trail guide](https://dills122.github.io/playroom/docs/components/#trail-guide) |
| Searches, pages through the matches and opens details | Pass results from `change(rows)` to a sequence and show the current row in a drawer | [Field notes](https://dills122.github.io/playroom/docs/components/#browse-results) |
| Opens another page from an illustration | Keep the destination in a real link and use a [command directory](connected.md#pair-a-picture-with-a-menu) | [Bedroom](../after-school/barbie/index.html) |

For a group that changes as you add and remove controls, start with [automatic linking](auto-links.md). [Inspect the radio](inspector/index.html) to see live connections and try repairing a key.

## Add visual feedback

Use the shared render callback to drive [motion](motion.md) after a selection changes. A silent restore should render the end pose without a sound. Give [cross-page trips](travel.md) one navigation owner. The [Tidepool Detectives starter](../starters/loading/README.md) shows how to derive a progress bar and a next step from one saved record.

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

Use a single `select` or a `pr-picker` for one choice. Native radios and checkboxes cannot be direct members. A `pr-grid` inside a picker keeps its buttons as choices. A [helper inside the picker](auto-links.md#choose-the-keys) owns its own buttons.

Set each host's options as usual. A group accepts one element or an array of elements. Use unique, nonempty string keys. All views in a group need the same set, including across map layouts. Keep keys consistent when refreshing a component. To switch to a different set, destroy the link and create a new one.

Two controls can list keys in opposite orders. Wide and tall maps can do the same. A frame that adds or removes keys invalidates an explicit link. Playroom releases the link and emits `pr-error` on the map so you can repair the project and reconnect. [Automatic links](auto-links.md#diagnose-a-connection) report mismatches and recover when the keys match again.

A link you make with `linkControls` refuses a choice that one of its controls cannot take, such as one in a picker inside a disabled fieldset. [Automatic links](auto-links.md) instead pass over a disabled `select`, or a picker or tabs with every button disabled. The other controls keep working, and it catches up when it can be used again.

A control can only have one selection owner. A `pr-select` and the native `select` inside it share this limit. Before switching from automatic linking to explicit linking, remove the `data-pr-link` markers and destroy or refresh the automatic owner. A second owner throws during setup and leaves the first one running. TypeScript checks known Playroom tag names, and Playroom checks untyped DOM references at runtime.

## Restore a visit

Calling `select()` or `selectKey()` on a linked control updates its partners without calling `onChange` or writing to the URL. For multiple keys, prefer one `restore()`. Direct assignments to a native field’s `value` do not dispatch a browser event. [Read the event guide](events.md).

```js
const trail = linkControls({ stop: [map, walk], shift: time }, {
  initial: { stop: 'gate', shift: 'day' },
  hash: 'trail',
  render({ stop, shift }) {
    showNote(stop, shift)
  },
  onChange({ stop }, { changed }) {
    if (changed.includes('stop')) recordVisit(stop)
  },
})
```

Here `showNote` and `recordVisit` are site functions. [See the complete trail](components/helper-recipes.js). A valid address like `#trail/pond/night` overrides the initial choices. Group order determines the order in the address, so keep it stable. Omit `hash` if your router already manages the address. If a Playroom world already writes the URL, omit `hash` here or give that world `history: false`. Playroom rejects competing writers even when their prefixes differ.

- The link waits for all participating controllers. `value` is undefined until they are ready. The default is the first key of each group's first control.
- `render(value, source)` runs after the views agree. The source is the originating control on input, including a repeat press. It is null on startup, Back, Forward, `restore` and a selection made by code. Map measurement does not count as input.
- `trail.restore({ shift: 'night' })` updates the group and calls render without writing history. It returns false for an unknown or unavailable key. Use this to follow an app router. Avoid setting the same controls again inside render.
- `trail.destroy()` or an `AbortSignal` passed as `signal` releases the listeners. The original components keep working. Unmount the link before replacing hosts in a framework.
- Invalid groups throw during immediate setup. If a host upgrades later, listen for the bubbling `pr-error` event and read `event.detail.error`. An element with `manual` will wait until you mount it.

## Share a picture

The [Postcard Club example](../examples/post/index.html) links a picker and a sequence. Only the selected picture goes into the address. Try Next, then Back. The preview changes and the message stays private.

The browser normally updates the address immediately. During rapid input it can ignore a write or throw. Playroom still draws the new picture immediately and retries the latest choice on a bounded timer. Pass the optional `onAddress` callback to tell visitors when to wait before copying a link.

```js
const hint = document.querySelector('#address') // A visible element with role="status"
const pictures = linkControls({ picture: [picker, sequence] }, {
  hash: 'picture',
  onAddress(status) {
    hint.textContent = status === 'pending' ? 'Updating picture link…'
      : status === 'failed' ? 'Choose a picture again to retry.' : ''
  },
})
```

| Status | When it occurs |
| --- | --- |
| `pending` | A write was refused. Further choices replace the pending target without restarting its timer. |
| `ready` | The browser accepted the address, or a newer navigation or silent restore canceled the pending work. |
| `failed` | The retries ended and the address still differs. Another press can try again. |

Successful writes during normal use need no status update. Retries never fire a second change event or save. Back, Forward, an unrelated anchor, a successful restore, page departure or destroying the link cancels pending work. A silent restore leaves the address alone. Keep `hash` unset if a router owns navigation.

## Connect an effect or a save

[Build Pinecone FM in Astro](../starters/astro/index.html) or read [the complete wiring](../examples/astro-radio/src/radio.js). The same helpers work in plain JavaScript. An app only needs to supply DOM elements and cleanup.

| Event | `render(value, source)` | `onChange(value, detail)` |
| --- | --- | --- |
| Initial display or a valid restore | Runs with a null source | Silent |
| A visitor picks a new value | Runs after all the controls agree | Once, after render |
| A control reports the same selection again | Runs with that control | Silent |
| Your code selects on one control | Runs with a null source | Silent |
| Form reset changes two groups | Runs once | Once with both names in `changed` |
| Form reset lands on an unavailable default | Shows the first shared enabled option in the resetting menu | Silent for that group |
| History restores a different selection | Runs with a null source | Silent |
| An invalid key or a resize | Silent | Silent |

`detail.previous` contains the last selection. `detail.changed` lists the affected groups in declaration order. `detail.source` is the originating element. Use `detail.signal` for work that becomes stale on a new choice, a successful restore or teardown. A repeat input leaves the work running.

```js
import { linkControls } from 'playroom-theme/links'
import { saveSlot } from 'playroom-theme/progress'

export function mount(root) {
  const life = new AbortController()
  const slot = saveSlot('guide.station', { station: 'pond' }, {
    validate: data => ['pond', 'acorn'].includes(data?.station),
    latest: ['station'],
  })
  const output = root.querySelector('output')
  linkControls({
    station: [root.querySelector('pr-picker'), root.querySelector('select')],
  }, {
    signal: life.signal,
    initial: { station: slot.data.station },
    render({ station }) { output.textContent = station },
    onChange({ station }) {
      slot.data.station = station
      slot.save()
    },
  })
  return () => life.abort()
}
```

One controller owns selection. A linked partner updates silently. Listening for a second event on that partner misses input from other views. Use `render` for the shared display and `onChange` for work like a save. If an animation is still settling when another choice arrives, check `detail.signal.aborted` before writing its result. The signal tells your work when to stop. It cannot undo a completed write.

The lifetime signal passed into `linkControls` lasts for the entire mount. Pass it to `coordinateMotion` too and abort it when your component leaves the page. The per-change signal has a shorter lifetime. Keep links and shared navigation in your framework. If a router manages addresses, leave `hash` unset, call `restore` for router updates and use only one navigation handler per link.

## When the list itself changes

In [Browse search results](https://dills122.github.io/playroom/docs/components/#browse-results), the catalog owns search, and the sequence reads the latest match list with `items: () => matches`. Its first step changes whenever a query changes. The drawer reads the selected record only when opened. Try returning zero results after opening a fact. The old fact should be unavailable.

The [Saturday TV source](../after-school/kids-wb/saturday.js) combines both patterns. Three tuners and a channel sequence share a show slug. The comic sequence reads the current show's panels separately. [Tune directly to Boo Crew](../after-school/kids-wb/index.html?show=boo-crew), switch channels, then press Back. The site saves the slug in the address and keeps the comic panel number in `history.state`. The browser's `popstate` handler calls `tv.restore({ channel })`, so Back updates all four tuners without replaying motion or adding a second history entry.

Run `npm run test:build-path` from a checkout with Playwright browsers installed to exercise the [fresh project](../test/build-path.mjs) and [linked control tests](../test/linked-controls.mjs).
