# Playroom 0.20 field notes

[Try the treehouse](../../../after-school/sector-v/index.html) · [Build a picture map](../layout-lab/author.html) · [Inspect a radio](../../inspector/index.html)

## What caused the jump when entering a room?

Two independent faults affected the switch between documents. We reproduced each with a separate test. These checks cannot tell which frame a particular viewer saw.

| Symptom | Where it failed | What changed |
| --- | --- | --- |
| The old page could become visible just before the next one appeared. | [Playroom travel](../../../src/showtime/travel.mjs) closed the dialog at `pagehide`. Animation frame callbacks had already stopped, so a frame loop alone missed the error. | Abort pending work immediately. Keep the last covered frame and clean it up on a cached return or explicit teardown. [Minimal two-document test](../../../test/travel-handoff20.mjs) |
| Cancel moved when the destination font was late or missing. | The original [Sector V cover](../../../after-school/sector-v/transit.css) relied on the page font and browser focus styling. The old site still moved with the new package. The new site passed the Chromium control check even with the old package. | Use identical type metrics and focus styling on both pages. Keep the backing opaque until the [actual reveal](../../../after-school/sector-v/transit.js). [Rendered frame test](../../../test/treehouse-frames20.mjs) |
| A paused SVG shutter jumped on reversal in Firefox. | [Playroom motion](../../../src/showtime/motion.mjs) reversed a paused transition from a different pose than the one displayed. | Preserve the visible transform of changed, moving parts through the class change. Leave delayed parts silent. [Timing tests](../../../test/treehouse-motion20.mjs) |
| Split panels overlapped at the ends of a cutaway sweep. | Two SVG clips in the [treehouse drawing](../../../after-school/sector-v/index.html) shared three units of art. | The 0.19.1 patch aligns the seams. [End-frame and slow navigation tests](../../../test/treehouse.mjs) |

**How we measured it.** Block the destination fonts at 390 × 844 and compare the bottom 340 × 100 pixels before and after navigation. The mean absolute difference per RGB channel ranges from 0 to 255. Zero means identical. Each engine compares its own two screenshots. This measures the change in the controls. It does not measure smoothness or frame rate.

| Engine | 0.19.0 | 0.20.0 candidate |
| --- | ---: | ---: |
| Chromium | 17.41 | 0.22 |
| Firefox | 17.70 | 0.00 |
| WebKit | 5.17 | 0.00 |

The original control check failed in all three engines. We also tested the detector against a temporary white background behind the opening seam. The white-gap assertion caught it.

## How to check the next change

- Run `npm run build` and `PLAYROOM_QA_OUT=test-results/local npm run test:transitions`. Inspect the PNGs in `test-results/local/treehouse-frames/`. Set `PLAYROOM_CONSUMER` to a directory with the archive installed and `PLAYROOM_THEME` to its `node_modules/playroom-theme` for an installed-package run.
- The pixel checks use the Command center on narrow and wide screens. They sample the closed departure, the closed destination, the first reveal pose and 20% into the opening. They check both stripes, the logo, the Cancel control, the uncovered room and the center seam.
- Each engine also runs five cutaway reversals on eight moving parts, samples 31 positions on each of six zooms, then visits and returns from all six rooms at normal speed. Watch for lost focus, stale sound cues or a change in direction. Escape, slow loading, reduced motion, late promises, Back and reload have separate coverage.
- `npm run test:qualify` installs a tarball in isolation, adds a delayed navigation check and exercises the other five sites. The CI transition job retains the PNGs on failure.
- Run [the cached-return check](../../../test/treehouse-cache20.mjs) with `node test/treehouse-cache20.mjs` after `npx playwright install chromium`. It uses a temporary full Chromium profile and requires two real `pageshow.persisted` events in the same treehouse document. Ordinary Playwright sessions often take the cold reload path. This separate check requires browser caching to be available.
- Try the same trips on a phone and listen with a real screen reader. Neither physical input nor live speech was measured here. Browser geometry and stills cannot rule out every device-specific compositor glitch.

## Five public integrations

The v0.19 study added helpers to live pages from inside the test harness. All five sites now load the same public helpers directly. The browser tests observe the rendered pages and simulate delays or a missing script. They no longer install the site's controller or replace the page's markup.

