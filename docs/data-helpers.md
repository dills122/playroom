# Save progress and filter a catalog

Use `playroom-theme/collection` and `playroom-theme/progress` in a module. For classic scripts, load `collection.js` and `progress.js` and use the same functions on `Playroom`. Both helpers leave the DOM and storage alone until called.

## Save one list

Give items permanent string or integer IDs. Display order can change without losing someone's collection.

```js
import { collection } from 'playroom-theme/collection'

const album = collection(['shell', 'feather', 'star'], {
  key: 'beach-finds',
  total: document.querySelector('#count'),
  rewards: document.querySelector('#prizes'),
  notice: document.querySelector('#storage-warning'),
})
await album.addAsync('shell')
```

```html
<p id="storage-warning" hidden>Saving is unavailable. Keep this tab open to keep your finds.</p>
<p id="count"></p>
<div id="prizes">
  <button data-unlock="0">Shell card</button>
  <button data-unlock-count="2">Any two finds</button>
  <button data-unlock="*">Complete album</button>
</div>
```

`data-unlock` accepts a zero-based index into the original ID list or `*` for all items. Use `data-unlock-count="6"` for any six items. Put one condition on each button.

With a `key`, each operation reads the current list before applying an addition, removal or toggle. A second tab can add a feather without erasing the shell. Call `album.refresh()` to reload an idle tab and repaint its counters and rewards. For custom controls, call `album.mark(button, id)` again. Mutation methods report whether membership changed. If storage fails, edits stay in memory and the next mutation retries pending changes against the latest readable list. Supply a hidden `notice` to show a warning.

## Save a collection alongside other fields

Use one storage owner. Let `saveSlot` own the key and give the collection its live array.

```js
import { saveSlot } from 'playroom-theme/progress'
import { collection } from 'playroom-theme/collection'

const slot = saveSlot('beach-club', { owned: [], selected: null }, {
  sets: ['owned'],
  validate: ({ selected }) => selected === null || typeof selected === 'string',
  notice: document.querySelector('#save-status'),
  onStatus: state => console.log(state),
})
const finds = collection(['shell', 'feather', 'star'], {
  owned: slot.data.owned,
  stale: 'drop',
  total: document.querySelector('#count'),
})

async function collect(id) {
  finds.add(id)
  slot.data.selected = id
  const saved = await slot.saveAsync()
  finds.refresh()  // Repaint after a merge, refresh or reset.
  return saved
}
```

- Pass `initial` to copy an imported list, keeping known IDs once. Since 0.16, `owned` also drops unknown and duplicate IDs by default. It cleans up the shared array in place on mount, refresh and each edit. Persist the cleaned record on your next save. Set `stale: 'strict'` to keep the previous error on invalid ownership. Invalid or duplicate master IDs always throw.
- `sets` identifies fields containing unique IDs. A save merges independent additions and removals in these fields. Ordinary arrays, nested objects and scalars each count as one field. Modify arrays in place so mounted controls keep their references.
- The seed lists the fields that may be stored. A `null` seed accepts a JSON value. Narrow its shape with `validate`. In TypeScript, pass the record type explicitly, for example `saveSlot<{ owned: string[], selected: string | null }>(...)`.
- `onStatus` receives the initial status and each change. `restored` describes the initial read only. Use `slot.status` for the current state. A successful save reports `saved`. A missing or reset slot reports `empty`.

### Recover a failed save

Check the boolean returned by `save()` or `await saveAsync()` before displaying a saved message. A failed save keeps your edits in `slot.data`.

| Status | What to do |
| --- | --- |
| `memory` | Keep the tab open. Offer a retry after storage becomes available. |
| `invalid` | Check the record and validator. On a broken initial read the seed stays available. An explicit save can replace that broken record. |
| `partial` | Independent edits were saved. The fields in `slot.conflicts` were held for review. Both save methods return `false`. |
| `conflict` | Another writer edited the same field or cleared the slot. Keep a copy of the local draft. Let the user decide whether to call `slot.refresh()` to load the saved copy, then reapply the edits they want and save again. |

