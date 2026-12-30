# A trip between illustrated pages

Choose the smallest enhancement that fits the drawing.

| Visitor experience | Start here |
| --- | --- |
| A normal trip, with an optional shared fade | Use an anchor and the browser’s [cross-document view transition](https://developer.chrome.com/docs/web-platform/view-transitions/cross-document). |
| A preview that leads to a second page | Use a [dialog and native link](web-components.md#preview-a-door-and-come-back). |
| A door that must close before the next page loads | Use `travel` on both pages. |
| A framework that already routes links | Keep one navigation owner. Use the framework’s transitions, or opt an individual link into `travel` and pass the host’s `navigate` function. |

For the first case put this CSS on both same-origin pages. Browsers without support still follow the link.

```css
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}
```

## Close a cover, then reveal the destination

Try the [treehouse](../after-school/sector-v/index.html) or [simulate a slow trip in Layout Lab](research/layout-lab/interactions.html). Stick with ordinary links so the page works while JavaScript loads and when it never arrives.

For built-in split doors, curtains, a wipe or a fade, start with [coverEffect](effects.md). To animate a custom cover on a static site, put the following in the head of each participating page. Both paths assume a copy of the package’s `dist` folder beside your page. The shared script below runs early so a returning cover can appear before the first paint.

```html
<link rel="stylesheet" href="dist/playroom.css">
<script src="dist/travel.js"></script>
<script src="room-travel.js"></script>
```

In the body, each link opts in individually.

```html
<a class="pr-button" href="lookout.html" data-trip>Open Lookout</a>
```

Save this as `room-travel.js`. The dialog adds a status message and a real Cancel button. Supply a detached decorative element when you want your own artwork. This example draws a strip inside the dialog.

```js
const paper = document.createElement('div')
paper.className = 'pr-section-title'
paper.setAttribute('aria-hidden', 'true')
paper.textContent = 'Lookout Express'

function slide({ signal }, direction) {
  const effect = paper.animate(
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
    { duration: 300, direction, fill: 'both' }
  )
  signal.addEventListener('abort', () => effect.cancel(), { once: true })
  return effect.finished
}

const trip = Playroom.travel(document, {
  key: 'lookout.trip',
  cover: paper,
  label: 'Opening Lookout…',
  leave: context => slide(context, 'normal'),
  arrive: context => slide(context, 'reverse'),
})
```

With a bundler, import `'playroom-theme/native.css'` and `{ travel }` from `'playroom-theme/travel'`. Call `travel(document, options)` in place of `Playroom.travel`. A late script can miss the first paint. Keep the normal page usable on its own. For a full-screen effect, see [Sector V’s camera and sound hooks](../after-school/sector-v/transit.js) and [panel styles](../after-school/sector-v/transit.css).

## One trip at a time

`travel(root, options)` accepts a document or a container element. Its return value exposes `state`, `cancel()` and `destroy()`. Call `destroy()` when removing the container or pass a lifetime `signal`. Disconnecting a component should also stop its work.

| Option | Purpose |
| --- | --- |
| `selector` | Matches the anchor itself. Defaults to `a[data-trip]`. |
| `key` | The destination reads this dedicated session storage key once. Both pages use the same key. The default is `playroom.travel`. |
| `cover` | A detached element displayed before the controls. Use `aria-hidden="true"` for decorative art. |
| `label`, `cancelLabel` | Localize the default “Opening page…” and “Cancel trip” text. |
| `leave`, `arrive` | Return a promise for just the visual work. Stop your own effects on abort. |
| `save` | Optional required save. Return false or reject to stay on the page. |
| `navigate` | Optional host operation. Resolving starts arrival in this document. Rejection recovers and reports the error. |
| `enabled` | A function that allows movement. Defaults to honoring reduced motion. Include the system preference when adding a site switch. |
| `timeout` | Maximum blocking time in milliseconds per document. Defaults to 15,000. |
| `onState` | Receives `leaving`, `waiting`, `arriving` or `idle` as each phase begins. |
| `reset` | Remove your camera transforms or other site-specific effects after a trip or cancellation. |
| `onError` | Report a failed operation or timeout. Without a handler, the root dispatches `pr-error` with `detail.error`. |
| `signal` | Aborting this controller lifetime removes the dialog and listeners. |

`leave`, `arrive`, `save` and `navigate` receive `{ link, url, signal }`. A fresh destination has no source element, so its arrival gets `link: null`. The URL is a `URL` object. Cancellation or completion aborts the signals. Switching to reduced motion during a trip also aborts the visual signal while the pending save or navigation continues. Stop callbacks that outlive their signal. Marking the dialog busy would also silence the status inside it.

With a custom cover, Playroom keeps the closed frame in place through `pagehide` after sending a browser navigation. It aborts the work signals immediately. A return from the back/forward cache clears the cover and runs `reset` before restoring focus. Keep essential save logic in `save`, since a discarded document will never resume.

The native modal makes underlying controls inert. The selectors `dialog[data-pr-travel]` and `[data-pr-travel-controls]` identify its surface and controls. Keep the controls visible above your art. Escape or Cancel returns to the initiating link. Canceling after the browser starts a document request is best effort. Once the destination replaces the old document, dismissing the arrival simply skips the reveal. Use the browser’s Back button to return.

## Saving before a trip

Ordinary links wait up to 1.5 seconds for Playroom progress and collection writes started in the same click, concurrently with departure. A failed or blocked write can still be left behind. For important drafts, make the decision explicit.

```js
const trip = Playroom.travel(document, {
  save: () => slot.saveAsync(),
  onError(error) {
    notice.textContent = error.message + ' Try again.'
  }
})
```

Use the [save slot and its notice](data-helpers.md#save-before-leaving) so the visitor knows why a save returned false. Canceling a trip does not undo a completed write. Keep a deliberate “Save and continue” action on a button when following the link without JavaScript would lose data.

With no custom save or host operation, reduced motion or inaccessible session storage leaves navigation to the browser. Modified clicks, other origins, special link attributes, named targets and same-page fragments also keep their native behavior. The normal document path requires HTTP or HTTPS. For offline previews only, a custom `navigate` can handle a different query on the same local file. A browser without native modal dialog support keeps the link as authored.

## Check the seams

1. Tab to the link and press Enter. Try Tab and Shift+Tab during a slow wait. The covered page must never receive focus. Try Escape and the visible Cancel button separately.
2. Start an edit with another tab holding the save lock. Cancel, then release the lock. The late result must never redirect the current page.
3. Try a fresh arrival, Back, a stale marker, reduced motion, unavailable storage and JavaScript disabled. Controls and links should remain usable.
4. Run `node test/travel19.mjs` for all three Playwright engines. The [treehouse checks](../test/treehouse.mjs) also exercise a delayed document and verify that the two rendered panels still cover the seam.

## Return to a link in a rebuilt drawing

On a cached return the browser can reuse the original opener. When Back reconstructs a page, the anchor may have been replaced. Pair these options on the page with the drawing.

```js
import { travel } from 'playroom-theme/travel'

const trip = travel(document, {
  key: 'museum.trip',
  returnKey: link => link.id || null,
  returnTarget: id => document.getElementById(id),
})
```

Give each opener a stable ID and mount before `pageshow`. Use the same trip key on participating pages. The helper stores a single non-sensitive return key per pathname in tab storage. It consumes the key on the next visit and attempts focus only on history return when no other control has focus. If storage is unavailable, the link still works. A host that supplies `navigate` owns its focus and return behavior. Destroy the controller on teardown.

[Sector V](../after-school/sector-v/transit.js) distinguishes two ways to enter the same room. See [covers and camera moves](effects.md) for adding doors, canceling an effect, or keeping custom CSS and artwork.
