# Nightly browser exploration

[GitHub Actions](../../.github/workflows/bombadil.yml) runs nine independent jobs at 07:23 UTC on the default branch and on manual dispatch. Each job builds Playroom, packs it, installs the archive in an empty consumer and serves the test pages on loopback. The package supplies the scripts, CSS, fonts and component catalog. The jobs have read-only repository access and run independently of PR and release checks.

## Run it locally

Use Node 24 and Chrome on a platform supported by the pinned Bombadil CLI. Its dependencies and lockfile live in this directory. The published library has no Bombadil dependency.

```sh
npm ci
npm ci --prefix test/bombadil --ignore-scripts
npm run build
npm run test:bombadil -- --smoke --target chain
npm run test:bombadil -- --suite partners
npm run test:bombadil -- --suite collections
npm run test:bombadil -- --suite interop
npm run test:bombadil -- --suite layout
npm run test:bombadil -- --suite stress
npm run test:bombadil -- --suite treehouse
npm run test:bombadil -- --target garden
npm run test:bombadil -- --faults
```

Use `npm run test:bombadil` for all 39 nightly targets in sequence. Allow about 30 minutes plus browser startup. A normal run gives each target 45 seconds. Add `--smoke` before a target or suite for a four-second wiring check. The Treehouse history check gets 20 seconds to allow for real navigation and animation. Set `PLAYROOM_THEME` to the absolute path of an installed `playroom-theme` directory to exercise that package instead of the local build.

For a repeatable cross-browser check, install Playwright's browsers and run all seventeen layout and interaction fixtures with [fixed journeys](journeys.mjs). The script waits for a new report after every action, checks the same properties as Bombadil and continues through the other fixtures if one fails. This optional local run uses the same `PLAYROOM_THEME` override.

```sh
npx playwright install chromium firefox webkit
node test/bombadil/journeys.mjs
node test/bombadil/journeys.mjs tree-hatches tree-flight tree-layout tree-history tree-file
node test/bombadil/journeys.mjs grid-resize deep-layout rapid-swap interrupt-trip interrupt-motion
```

## What gets exercised

