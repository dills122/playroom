# After School! · Six sites on Playroom 0.17.0

**Playroom can carry the layout of a complete illustrated site. The part I would tackle next is keeping several controls in agreement when a visitor changes views, resizes the window or goes Back.** Two smaller failures are ready for a patch first.

[Start at the six entrances](../../../after-school/index.html) · [Run against npm](../../../test/after-school-consumer/README.md) · [Inspect the package lock](../../../test/after-school-consumer/package-lock.json)

## What moved into the package

The five original designers revisited their sites after the treehouse rebuild. Each kept the same artwork, activities and ordinary page links. All six used the public files from a clean install of `playroom-theme@0.17.0`. No library changes were needed to run these versions.

| Site | Try this | What Playroom took over | Where we still wrote our own code |
| --- | --- | --- | --- |
| [Sector V](sector-v.md) | [Choose a room](../../../after-school/sector-v/index.html) on the map, then in the list | World and stage layouts, controls, two pickers, geometry for Enter | Key and index synchronization, shutter state, the trip between documents |
| [Barbie](barbie.md) | [Open the diary](../../../after-school/barbie/calendar.html), change an outfit and print the pocket | Overlaid world, wrapping spreads, palette sequences, picker and saved record | Real link versus dialog behavior, framed image offsets, focus on resize |
| [Kids’ WB!](kids-wb.md) | [Tune through the channels](../../../after-school/kids-wb/index.html), find a comic and go Back | Measured portrait trail, channel and panel sequences, program and mode pickers | Moving focus by input method, restoring several controls, TV cabinet geometry |
| [Nick](nick.md) | [Filter Games](../../../after-school/nick/games.html), visit a show and go Back | Sidebar, catalog, portrait strip, list rows and favorite controls | Choosing searchable fields, matching restored inputs to results, compact skins |
| [Playhouse Disney](playhouse.md) | [Change the time of day](../../../after-school/playhouse/index.html), follow a story and print a craft | Measured map, attached guide, postcard picker and sidebar layouts | Drawing the scene, restoring the design and greeting, isolating a nested print view |
| [FFFBI](fffbi.md) | [Compare evidence](../../../after-school/fffbi/index.html) with arrow keys and follow the witnesses | Five measured portrait links, evidence tabs, report sequence, file rail | Folder artwork, moving focus within an open dialog and deciding the next clue |

## What we could prove

We ran the original tag and the rebuild against the same npm assets. On a desktop viewport we disabled package styles after load, inspected the change in computed display and restored the styles. The [probe](../../../test/after-school-consumer/layout.mjs) looks for a visible world, sidebar or workspace with at least two rendered children outside a footer or navigation bar.

- **Original — 34 of 196 pages.** All 34 were bureau pages. The earlier sites also used things this test deliberately excludes, including sequences, maps, favorites and simple stacks.
- **Rebuilt — 196 of 196 pages.** The first affected structure was a world grid on 87 and a flex sidebar on 109. A page can use more than one. The measurement establishes a dependency. It cannot say what percentage of a page is Playroom.
- **Behavior was tested separately.** The [shared suite](../../../test/after-school.mjs) checks registration and ordinary link reachability on all 196 documents in Chromium. The main journeys run in Chromium, Firefox and WebKit. The individual reports also describe controlled tests with a single stylesheet or runtime missing. A working fallback is a success.

## What the numbers say

| Field report | Pages | CSS bytes | JavaScript bytes | HTML change | Grid templates |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Sector V](sector-v.md) | 8 | 37,008 → 12,207 | 42,812 → 43,898 | +9,862 | 20 → 0 |
| [Barbie](barbie.md) | 12 | 29,651 → 28,090 | 12,828 → 14,609 | +6,618 | 16 → 1 |
| [Kids’ WB!](kids-wb.md) | 32 | 32,994 → 33,232 | 11,169 → 6,840 | −19 | 22 → 7 |
| [Nick](nick.md) | 52 | 20,247 → 20,652 | 12,686 → 12,413 | +138,467 | 20 → 6 |
| [Playhouse Disney](playhouse.md) | 58 | 22,599 → 22,112 | 30,354 → 30,332 | +13,050 | 18 → 6 |
| [FFFBI](fffbi.md) | 34 | 23,386 → 20,850 | 12,261 → 3,378 | +37,783 | 13 → 0 |
| **Together** | 196 | 165,885 → 137,143 | 122,110 → 111,470 | +205,761 | 109 → 20 |

The six sites shed **28,742 bytes of CSS (17.3%)** and **10,640 bytes of JavaScript (8.7%)**. HTML grew by **205,761 bytes (7.6%)**. Counting the three file types together, the source grew by 166,379 bytes.

The treehouse accounts for 86.3% of the CSS reduction. Looking at the other five alone, CSS fell 3.1% and JS fell 14.8%. FFFBI moved report text into HTML. Saturday TV reused drawing files. Nick repeats a strip of working native links over 52 pages. These changes affect source size independently of the component API.

