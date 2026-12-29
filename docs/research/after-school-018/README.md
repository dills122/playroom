# Playroom 0.18 · What six rebuilds changed

All six sites shed custom code. The biggest improvement was ownership. A single selection now drives the treehouse and its text menu. A bedroom picture behaves like a real link. A restored channel can update a TV without firing the same callback as a new choice.

The combined drop in custom CSS and JavaScript was **7,313 bytes (2.9%)**. Loading every Web Component on a home page still costs more than it did in 0.17.0. The sensible next experiment is smaller imports on real pages.

## Results by site

Each link opens a report with code, a route to try, and the work that stayed local. Changes are uncompressed bytes relative to the [previous rebuild](../after-school-field-test/README.md) at `f83f846`.

| Site | Pages | CSS | JS | Combined | What changed |
| --- | ---: | ---: | ---: | ---: | --- |
| [Sector V](sector-v.md) | 8 | +274 | −1,236 | −1.7% | One Connected directory. Enter moves onto clear ground on small drawings. |
| [Bedroom](barbie.md) | 12 | −383 | −1,136 | −3.6% | Real picture links, paired dialog commands, generated hints and a shared screen inset. |
| [Saturday TV](kids-wb.md) | 32 | −616 | −115 | −1.8% | Silent tuning and actual input events. One handoff for six related controls. |
| [Nick](nick.md) | 52 | −413 | −923 | −4.0% | Search visible fields, restore the list after Back and label favorite buttons. |
| [Playhouse](playhouse.md) | 58 | −1,426 | +6 | −2.7% | Eight printable activities share a rule. Artwork and story playback stay local. |
| [FFFBI](fffbi.md) | 34 | −1,268 | −77 | −5.6% | Existing sidebar and list layouts replace bespoke grids. Each desk starts independently. |
| **Total** | **196** | **−3,832** | **−3,481** | **−2.9%** | **248,613 → 241,300 bytes** |

The [measurement script](../../../test/after-school-consumer/measure.mjs) counts separate source files recursively. CSS went from 137,143 to 133,311 bytes and JS from 111,470 to 107,989. Minifying both versions with the same esbuild settings reduces the combined saving to 5,893 bytes (2.8%). Inline data stays in HTML. These numbers include using existing components better as well as changes to the library.

**Art reuse accounts for most of the disk savings.** HTML fell by 956,366 bytes. External artwork grew by 156,962 bytes as Nick and Playhouse reused SVGs. Counting that artwork, HTML and the site code together gives 3,765,148 → 2,958,431 bytes. This measures the files in the six sites, excluding Playroom, notes and tests. A visitor seldom downloads every page.

## What visitors actually pay

The [home page estimate](../../../test/after-school-consumer/transfer.mjs) adds gzip sizes for each page’s HTML and its linked CSS and JS, including Playroom. Each file is compressed independently. This excludes image and font requests, headers, dynamic downloads and cache reuse. It measures a slice of a first load. It cannot predict elapsed time.

| Home page | 0.17.0 | 0.18.0 | Change in gzip bytes |
| --- | ---: | ---: | ---: |
| Sector V | 85,099 | 86,890 | +1,791 |
| Bedroom | 78,767 | 80,432 | +1,665 |
| Saturday TV | 72,315 | 74,222 | +1,907 |
| Nick | 77,426 | 78,150 | +724 |
| Playhouse | 89,717 | 91,588 | +1,871 |
| FFFBI | 71,510 | 73,414 | +1,904 |

Each site uses the classic all-elements bundle so its examples run as static files. The optional modules below overlap. Adding all rows would double-count code.

| Distribution files, gzip bytes | 0.17.0 | 0.17.1 | 0.18.0 |
| --- | ---: | ---: | ---: |
| Base playroom.css | 12,445 | 12,445 | 12,445 |
| playroom.js | 1,038 | 1,038 | 1,177 |
| elements.js | 41,133 | 41,195 | 42,940 |
| Connected script and sheet | 12,220 | 12,220 | 13,565 |
| Collection script, sheet and materials | 7,073 | 7,073 | 7,342 |
| Showtime, stage, composition and four finishes | 6,030 | 6,079 | 6,299 |

The new size limits allow 42 KiB for all elements, 13.5 KiB for Connected, 7.25 KiB for Collection, 6.25 KiB for the Showtime group and 1,200 bytes for playroom.js. Pairing, cleanup, print handling, field selection and silent restore account for the growth. Keep these ceilings in place and compare selective registration with the classic bundle before extending it again.

## Evidence and limits

- **0.17.1 first.** The [sequence checks](../../../test/after-school-consumer/sequence-refresh.mjs) exercise a final label, icons, refresh and reconnect. The [composition checks](../../../test/after-school-consumer/composition-recovery.mjs) exercise narrow fallback and recovery. Both are independent of site code.
- **0.18.0.** The [installed consumer](../../../test/after-school-consumer/README.md) serves the package files from an isolated installation. [The browser journeys](../../../test/after-school.mjs) exercised all six sites in Chromium, Firefox and WebKit. On a desktop Chromium pass, 557 elements mounted, including 220 active controllers. All 196 pages remained reachable without scripts.
- **Real layout use.** Removing package styles changed at least one visible, multi-child layout on every page. The first affected region was a world on 54 pages and a sidebar on 142. The [probe](../../../test/after-school-consumer/layout.mjs) excludes navigation and footers. It proves a dependency and leaves room for redundant custom rules elsewhere.
- **Findings fixed during the rebuild.** Keyboard focus now scrolls into view at 313 × 320. The treehouse no longer covers room centers at narrow widths. A failed Connected setup releases its menu handlers. Replaced directory items recover their original attributes. A synchronously registered element keeps its restored selection. Printing suppresses a sibling banner with SVG definitions while preserving symbols. See [pairing and print tests](../../../test/partners18.mjs) and [parser tests](../../../test/ready-parser.mjs).
- **Layout Lab.** [Compare targets](../layout-lab/targets.html) now measures paired states of all six sites. Try the treehouse at 1280 and 320px, then the bedroom at 314 and 313px. The [comparison tests](../../../test/targets18.mjs) cover all three browser engines.

This round used headless browsers, scripted interactions, print emulation and simulated viewports. A physical phone, a listening test with a screen reader, a hardware printer and an unaided newcomer remain distinct checks.

## Recommendation

Keep the two releases separate. Take the bug fixes first. For 0.18, the strongest reason to upgrade is replacing fragile coordination between controls. Try the static and module examples in the [Web Component guide](../../web-components.md), [Connected layouts](../../connected.md) and [catalog guide](../../catalog-options.md). For the next pass, benchmark selective imports on the TV and the bureau. Keep illustration-specific camera moves, editing rules and URL policies in the examples.
