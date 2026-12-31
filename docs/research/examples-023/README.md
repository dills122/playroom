# 69 examples on Playroom 0.23.0

[Open the gallery](../../../gallery/index.html) · [Try Maplewood](../../../adventures/maplewood/index.html) · [See the six built sites](../../../sites/index.html)

**The strongest improvement is pairing controls.** In the original Treehouse sketch a separate room index used to need its own hover, focus and selection code. Connected now does that work. **The biggest remaining cost is resizing.** Twenty-four pages still need to request a layout refresh when the viewport changes.

## What actually upgraded

| Delivery path | Before | What we verified |
| --- | --- | --- |
| 63 gallery entries using shared files | Already followed the checkout | The shared styles, scripts and fonts match the installed npm files byte for byte. The browser sweep served these files from the npm installation. |
| [Six build projects](../../../test/sites/README.md) | Each lockfile resolved 0.16.3. The test runner routinely replaced it with the candidate. | All six now pin 0.23.0. A clean, locked install, build and site-specific test passed for each. A second build reproduced the local Pages copies. |
| [After School](../../../test/after-school-consumer/README.md) | The original control pinned 0.17.0 | The shared test consumer now installs 0.23.0. Its bundled registrations match the six sites. All 196 core pages were reachable without scripts. With scripts, 557 elements mounted and 220 controllers started. |
| [Pinecone FM](../../../starters/astro/index.html) | The source, downloadable lockfile and embedded package specified 0.21.0 | Rebuilt the ZIP with the public 0.23.0 tarball. The preview looked the same before and after. |
| [Moon Mail](../../../starters/moon-mail/index.html), [Bubble Bay](../../../starters/bubble-bay/index.html) and [Lady International](../../../adventures/lady-international/index.html) | Already on 0.23.0 | The three Astro ZIPs contain identical package bytes. Rebuilding the office from the installed package reproduces its bundle. |

The gallery count is 63 + 6. The other rows describe overlapping checks and extra tutorials. A lockfile identifies what a clean installation resolves. It cannot tell us which package produced a previously committed bundle.

## Bugs you can see

### [Maplewood, issue #37](https://github.com/dills122/playroom/issues/37)

Open **Classroom** and answer **12 pencils**. The [question helper](../../../src/showtime/question.mjs) asks for a stamp on success. [Stamp](../../../src/reactions.css) starts enlarged and tilted, so a full-width message temporarily stretches the native dialog's scroll area. At 1810 × 925 the old animation added 75 horizontal and 59 vertical pixels in Chromium. All four rooms reproduced the fault.

The [example](../../../adventures/maplewood/index.html) substitutes a bounce through the existing reaction hook. Hints still shake. Long questions can still scroll. The test pauses each animation at 41 positions and compares both axes against the settled message. It also checks reduced motion, closing and progress. [Regression test](../../../test/maplewood-motion.mjs)

### Responsive drawings

- In the [original Treehouse sketch](../../../after-school/sector-v-sketch/index.html), custom CSS overrode Connected's drawing boundary. Removing that override stopped the old canvas from widening the page during rotation. [Issue #19](https://github.com/dills122/playroom/issues/19) concerns different artwork in the full Treehouse.
- In the first WebKit run, 18 directed pages briefly stretched the document during a resize. A trace of [Treetop](../../../adventures/treetop/index.html) from 740 to 320 pixels showed 307 pixels of excess width for two frames, then zero. A check after idle missed it. The 24 pages using `Playroom.direction` now call the public controller's `refresh` on window resize. Sonar has two nested boards.
- The [Worlds index](../../../worlds/index.html) used an unsupported gold tone on three buttons. The default theme already provides the intended color.

## Where composition paid off