A successful `refresh()` discards unsaved changes. A reset clears just this key and refuses to delete a newer save from another tab. Repaint dependent controls after either operation. Idle pages do not subscribe to storage changes automatically. To update them, see [Follow another tab](#follow-another-tab).

### Resolve a disagreement

If one tab changes the hour to 3 and another changes it to 5, the second tab keeps its draft of 5. It can still save a name or add a visit to the pond. Read `slot.conflicts.hour` to show the other tab's 3. Give visitors a visible notice or use `onStatus`. Otherwise Playroom logs a warning on entering a conflict or partial save.

```js
const slot = Playroom.saveSlot('pond', {
  hour: 0, name: '', visited: [], sort: 'name', run: { level: 1, score: 0 }
}, { sets: ['visited'], latest: ['sort'], notice: document.querySelector('#status') })

async function keepMyHour() {
  slot.keep('hour')
  return await slot.saveAsync()
}
```

Use `refresh()` to accept the stored copy and discard all unsaved edits. `keep()` acknowledges only the reviewed value. A later edit by another tab can still conflict. Use `latest` for independent preferences where the last writer should win and `sets` for unordered ID lists. Keep fields that must change together in a single object, such as `run` above. The validator must accept the merged record before it can be saved. A cleared record stays cleared.

### Coordinate two tabs

Synchronous methods handle stale copies by reading before writing. A read followed by a write is still two operations. For overlapping writes use `saveAsync` and `resetAsync`, or `addAsync`, `removeAsync` and `toggleAsync` on keyed collections, **in every writer**. Await each operation before editing the draft again. These methods serialize operations per key with the Web Locks API when available. In contexts without Web Locks they fall back to the synchronous behavior. A queued writer checks for storage propagation after lock handoff. The wait is bounded because a no-op may never generate a storage event. Local storage has no cross-process transaction guarantee. Simultaneous writes from clients that skip the lock can still race. Comparisons use saved values, so a change and reversal between reads is indistinguishable from an unchanged record.

### Save before leaving

If your app chooses when to navigate, wait for the write and check the result. For example, use a button to save and continue with the slot and notice from the example above.

```html
<button type="button" id="continue">Save and continue</button>
```

```js
const next = document.querySelector('#continue')
next.addEventListener('click', async () => {
  next.disabled = true
  try {
    if (await slot.saveAsync()) location.assign('/club/')
  } finally {
    next.disabled = false
  }
})
```

On failure, the draft stays available for retry or conflict resolution. For a keyed collection, await each mutation and check the storage notice for failure. Its return value tells you whether membership changed.

With Web Locks, Playroom also waits for writes started in the same click as an ordinary, unmodified, same-origin link to a different path or query in this tab. The link opens when those writes finish, or after 1.5 seconds. It opens even if a write fails, so a full disk or damaged save cannot trap a visitor, but edits that were not saved are lost. To stay on the page after a failure, use the button pattern above. This does not cover links with special attributes such as `download` or `rel`, canceled clicks, new tabs, or routers. Use the explicit pattern when navigation matters.

A reload, tab close or other interruption can only trigger a best-effort synchronous write on `pagehide`. It cannot wait for a lock. Two forced exits can still race, so save as the visitor works.

### Follow another tab

Listen for `storage` to show another tab's changes without a reload. Don't call `refresh()` straight from the listener. It drops edits that are still being saved, with no warning. Wait until this tab has finished its own saves.

```js
const slot = saveSlot('umbrellas', { claimed: [] }, { sets: ['claimed'] })
let saving = 0
let behind = false

async function claim(id) {
  if (slot.data.claimed.includes(id)) return true
  slot.data.claimed.push(id)
  paint()
  saving++
  const saved = await slot.saveAsync()
  saving--
  if (behind) follow()
  return saved
}

function follow() {
  behind = saving > 0
  // Keep a draft that is waiting for the visitor's decision.
  if (behind || !['saved', 'empty'].includes(slot.status)) return
  slot.refresh()
  paint()
}

addEventListener('storage', (event) => {
  if (event.key === 'umbrellas') follow()
})
```

Start every save right after its edit, as `claim` does. `paint` is your own function that draws from `slot.data`.

## Filter a live list

```js
import { catalog } from 'playroom-theme/collection'

const games = catalog(rows, {
  search: document.querySelector('#search'),
  filters: {
    players: document.querySelector('#players'),
    stars: document.querySelector('#minimum-stars'),
  },
  predicates: { stars: (row, value) => row.stars >= Number(value) },
  rankBy: 'title',
  plurals: true,
  change: renderGames,
})
games.update()
// After fetching another batch, keep the current filters and query.
games.replace(nextRows)
```

A control value of `"2"` matches a player count of `2`, including numbers inside an array. Explicit `where` values stay typed, so `games.update({ where: { players: 2 } })` distinguishes the number from the string. A predicate runs for each row when its filter is active. It can inspect other fields to test a range. Empty controls and unchecked checkboxes skip the filter.

Numbers sort by value, and text sorts with its digits in order. `rankBy` prefers exact matches, then matches containing all search terms. Explicit ordering takes precedence, including `featured` for source order. `plurals` enables simple English suffix matching such as “taxis” and “taxi”. Both options are off by default. Pass a second query argument to `replace` to change the active query or `{}` to read the controls again. Call `destroy()` when removing the catalog.

- **Reset.** A `<button type="reset">` in the same form as the controls clears them and refreshes the results. If you cancel the event to do more, call `games.reset()` yourself.
- **Keyboard focus.** `update()` and `replace()` draw new tiles. Give items an `id` if you replace them with fresh copies. Within each tile, Playroom matches the control’s tag and type along with `id`, `data-action`, `name`, `href`, `formaction`, and `value`. A checkbox cannot pass focus to a submit button. Use a unique, stable `data-action` such as `favorite` when labels change. Give different actions different keys, even if they share a button ID. Without keys, Playroom uses labels to distinguish multiple controls. A lone control can keep its text or gain or lose a suffix such as “Add” changing to “Added”. A missing or ambiguous match leaves the replacement unfocused. If an item leaves the list, choose where focus goes next. If a tile opens a dialog, close the dialog before calling `update()`, so the browser can return focus to the tile first.