| Suite | Targets | What a passing run means |
| --- | --- | --- |
| selection | `auto`, `explicit` | Picker, tabs, panel, field and mirror follow the requested key through reset, refresh and redraw. Save counts and recent keys match visitor choices. |
| selection | `redraw-auto`, `redraw-explicit` | The visitor chooses B. The save callback redraws the picker and selects C. The display ends on C, with one save for B. A clone or reorder keeps active work alive. |
| partners | `chain`, `chain-manual`, `chain-late` | A wrapped menu, grid picker, tabs, sequence and map use different key orders. Switch by map, directory, tab keys, native menu keys, paging, restore or code. Check key, visible panel, counter, source, previous value and save history across reconnects. The late variant links before custom elements register. |
| partners | `recovery` | Interrupt a reload with mismatched keys, diagnose it, retire the old output and repair it. Check one readiness callback per repair, rejected restores during the mismatch, canceled resets and the disabled-default fallback. |
| ownership | `availability` | Disable, hide, replace or remove seats. Check one available keyboard entry, no visits during recovery and the outer boundary of the board. |
| ownership | `scopes`, `inner-first`, `outer-first` | Two groups named channel nest inside one another. Move a catalog between containers, redraw its parent and remount the owner. Check each selection and exactly one callback and public event per visitor change. |
| ownership | `helpers` | A picker contains a favorite, toggle, dialog, command palette and undo toast. Check focus containment and return, toast reachability, independent actions and silent programmatic choices. |
| ownership | `lifecycle` | Mount every interactive tag in the installed catalog. Move, reorder, disconnect, remount and change palettes. Verify controller identity on moves, disposal after removal and listener counts on a refreshed favorite. This covers lifecycle across all bindings. Only selected components get detailed behavior models. |
| collections | `shelf` | Star and unstar guides with the pointer and keyboard. Filter, reorder, redraw and reopen the saved collection. Check row order, edit counts and the exact focus destination after removal. |
| collections | `writers` | Two independent readers edit one browser save. Check stale additions and removals, simultaneous edits from a common baseline, totals, shared array identity through refresh, and a clear during an edit. This models interleaved operations in one page. Keep real multi-tab tests for browser scheduling. |
| interop | `scene-scope` | Change a section's scope without moving its controls. Check that the scene updates only its own dials and progress outputs, including after replacement and rejoining. |
| interop | `backstage` | Two tab panels reuse the same group name. Change a sequence, resize a map and replace a grid picker while hidden. Check the actual targets on reveal and one event and save per visitor change. |
| interop | `commands` | Open a dialog from the drawing and its command list. Disable individual buttons and whole fieldsets, replace the list, switch to fallback and close via Escape. Check first-legend behavior, activation counts, accessibility attributes and focus return. |
| layout | `responsive-board` | Compare the scene, hints, selected pin, directory and picker through frame changes, an obstruction and the 44px boundary. Test focus transfer and hit the rendered buttons. |
| layout | `fluid-fit` | Predict positions between authored breakpoints and check physical touch sizes, the footer and link state through collision fallback, reorder, redraw and fitter changes. |
| layout | `kinetic` | Independently rotate, mirror, translate and scale nested control coordinates. Compare each rendered hit area and the two SVG path endpoints with the expected screen positions across four connector shapes. |
| layout | `fit-refresh` | Change target sizes inside a fixed canvas, sometimes twice in one turn. Compare the fitted and flow reports with physical button heights and hit positions. The target changes inside the same canvas without an explicit refresh. |
| stress | `grid-resize` | Rebind a linked picker grid at two, three or four columns. Arrow movement uses the current row boundary and preserves a single Tab stop. Only Enter, Space and clicks may change the selection. The fixed journey also resizes the actual viewport and tabs out and back. |
| stress | `deep-layout` | Nest three directed pickers with identical group names. Measure each frame against the outer stage and hit-test every button. Reverse mount order, resize, mirror, scale and rebind the middle board while focus stays on a leaf. |
| stress | `rapid-swap` | Replace controls during a save, across a microtask and across an animation frame. Fire delayed events on retired fields. Check one owner, synchronized tabs, panels and selection, and exactly one public event and save per change. |
| stress | `interrupt-motion` | Seek real CSS transitions, reverse them once or twice, abort and remount, resume or finish instantly. Check continuity, destination, promise results and per-panel stops. |
| stress | `interrupt-trip` | Stall departure, host navigation or arrival. Cancel, veto, reject, retry or destroy while work is pending. Check the modal, focus return, signal cleanup and late promises. Retry synchronously from reset and require the new trip to own the modal. |
| treehouse | `tree-map` | Hit every room on the drawing and in the directory. Predict the view, open hatches, selection and entry links after pointer, Enter, Escape and motion changes. |
| treehouse | `tree-hatches` | Reverse all eight moving panels early, midway and at the last latch. Reverse twice and compare the rendered positions before and after each interruption. |
| treehouse | `tree-flight` | Interrupt the actual camera zoom, blackout and door lighting. Verify cover, closed seams, focus and cleanup before the next attempt. |
| treehouse | `tree-layout` | Resize and rotate the site while moving between rooms. Hit-test both entry links, the selected pin and neighboring rooms. |
| treehouse | `tree-history` | Enter a real room, check the reveal, go Back and try another entry. Verify the room, address, focus and motion preference after cancellations and return trips. |
| treehouse | `tree-file` | Choose, save, reload, visit the Field file and edit again. An unsaved preview must never replace the saved mission. |
| examples | `radio` | Two Treehouse Radio receivers keep their station, picker, panel and scoped episode outputs in sync across keyboard use, previews and reconnection. |
| examples | `library` | Search inside stories, clear the search, open a result, turn pages, finish and escape. Check the filtered shelf, reader focus, illustration, caption and counter. |
| examples | `postcard` | Edit the three fields and choose pictures with the picker and sequence. Check the preview, alt text, page counter and picture-only URL. |
| examples | `weather` | Edit temperatures, save, clear samples and remove readings. Check selected day, chart labels, bars, count and extrema. |
| examples | `garden` | In Little Plot, predict each click, arrow, Space or Enter from the previous board. Check all twelve square labels, the focused square, the selected tool, one tab stop, progress and counts. |

The examples run unmodified. Generators target visible controls and avoid links, print and external actions. The dedicated fixtures also maintain a small model of user intent. Agreement between partners alone would miss the case where all of them switch to the same wrong key. [The shared probe](probe.js) waits for the browser to process a turn before checking the model. A bounded liveness property catches a page that never settles.

### Treehouse

