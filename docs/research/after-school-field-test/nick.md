# Nick · The arcade and the TV guide

[Open All Nick](../../../after-school/nick/index.html) · [Visitor notes](../../../after-school/nick/NOTES.md) · [Shared journey](../../../test/after-school.mjs#L136)

**I would use Playroom again for this kind of portal.** The best part was giving one set of real links to both the web browser and the components. I could follow Fin to his episode guide with scripts disabled, then enable scripts and get the portrait carousel, games and saved shows in the same frame. I would put searchable fields first on the release list. A child searching for a word should find what they can read on a page. The raw catalog also found words in URLs and answers.

I started from the version in the shared implementation worktree. It already had five catalogs, a wrapping sequence, a native dialog, pressed-state favorites and a keyed collection. The rebuild changed all 52 pages. I used the installed `playroom-theme@0.17.0` at the public `../../dist/` paths with sibling fonts. The local server supplied the same npm files to the original and rebuilt pages. I compared the linked Playroom implementation files with the installed sources before using them as evidence.

## What moved

| Area | Starting point | Rebuild |
| --- | --- | --- |
| [Frame and columns](../../../after-school/nick/index.html#L127) | Fixed-width shell, explicit grid coordinates, separate home and department rules, mobile reordering | `pr-container`, studio `pr-stage` and a leading `pr-sidebar`. Feature and directory share one stack in source order. The rail uses `pr-collection`. It wraps below the main story on narrow screens. |
| [Show profile](../../../after-school/nick/show-fin.html#L141) and [episode](../../../after-school/nick/episode-fin-2.html#L141) | Local flexbars, hand-inserted breadcrumb triangles, a two-column biography and hand-painted rows | `pr-crumbs`, `pr-pager`, `pr-prose`, `pr-list-item`, `pr-notice` and a nested sidebar with a fact card. The article can grow without stretching each entry in the rail. |
| [Portal and strip](../../../after-school/nick/index.html#L148) | Script created every portrait and the first four air times. Local CSS overrode the catalog’s column template. | Native portrait, schedule and show links ship in HTML. `pr-sequence` rotates the same links and announces the new first title. The strip owns the columns. `pr-catalog` replaces six cards with play buttons. [Nick sets the item minimum](../../../after-school/nick/nick.css#L99) to 50% or 100%. |
| [Games](../../../after-school/nick/games.html#L150), [saved shows](../../../after-school/nick/mynick.html) and [search](../../../after-school/nick/departments.js#L48) | Ad hoc card rows, reset and empty states, hand-written count | Listing collectibles, horizontal tiles, title bars, clusters, styled native select and buttons. Catalog `empty` and `reset()` and collection `total` take over those specific jobs. Result wording and hash navigation stay local. |
| [TV Times](../../../after-school/nick/tv.html#L152), [poll and dialog](../../../after-school/nick/index.html#L198) | Custom tab strip, radios, modal frame and lane buttons | `pr-nav` and ordinary day URLs, clusters and stacks within schedule rows, `pr-choice` around real radios, native `dialog.pr-dialog` and `pr-controls` with package buttons. |

The most useful change was replacing three manually positioned siblings with two children in reading order. This is the [home layout](../../../after-school/nick/index.html#L163) in abbreviated form.

```html
<main aria-label="All Nick" class="pr-sidebar" data-side="start">
  <div class="pr-stack">
    <section class="feature">…</section>
    <section id="list"><pr-catalog id="catalog" class="pr-catalog">…</pr-catalog></section>
  </div>
  <aside class="pr-collection">…</aside>
</main>
```

[Playroom’s layout rules](../../../src/layouts.css#L13) do the wrapping. [Nick’s settings](../../../after-school/nick/nick.css#L64) give the rail `max(155px,19.5%)` and the main column a 480px basis. I considered [the world sidebar](../../../src/world.css#L60), whose fixed ratio and 42rem switch would change this compact arcade. A single launch button covers the wave. There are no separate picture targets for a collision solver to position.

The [directory adapter](../../../after-school/nick/departments.js#L7) supplies real nodes, so an episode link, label or game target survives filtering. The essentials are short.

```js
directory.options = {
  items: records,
  saved: shelf,
  only: () => mine,
  empty: mine ? $('#none') : null,
  filters: category ? { type: category } : {},
  render: record => record.el
}
```

## Cost and proof

I counted literal declarations and byte lengths in the two local stylesheets, three site scripts and 52 HTML documents. These are uncompressed file totals. They exclude shared dist files, fonts and the unchanged external SVG. The counts say nothing about network transfer or render time.

| Measure | Before | Rebuilt |
| --- | ---: | ---: |
| Local `grid-template-columns` declarations | 16 | 6 |
| Local `display` declarations selecting flex, inline-flex, grid or inline-grid | 29 | 12 |
| Local CSS bytes | 20,247 | 20,652 |
| Local JS bytes | 12,686 | 12,413 |
| HTML bytes | 639,649 | 778,116 |

I traded layout code for named theme settings, native links and component markup. The CSS grew by 405 bytes. Repeating the portrait markup across the site is the largest maintenance cost I introduced. For a regularly edited portal I would generate the shared shell at build time. The copies here remain usable as independent documents.

At 1024px in Chromium, both versions had an 844px case, a 162px rail, a 670 × 248 wave and a 71px portrait band. At 375px the wave was 369 × 137 in both. I then blocked one installed asset per fresh Chromium context at 1024px.

| Blocked asset | Observation |
| --- | --- |
| `playroom.css` | Main and menu changed from flex to block. The case widened to 1,008px and the rail to 996px. |
| `collection.css` | The home catalog lost its two tracks and the portrait strip lost its nine. Both computed templates became `none`. |
| `stage.css` | The 6px case border disappeared. The wave widened to 679px. |
| `studio.css` | The Games breadcrumb changed from flex to block. |
| `elements.js` | Six play buttons and three links became nine show links. The wave stayed disabled. Dispatching a change to Action on the hidden select left nine entries instead of one. |

## What I would change for the next release

**1. Let the author choose search fields.** This is a confirmed limitation of the default search. In [`catalog.update`](../../../src/collection.js#L261), matching flattens `Object.values(item)`. `rankBy` sorts the matches. A predicate applies to an active facet. Neither limits free-text matching. In the developer console on [Search](../../../after-school/nick/search.html), try the raw records.

```js
const rows = JSON.parse(document.querySelector('#records').textContent)
Playroom.catalog(rows).update({query: 'html'}).length
```

All 58 matched their own URLs. Typing the same word in Nick’s search returned zero. [`searchIndex`](../../../after-school/nick/nick.js#L13) copies only the display fields and maps each copy back to the source for rendering. This also keeps quiz answers out of home search. It costs a second representation and identity bookkeeping. Add an optional `searchFields` array with the current default when omitted. Acceptance test with a title, URL, answer and ID on each row. Only title terms should match when selected. The original object and ID must still reach rendering and saved filtering. Keep apostrophe normalization and title ranking.

**2. Reconcile restored form values on Back.** I reproduced a visible mismatch with the local workaround bypassed in a browser response. [The binding](../../../src/elements/bindings.mjs#L92) draws immediately. [The helper](../../../src/collection.js#L180) then listens for input, change and reset. A browser can restore a value silently after the first draw. No contract I found promises history synchronization, so I would treat this as an integration gap.

At 375px, select Action in [Games](../../../after-school/nick/games.html), follow its show link, then go Back. Repeat from home with Luna and her matching link. I compared the same pages with [`restoreCatalog`](../../../after-school/nick/nick.js#L45) enabled and with just its body replaced by a no-op in Playwright. No files changed for that experiment.

| Engine | Bypassed | With Nick’s handler |
| --- | --- | --- |
| Chromium | Action and Luna each showed nine entries | Each showed one |
| WebKit | Each showed one | Each showed one |
| Firefox | Controls cleared and both lists showed nine | Same consistent state |

Nick records the rendered value on `pr-change` and checks it one task after `pageshow`. Document this sequence now. A later component option could reconcile attached fields only when they differ, detach on destroy and preserve explicit queries. Test both cleared and restored values, asserting that visible controls and results agree. Count redraws to catch redundant updates or lost focus.

**3. Support a text label on favorites.** The [favorite binding](../../../src/elements/bindings.mjs#L147) correctly toggles a button. The [default skin](../../../src/collection.css#L225) assumes a circular icon. In the Nick theme at desktop width, I put “☆ Save to myNick” on a plain `button.pr-favorite` outside Nick’s override. It had 40px of client width and 68px of scroll width. The rendered button measured 44 × 87. A visitor needs the action text next to the show. [The local adjustment](../../../after-school/nick/nick.css#L173) frees the width and aspect ratio and supplies a compact font. Offer a labeled variant that uses the existing control tokens. Test a star, a long translation and the pressed state at 320px with no horizontal overflow and a stable accessible name.

**4. Show a compact linked strip in the guide.** [The recipe](../../design-recipes.md#L121) correctly describes column settings. The [media row](../../../src/collection.css#L132) applies only to direct buttons and is fixed at 6.75rem or 5.5rem. A button probe measured an 87.75px first track at this site’s 13px root. That would push the hero down. The same probe on a link had no inner grid. [Nick uses the strip grid with real anchors](../../../after-school/nick/nick.css#L57), removes vertical padding, crops the art to 49px and shows nine, seven or five links. This works today. Document the link case before adding an optional media-height token. Verify a 49px strip, arrow wrap, Enter to a profile and a usable no-script route to every show.

## Developer experience and ownership

- **First draw was easy once I used the right entry point.** [The Web Component guide](../../web-components.md#L145) explains this accurately. A fresh two-row helper had zero visible items until `update()`, then two. The mounted Games component already had nine. Setting `.options` before deferred registration avoided a second initial render. The base and optional stylesheets still need explicit links. The installed checker passed even though the starting home heading’s `sr-only` class had no matching utility in the distributed sheet. I had assumed that utility was present. [A small local rule](../../../after-school/nick/nick.css#L33) keeps the heading accessible without a stray line above the case. Show the standalone utility boundary next to the HTML quick start.
- **The storage helper earned its place.** [Collection](../../../src/collection.js#L7) validates IDs, retries pending edits, renders the total and marks native buttons. [Nick](../../../after-school/nick/nick.js#L133) applies the requested boolean with add or remove, listens for storage and page events, and refreshes the other tab. The dialog moves the warning inside the modal so it stays readable. [The documented focus policy](../../data-helpers.md#L189) covers a surviving tile. [myNick](../../../after-school/nick/departments.js#L36) chooses a neighbor when a card disappears and the directory link when none remain. Add a two-tab example joining these existing APIs. Verify a stale Save, a failed write, a successful retry and removal of the last focused card. The desired destination belongs to the app.
- **Keep the editorial decisions here.** The masthead shares a logo across two rows. The [TV grid](../../../after-school/nick/departments.css#L68) turns a time, a show and an episode into a time beside two stacked links. Nick owns the [illustrated banner](../../../after-school/nick/departments.css#L8), hero lettering, hexagonal masks, starbursts, story callouts and wave recoloring. [Activity rules](../../../after-school/nick/nick.js#L97), literal search copy and [revealing a filtered fragment](../../../after-school/nick/departments.js#L19) are also local. I would keep all of these outside Playroom.

## Verification and limits

- Ran the installed `playroom check after-school/nick`, syntax checks on both changed scripts and `git diff --check`. Compared original and rebuilt screenshots in Chromium and inspected the home, show, game, episode, schedule and small-screen dialog layouts.
- Chromium loaded all 52 documents at 320 and 1024px with scripts on and off. I followed visible link destinations from the homepage at 1024px and reached all 52 in either mode. All 154 connected component hosts on the initial scripted pages had controllers. The nine unsaved myNick cards are detached from the empty collection.
- Checked ten representative pages in Chromium, Firefox and WebKit at 320, 375, 640, 641, 781 and 1024px in both modes. No document overflow, missed upgrade or page error appeared. The rotated decorative prop intentionally extends 4–8px into the clipped banner edge. The Firefox no-script check used synchronous DOM measurements after load because the asynchronous evaluation stalled.
- In all three engines at 320 and 1024px I ran Action filtering, fragment recovery, Back, portrait wrap, keyboard navigation to an episode, its TV slot and interview, two-tab saves, deletion focus, a simulated storage write failure and retry, all eight puzzle answers and a five-wave run including a wipeout and retry. I checked all four poll choices and return focus, search, empty results and reset.
- These were headless desktop engines on local HTTP with reduced motion. I did not test physical touch devices, assistive technology, private browsing policies, simultaneous racing writes, every possible missing asset or the parent’s entire cross-site suite.
