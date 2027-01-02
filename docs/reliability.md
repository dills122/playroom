# Keep your place when a page changes

[See the six trials and test results](research/examples-027/README.md) or start with [the saved gallery](../COMPOSING.md#build-a-saved-gallery). It connects a filter, a grid, saved items and an empty state in plain HTML, Astro and React. Use the examples below when a page changes under a visitor.

| Try this | What Playroom does | What the page decides |
| --- | --- | --- |
| [Cinema](../examples/cinema/index.html) · change showtimes | Keeps one keyboard entry while seats are available. | Which seats are taken and which picks belong to each show. |
| [Little Plot](../examples/garden/index.html) · use arrows and Space | Moves around a grid without planting until activation. | Which tool is selected and how a plot changes. |
| [Postcard](../examples/post/index.html) · change pictures rapidly | Retries the newest refused address update. Back and Forward cancel obsolete work. | What to tell someone waiting to copy the link. |
| [Bubble Bay](../starters/bubble-bay/index.html) · rotate a narrow screen | Refits changed targets and measures nested boards from the outside in. | Which illustration fits each shape and what the signs do. |
| [Treehouse](../after-school/sector-v/index.html) · cancel entry and immediately retry | Finishes cleanup before the next trip takes control of the dialog. | The artwork, timing and destination. |
| [FizzFrenzy](../web/fizz/index.html) · redeem a cap with an old album | Validates a converted save, tracks conflicts and merges sets. | What an old ID means and when to discard it. |

## Keep a keyboard entry

Use native buttons and disable unavailable choices. A grid with at least one available cell keeps one Tab entry. When all cells are unavailable the grid has no Tab entry. Reopening the grid restores the previous cell if it is available, otherwise the first available cell. Arrow keys normally stop at a gap. To skip unavailable cells along the same row or column, use one of these two forms.

```html
<pr-grid columns="3" skip-unavailable>
  <button>A1</button><button disabled>A2</button><button>A3</button>
</pr-grid>
<script type="module">
  import { defineGrid } from 'playroom-theme/elements'
  defineGrid()
</script>
```

```js
import { grid } from 'playroom-theme/playroom'
const seats = grid(document.querySelector('#seats'), 3, { skipUnavailable: true })
// Call seats.destroy() when the component unmounts.
```

The grid manages keyboard entry. Keep a focused node mounted if you can. Deleting or disabling that node may leave focus on the document. If an action removes the whole view, move focus to the next meaningful control. If the selected choice becomes unavailable, decide which remaining choice to restore. Playroom cannot infer a replacement seat or rewrite a visitor's selection just from availability.

## Keep one owner for each change

Use one group callback to save. Reordering a picker keeps a pending save valid. With automatic links you can replace the picker if at least one original partner remains in the same scope and the group and value still match. Replacing every partner at once starts a new ownership lifetime. A different choice, a new owner or teardown can invalidate it. Honor the supplied abort signal. Use [readiness and restore](auto-links.md) to bring back a saved choice without creating a visitor event. A save attempt can skip a storage write when the same value is already stored.

If you own the address bar, [linkControls with a hash](link-controls.md#share-a-picture) can report `pending`, `ready` or `failed` through `onAddress`. Ordinary successful writes are quiet. Only share the part of the page you serialize. Postcard keeps the note private to the current page. If a router owns the URL, leave `hash` unset.

## Upgrade a saved collection

For a distinct edition, prefer a **new key**. Leave the original in place. Offer import when the new slot is empty, require a known old shape and check the result of the save. This example only retires cap 11 because the old album actually issued that cap. Unknown editions need their own conversion.

```js
import { saveSlot } from 'playroom-theme/progress'

function readAlbum(record) {
  const ids = record?.unlocked
  if (!Array.isArray(ids) || Object.keys(record).length !== 1 ||
      ids.some(id => ![0, 1, 2, 11].includes(id))) throw Error('Unknown album')
  return { unlocked: [...new Set(ids.filter(id => id !== 11))] }
}

const album = saveSlot('caps.v2', { unlocked: [] }, { sets: ['unlocked'] })
async function importOnce() {
  if (album.status !== 'empty') return false
  try {
    const old = readAlbum(JSON.parse(localStorage.getItem('caps.v1')))
    album.data.unlocked.push(...old.unlocked)
    return await album.saveAsync()
  } catch {
    return false
  }
}
```

Call `importOnce()` from the import button. Confirm success before showing an imported state. A failed write can leave the converted data available for this visit. Keep the original key for recovery. Give the new key a distinct name if a previous edition still runs in another tab.

To **keep the existing key**, use the same synchronous converter on every stored read. It must accept a valid current record as well as known old shapes.

```js
const caps = saveSlot('caps', { unlocked: [] }, {
  sets: ['unlocked'],
  migrate: readAlbum,
  validate: data => data.unlocked.every(id => [0, 1, 2].includes(id))
})
```

Opening a record or calling `refresh()` leaves the stored bytes alone. A later save also converts a changed record from another tab before merging. Edits from the current page go straight through validation. Conversion has no network or asynchronous step. Throw on unrecognized input. A failed read with `migrate` reports `invalid` and blocks writes until a successful refresh or deliberate reset. Ask before resetting a visitor's data.

[Recess Rush](../web/rush/index.html) shows the same pattern for duplicate favorites while preserving scores.

## Check a drawing in Layout Lab 6.7

1. Open [Cloud Nine](research/layout-lab/connected.html#cloud-nine) and choose **Check interaction**.
2. Compare the measured minimum with the drawing estimate. The figures use the visitor's CSS pixels, even when the preview is scaled to fit. The first Tab stop refers to signs on the drawing. A list fallback measures the list separately.
3. Open **Fan Mail**, dismiss it, then switch to **Phone**. Use **Inspect a step** to revisit an earlier result. **Replay to step** stops there without truncating the recorded visit. Use **Show sign** or **Edit sign** to locate it.
4. Alignment error compares an early animation frame with the settled drawing. A large first number and a small second number can reveal a one-frame jump. Inspect a warning before changing your artwork. If the drawing is covered by a dialog, close it to measure again.
5. **Keep rehearsal** stores actions with the draft. Measurements are taken again on replay. The inspector and its overlays stay out of the exported page.

The 44 px target floor is a design check. Test the exported page with a keyboard, touch and assistive technology too.