| Try this | What the library handles | What the site still owns |
| --- | --- | --- |
| [Treehouse sketch](../../../after-school/sector-v-sketch/index.html) · focus a room name, choose it and press Escape | [Connected's directory](../../../after-school/sector-v-sketch/plans.js) links the two controls, pairs highlights and mirrors pressed state. | The room descriptions, toggle-off behavior and a fallback when Connected is unavailable. |
| [Channel 99](../../../worlds/channel-99/index.html) · replay the same channel from the listings | [One visit listener](../../../worlds/channel-99/station.js) handles the remote, listings and history. An action identifies a visit from the guide. | Episode position, endings, focus on Play and stars. |
| [Planetarium Plaza](../../../worlds/plaza/index.html) · open the poll, then visit the Moon and check the book | [Discoveries](../../../worlds/plaza/plaza.js) marks the map and stamp book from the same four room keys. Opening the poll or book never earns a stamp. | Which rooms count, accessible descriptions and the vote. |
| [Curious Cabinet](../../../worlds/cabinet/index.html) · pet the cat, then open Lost Mail | [Scene interactions](../../../worlds/cabinet/cabinet.js) separates unlinked reactions from navigation. The visit preserves the mail sign, its opener and the post room. | Illustrations, responses, pressed state and identifying the originating button. |

Across those four scripts the combined source went from **550 to 538 lines**. The sketch saved 14 lines, Channel 99 and Plaza saved two each, and the cabinet added six. Two optional helper downloads add 1,726 and 959 gzip bytes to Cabinet and Plaza respectively. Counting the 25 extra resize listeners elsewhere, this exercise did not produce an overall reduction in custom code.

## What to improve next

1. **Refresh directed scenes before stale positions can paint.** Move the resize behavior into the controller, including nested boards, and remove the example listeners. Test the first two frames, keyboard focus and repeated rotation. Also check that additional measurements do not cause a resize loop.
2. **Offer a contained feedback option.** Make a small upward motion easy to choose for messages in dialogs. Keep the dramatic stamp for stickers with room to grow. Check both scroll ranges throughout the effect.
3. **Make the checker more precise.** It asked for `world.css` on 15 orbs already styled by `activities.css`. It reported seven invisible registrations in React and Vue when the named registration functions were called in a loop. A temporary change to direct calls cleared all seven. Checking generated Astro pages also produced 316 style warnings on bundled files. Check source projects and use the browser for generated output.
4. **Distinguish plain fragments from dynamic routes.** The link checker flagged 54 references across 46 unique URLs, including gallery previews, component guides, Layout Lab and web-ring pages. Opening all 46 in Chromium reached the expected destinations. Support declared routes without assuming that every unknown fragment works.
5. **Forward the opener from imperative Connected controls.** The cabinet and plaza still look up the actual button by key. Supplying it to the activation callback would remove that extra query and make focus handoff easier.

## What the six rebuilds cost

Sum of gzip bytes for all external CSS and JS files in each local `sites/` folder. Each file was compressed separately with Node's `gzipSync`. The baseline is [651f28b](https://github.com/dills122/playroom/commit/651f28b58ba9fa92e6b9689ae585e615af827ab8). These figures include vendor code and lazy chunks, exclude HTML, fonts and media, and do not measure first paint or isolate Playroom's share.

| Project | Previous copy | Rebuilt | Difference |
| --- | ---: | ---: | ---: |
| Cone Six | 125,266 | 122,681 | −2,585 |
| Hut to Hut | 53,481 | 48,534 | −4,947 |
| Sprung Floor | 91,141 | 92,306 | +1,165 |
| Heather Hives | 75,052 | 72,195 | −2,857 |
| Gasworks Radio | 88,168 | 86,182 | −1,986 |
| Rindbook | 51,810 | 48,620 | −3,190 |
| **Total** | **484,918** | **470,518** | **−14,400** |

## Repeat the checks

Use a checkout matching the published version. Install the project dependencies, unzip and the three Playwright browsers. Run these checks from the repository root. To rebuild all three tutorial downloads, run `npm run build:starters`. To also update the local Pages copies of the six build projects, add `--publish` after `--locked`. This copies files locally.

```sh
npm ci --prefix test/after-school-consumer --ignore-scripts
npm run test:sites -- --locked
node test/sites/live.mjs
export PLAYROOM_CONSUMER="$PWD/test/after-school-consumer"
npm run test:after-school -- --npm
node test/starter-archive.mjs
node test/maplewood-motion.mjs
node test/gallery-upgrade.mjs chromium
node test/gallery-upgrade.mjs firefox
node test/gallery-upgrade.mjs webkit
```

The [gallery test](../../../test/gallery-upgrade.mjs) includes 318 pages at 1366 × 768, 375 × 740, 740 × 375 and 320 × 568 in each engine. All **3,816** combinations passed. It checks HTTP failures, uncaught page errors, missing titles or text, horizontal overflow and shared theme loading. Set `PLAYROOM_REPORT` to a writable JSON filename to retain per-page evidence. Run `npm run test:worlds`, `npm run test:browser`, `npm run test:astro` and `node test/pages.mjs` for additional interactions and asset coverage.

The viewport sweep uses desktop browser engines. It does not exercise every action on every page or replace physical phone and screen reader testing. The six build projects also retain their original compatibility workarounds so future candidate checks continue to represent existing consumers.