| Site | Try it | What the package handles | Added custom JS / CSS bytes |
| --- | --- | --- | ---: |
| [Bedroom](../../../after-school/barbie/index.html) | Tab to June. Narrow the page while it has focus. | [safePlacement](../../../after-school/barbie/room.js) anchors the date on the calendar, then the headboard, then hands focus to Calendar in the dock. | 362 / 361 |
| [Saturday TV](../../../after-school/kids-wb/index.html) | Change channel with Next and immediately choose a portrait. | The [shared render path](../../../after-school/kids-wb/saturday.js) sends all four tuners through one motion controller. Restoring a channel sets the end pose instantly. | 396 / 154 |
| [Postcards](../../../after-school/playhouse/postcards.html) | Choose Circus then Rocket. Change the greeting, leave, and return. | [coordinateMotion](../../../after-school/playhouse/valley.js) moves the selected stamp while the site remembers the design and greeting. | 307 / 168 |
| [Nick](../../../after-school/nick/games.html) | Filter to Action, follow Fin & the Fins, save a favorite and open an episode. | [travel](../../../after-school/nick/tuner.js) owns the channel dial handoff across 39 participating pages. The game keeps its own dialog. | 486 / 674 |
| [FFFBI](../../../after-school/fffbi/index.html) | Open a case in Quick Reports, choose Full case file, press Escape, then retry. | [travel](../../../after-school/fffbi/filing.js) handles the stamped transfer slip over an open dossier and restores focus to the original link. HQ and 11 destinations participate. | 523 / 827 |

Raw hand-written site files grew by **2,074 JS bytes and 2,184 CSS bytes** relative to v0.19.0. These changes add behavior. They exclude markup, art, registrations and the package itself. Keep this measurement separate from compressed transfer savings.

The largest integration trap was a generic `document.querySelector('dialog')` in Nick. Mounting travel early creates a second native dialog. Scope the game selector to `pr-dialog dialog` and query that element for controls. For motion, drive the visual feedback from the shared selection callback. Listening only on the portrait buttons misses changes made by the other tuners. The sites retained their own colors, motion curves, illustration coordinates and history records.

[Placement](../../../test/placement19.mjs), [motion](../../../test/paired-motion19.mjs) and [travel](../../../test/trip-sites19.mjs) passed in Chromium, Firefox and WebKit. The tests cover focus handoff and rapid resize, rapid changes, silent restore, Back, canceled trips, reduced motion and missing optional modules. A Chromium placement sweep at 15 widths from 313 to 1440 CSS pixels found no covered hit centers. These are automated browser runs, with narrow viewports simulated.

## What a first visit costs

The [transfer script](../../../test/after-school-consumer/transfer.mjs) compresses each homepage and each directly linked CSS or JS file separately with gzip, once per URL. The totals estimate a cold visit to each site independently. They exclude art, fonts, protocol overhead and caching between sites. The [registration generator](../../../scripts/site-registrations.cjs) uses the public package entry points. The savings come primarily from sending fewer components.

| Homepage | 0.19.0 bytes | 0.20.0 bytes | Change |
| --- | ---: | ---: | ---: |
| Bedroom | 80,274 | 55,419 | −31.0% |
| Saturday TV | 76,712 | 52,721 | −31.3% |
| Nick | 77,992 | 43,919 | −43.7% |
| Postcards site | 91,430 | 55,126 | −39.7% |
| FFFBI | 73,256 | 39,065 | −46.7% |
| **Five homepages** | **399,664** | **246,250** | **−38.4%** |
| Treehouse, measured separately | 98,621 | 99,035 | +0.4% |

Treehouse retains the standalone all-elements script for comparison. The other sites each share a generated registration file across their pages. To reproduce the figures, extract the previous tag into a separate folder, install the new archive in a clean consumer and run from the checkout.

```sh
node test/after-school-consumer/transfer.mjs "$OLD_SITE" "$OLD_SITE" . "$PLAYROOM_CONSUMER/node_modules/playroom-theme"
node test/after-school-consumer/measure.mjs v0.19.0
```

## Can a new author connect two sets of controls?

A fresh agent built an offline science museum using the package and documentation. Day and night tours reuse a group name in separate scopes. Adding and removing a selected stop exposed a documentation gap. The fallback is silent, so dependent prose needs to read the repaired selection. The [automatic links guide](../../auto-links.md) now shows that case and [the checker guide](../../check.md) explains how to generate registrations. We reran the museum against the packed build in Chromium at 320, 760 and 1120 pixels, including repair of a deliberately mismatched option. This was an agent exercise. Testing with a first-time human author remains useful.