The [measurement script](../../../test/after-school-consumer/measure.mjs) compares each site folder with [the tagged example source](https://github.com/dills122/playroom/tree/31f477305094f670b77d7144ca04b77e16e16391/after-school). It counts raw UTF-8 bytes in local stylesheets, scripts and HTML, including markup repeated across pages. The last column counts explicit CSS grid-template declarations, including rows, areas and columns. Package files, fonts and separate images are excluded. With esbuild applied identically to each side, CSS went from 155,728 to 126,666 bytes and JS from 97,934 to 87,482. These numbers describe authoring cost. Load time and transfer size require separate measurements.

## Patch candidate · 0.17.1

1. **Restore the original next-button label.** FFFBI found this on refresh. Saturday TV found it on reconnect. The [isolated case](../../../test/after-school-consumer/sequence-refresh.mjs) reproduced the stale final caption in 12 combinations of engine, rebind operation and button type. Clicking advanced exactly once and icons survived. [Sequence](../../../src/showtime/sequence.mjs#L15) reads the existing caption at mount. Its teardown leaves the final caption behind. Restore owned label text on teardown while preserving author edits. Test plain text, a nested label beside an icon and a deliberate author change. Both sites avoid the defect by keeping the sequence mounted.
2. **Measure a composition without the old directory styling.** On the Valley’s [two-link example](../../../test/after-school-consumer/composition-recovery.mjs), 600 → 300 → 600px left the map in fallback with reason `edge` in all three engines. A full-width fallback rule still matched while the arrangement was being tested. The [guarded selector](../../../after-school/playhouse/valley.css#L83) recovered each time. Re-check real overlap as well as recovery, node identity and focus. Clarify that [the current image check](../../../src/showtime/composition.mjs#L45) covers a center image, not every portrait.
3. **Document what initializes and what fires.** Show how to configure a manual host before registration, filter bubbling readiness events, restore a programmatic selection without writing over a draft and handle a missing site script. Include a table for Picker and Sequence covering initialization, repeated presses, reset and Back. This can ship independently of new API design.

These are proposed fixes. The two opt-in diagnostics intentionally report failures on the published version. The ordinary site journeys exercise the working paths.

## What I would build for 0.18

### First, make a picture and a list share one destination

Start with the [two picker calls in the treehouse](../../../after-school/sector-v/plans.js#L74) and the [eight bedroom controls](../../../after-school/barbie/room.js#L78). One stable key should identify a selection, a genuine link or a dialog opener. Let the author supply a persistent directory. Keep a normal link’s copy, modified click and new-tab behavior. Distinguish focus, selection and activation. Include the original event on user activation and make silent programmatic restoration explicit.

**Exit test** — reorder the text list without changing the drawing. Move keyboard focus to Diary, resize from 314 to 313px, open and dismiss a dialog, then go Back. Restore the same destination with one activation and no duplicate history entry. Confirm the treehouse can still have six open shutters and one selected room.

### Next, fit to the artwork and make failures explainable

The bedroom positions yellow hints and the treehouse positions Enter from resolved geometry. Both calculate offsets manually. Give attachments a named reference point within the image content box, an authored offset and a safe fallback. Show the border inset, active rectangle, actual hit boxes, limiting target and reason for fallback in Layout Lab. Keep automatic fit conservative on a short screen.

**Exit test** — change the frame border from 5px to 8px, move a target near an edge, enlarge the label and resize down and up. Check alignment and keyboard focus. On Saturday TV, deliberately oversize a portrait and confirm the reported conflicts clear when it shrinks again.

### Then, restore a real page without replaying the interaction

Use the [TV controls](../../../after-school/kids-wb/saturday.js), [Valley postcard](../../../after-school/playhouse/valley.js) and [Nick catalog](../../../after-school/nick/nick.js#L45) as separate examples. Demonstrate waiting for multiple controllers, applying saved values once and reconciling browser-restored form values with visible results. Only then decide whether common code needs a helper. Nick also makes a concrete case for opt-in search fields. All 58 raw records matched `html` through their URLs. The site projected display fields to get zero matches.

**Exit test** — return to panel two of a comic, a chosen postcard and an Action filter. Each control, caption and destination should agree after Back, delayed registration and a blocked save. No writes during a read-only restore. Ordinary links must keep working without the runtime.

### Keep separate

A cancellable page transition remains worth prototyping with the treehouse and a second site. Only the treehouse exercised that exact effect. Its camera, sounds and door animation belong in the example. The same goes for the bureau’s paper props, the TV cabinet and each site’s story rules. Use a build-time template for repeated static markup before considering another runtime component. A nested print recipe and a favorite button with a visible label are smaller follow-ups.

## Verification

The package checker and all 95 repository tests passed. The integrated run mounted 570 elements and found 221 active controllers across the 196 documents in Chromium. We also loaded every rebuilt page at 320 × 568 and 390 × 844 in Chromium, Firefox and WebKit. None had horizontal document overflow or a recorded component startup error. Chromium additionally ran at 1280 × 800 and at 320 × 568 with scripts disabled. The [two isolated regression cases](../../../test/after-school-consumer/README.md#run-the-two-open-regression-cases) exit with a failure when the installed package exhibits the reported behavior.

## Limits

These were six related rebuilds by experienced agents working with existing assets. They give us regression cases and specific authoring costs. They do not answer how easily a newcomer can build a first site. The mobile checks used browser viewports. Physical phones, human screen-reader use and physical printing remain unverified. No package, public site or release was published as part of this work.
