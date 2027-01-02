# What changed in the six Playroom 0.27 trials

[Try the interactions](../../reliability.md) · [Build a saved gallery](../../../COMPOSING.md#build-a-saved-gallery) · [Rehearse Cloud Nine](../layout-lab/connected.html#cloud-nine)

The main test was whether a visitor could continue after an interruption without application code timing an update, measuring buttons or writing the address twice. The six sites exercise different boundaries. A seventh site received a focused data fix.

| Site | What changed | What still belongs to the site |
| --- | --- | --- |
| [Saturday Matinee](../../../examples/cinema/index.html) | The grid skips taken seats and keeps a single available Tab entry when the showtime changes. | Which seats are sold and which selections belong to each show. |
| [Little Plot](../../../examples/garden/index.html) | A picker and a keyboard grid share the planting interaction. Moving around leaves the garden untouched until activation. | Planting, erasing and the plant count. |
| [Postcard Club](../../../examples/post/index.html) | A pending address warning follows the link helper. A 223-selection burst hit a refusal at write 201 in Chromium and WebKit. The final Woods address caught up in 7.75 seconds. Firefox kept up throughout. | Picture names, copy guidance and keeping the note out of the address. |
| [Treehouse](../../../after-school/sector-v/transit.js) | The transition uses the dialog and Playroom travel state. Cleanup can trigger a synchronous retry without losing the next trip. | Door timing, sound and navigation policy. |
| [Bubble Bay](../../../examples/bubble-bay/src/pages/index.astro) | The Astro guide loads styles up front and uses smart fit. A rotation probe exposed oscillation. A second probe replaced every sign at an unchanged aspect ratio and caught stale target measurements. | Art, scene choices and the rules for the tide. |
| [FizzFrenzy](../../../web/fizz/index.html) | The old cap list `[0,2,2,11]` stays untouched until redemption. Adding cap 1 stores `[0,2,1]`. Unknown editions are protected. | The decision to retire cap 11. |
| [Recess Rush](../../../web/rush/index.html) | The same conversion hook removes repeated favorite IDs while preserving high scores. | Game IDs and score validation. |

The stricter tests cover [current and retired save owners](../../../test/links27.mjs), [grid availability](../../../test/grid27.mjs), [nested measurement](../../../test/geometry27.mjs), [synchronous retries](../../../test/travel27.mjs) and [stored data](../../../test/migration27.test.cjs). Nightly fixtures now exercise automatic fitting, child-first mounting and immediate retry directly.

## Two independent builds

Two fresh builders used the supplied guide and the installed candidate. Neither consulted implementation source, invoked a manual refresh, added a keyboard or history listener, or observed a surprise save.

- **Island Skies** used the plain HTML gallery recipe. Removing the active tile moved focus to the next tile and then to the filter. Nine save calls produced eight storage writes. One choice already matched the persisted state.
- **Seed Library** combined a Web Component picker and grid with an explicit link owner. Eight changed choices produced eight storage writes. A separate address retry saved once. The builder had to consult the custom-element manifest for `skip-unavailable`. The guide now covers both spellings.

Both builders saw the browser return focus to the document when the focused button itself was replaced. The grid maintains the next Tab entry. For a major redraw, keep the active node or explicitly choose a meaningful focus destination. When a selected item becomes unavailable, the page still decides which remaining value to restore.

## Local verification

| Check | Result |
| --- | --- |
| Node 22 and 24 | 169 tests passed on each. Public types, export paths, CLI, 133 component guides and fonts checked with the package. |
| Three starter ZIPs | The same package bytes as a fresh local pack. The clean install matched repository source, distribution and fonts. |
| Gallery | All 69 sites. Each of Chromium, Firefox and WebKit opened 318 pages at 1366×768, 375×740, 740×375 and 320×568. Zero failures across 3,816 checks. Chromium also opened 46 fragment routes. |
| Bombadil | The initial 33 targets passed twice. The archive run logged 27,299 clicks and detected all 20 injected faults. The [Treehouse suite](../../../test/bombadil/README.md#treehouse) adds six targets and five automated fault checks. Counts vary by run. |
| Repeatable journeys | The original 12 journeys covered 489 actions across the three engines. The five Treehouse journeys added 40 actions per engine. |
| Layout Lab 6.7 | The inspector caught a missing Tab entry, a transient offset and an undersized sign in all three engines. Downloaded HTML and a fresh rehearsal agreed within 1 CSS pixel at 1080×680 and 390×830. |

This was local headless browser testing. Physical touch, a listening pass with a screen reader and hosted CI are separate checks. The eight public registry controls stay pinned to 0.26.0 until the candidate can be installed from the registry.

### Treehouse follow-up

The entry now moves into shadow before the closed doors appear. Bombadil found that rapid frame navigation could skip `pagehide`, leaving focus on the body after Back. Playroom now also listens for a matching browser navigation, then drops the saved target if navigation is canceled or handled in place. The [regression test](../../../test/travel27.mjs) suppresses `pagehide` on the real page. The standalone travel script uses the same packaging as Showtime to keep the fix within 3 KiB compressed.

## Import cost

Gzip bytes on Node 24, with the same public registrations as the [budget tests](../../../test/registrations.test.cjs). The classic script and explicit links now do more work. Separating grid and hash ownership kept the smaller imports lean.

| Import | 0.26 baseline | Candidate | Change |
| --- | ---: | ---: | ---: |
| Picker + Sequence | 5,989 | 4,763 | −1,226 |
| Automatic links | 8,177 | 7,885 | −292 |
| Explicit links | 4,049 | 4,378 | +329 |
| Classic helper | 1,986 | 2,226 | +240 |
| Progress | 3,548 | 3,643 | +95 |
| Travel | 2,947 | 2,952 | +5 |
| Connected JS + CSS | 14,563 | 14,727 | +164 |
| Direction JS + CSS | 15,780 | 15,867 | +87 |
| Every element | 46,930 | 47,098 | +168 |

The full element bundle has only 6 bytes left under its existing 46 KiB limit on the two tested Node versions. Check the hosted build before releasing. For individual imports the candidate measured 4,051 bytes for Picker, 4,094 for Grid and 14,552 for Connected.

To repeat locally, run `npm run build`, `npm run build:starters`, `npm test`, `npm run test:types`, `npm run test:package`, `npm run test:reliability`, `npm run test:composition` and `npm run test:lab67`. Run `npm run test:gallery -- chromium` and repeat with `firefox` and `webkit`. Follow the [Bombadil instructions](../../../test/bombadil/README.md) for the nightly probes and negative controls.