[`tree-map`](treehouse.ts) drives the public page directly. The other five targets use a [test parent](treehouse-journeys.js) around the same site so they can change viewport size, seek real animation frames and follow links without unloading Bombadil. Run `npm run test:transitions` for the complementary pixel checks across three browser engines. The [Back test](../travel27.mjs) deliberately suppresses `pagehide` to cover a missed return focus found by `tree-history`.

## Trusting a run

A timed target must finish, click at least ten times and exercise at least two distinct controls. Full runs must also hit the required interactions for that target in [run.mjs](run.mjs). If a changed layout hides the map or stops the keyboard generator reaching a menu, the run fails even when no assertion fired. The smoke run skips this longer checklist.

`--faults` deliberately miswires 25 test pages. Each gets up to 45 seconds including browser startup and exits on the first violation. Only the expected property and Bombadil violation exit code pass. A timeout, crash or unrelated exception fails this check. The nightly partners, ownership, collections, interop, layout, stress and treehouse jobs run these checks before exploring the healthy pages.

| Target | Injected fault | Expected property |
| --- | --- | --- |
| chain | Leave the output stale | `selectionMatches` |
| recovery | Destroy the owner | `ownershipMatches` |
| availability | Remove the remaining keyboard entry | `focusMatches` |
| scopes | Save a choice twice | `reportsMatch` |
| helpers | Close the modal immediately | `focusMatches` |
| lifecycle | Remove a live component | `bindingsMatch` |
| shelf | Send focus to the filter even when a neighboring row remains | `focusMatches` |
| writers | Omit the set declaration when merging two collections | `persistenceMatches` |
| scene-scope | Overwrite the progress text | `progressMatches` |
| backstage | Save each visitor change twice | `reportsMatch` |
| commands | Drop the mapped dialog reference | `targetsMatch` |
| responsive-board | Offset the selected pin | `geometryMatches` |
| fluid-fit | Translate the canvas out of its host | `fitMatches` |
| kinetic | Shift the rendered wire away from its endpoints | `geometryMatches` |
| fit-refresh | Supply a minimum of 55px when the model requires 44px | `fitMatches` |
| grid-resize | Remove the only keyboard entry point | `focusMatches` |
| deep-layout | Move the innermost board with its buttons still aligned | `geometryMatches` |
| rapid-swap | Record a stale field as a visitor change | `reportsMatch` |
| interrupt-motion | Signal a stop from a canceled panel | `motionMatches` |
| interrupt-trip | Announce an obsolete arrival | `travelMatches` |
| tree-hatches | Move a hatch during reversal | `motionMatches` |
| tree-flight | Make the passage transparent | `motionMatches` |
| tree-layout | Move the entry flag beyond the viewport | `geometryMatches` |
| tree-history | Link the selected entry to the wrong room | `travelMatches` |
| tree-file | Replace the saved operation label | `persistenceMatches` |

## Replay earlier diagnostics

The nightly fixtures now include the conditions that exposed [#67](https://github.com/dills122/playroom/issues/67), [#70](https://github.com/dills122/playroom/issues/70) and [#71](https://github.com/dills122/playroom/issues/71). Run `fit-refresh`, `interrupt-trip` and `deep-layout` to exercise them. The older names `auto-refit`, `sync-retry` and `nested-mount` are still available for saved traces. No extra refresh or deferred retry is needed.

Use `npm run test:reliability` to confirm the underlying cases in all three engines. Run `node test/links27.mjs --burst` to exercise real address throttling in addition to controlled refusals.

## Investigate a failure

On GitHub, the job summary lists the action counts, failed properties and missed interactions. Start with `summary.json` and the target log under `test-results/bombadil/run-*/`. Each run retains its own original traces. GitHub retains artifacts per suite for 14 days. Replay with the same code and package.

```sh
npm run test:bombadil -- --replay recovery /absolute/path/to/recovery.trace
```

The runner supplies the URL, viewport and spec. Exploration omits screenshots to limit trace size. Replay captures them. A reproduced violation exits nonzero. Keep the full trace even if reduction finds a shorter example. [Replay is best effort](https://antithesishq.github.io/bombadil/browser/4.1-reproducing-violations.html). A timing change can cause the replay to diverge.

Confirm a failure with a short, repeatable browser test. The disabled-default reset and reorder lives in [redraw26.mjs](../redraw26.mjs). The pager focus regression lives in [composition26.mjs](../composition26.mjs) and the [storybook qualification](../qualification/behavior.mjs). Playwright runs these checks in Chromium, Firefox and WebKit. Randomized Chrome runs complement that cross-browser coverage.
