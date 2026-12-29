# Playhouse Disney · The Valley on Playroom 0.18

[Explore the valley](../../../after-school/playhouse/index.html) · [Previous field test](../after-school-field-test/playhouse.md)

The most useful change was printing. A child can find the Blue House, finish [The Smallest Light](../../../after-school/playhouse/smallest-light-4.html#page) and bring [A Starry Window](../../../after-school/playhouse/night-window.html) to the craft table. The title, materials, three pictures and instructions fit on one sheet. I no longer have to name every menu, wrapper and note to keep it off the paper.

## What changed

| Area | Before at `f83f846` | This pass |
| --- | --- | --- |
| [Map](../../../after-school/playhouse/valley.css) | Fallback styling needed an extra `:not([data-arranged])` guard during measurement. | Plain `[data-fallback]` rules work. [Composition](../../../src/showtime/composition.mjs#L46) clears the old mode before measurement. Credit this fix to 0.17.1. World still places the map. Collection now lays out the grown-ups’ rail. |
| [Interior](../../../after-school/playhouse/bear.html) | The local menu used a collection with bespoke tab styles. Footer links were a cluster with pipe separators. | Both use Nav with theme variables. Sidebar, Window, Spotlight, Storybook, Pager, Pagination, List and the table scroller still handle their respective content. I removed duplicate wrapper classes across the templates. |
| [Postcards](../../../after-school/playhouse/postcards.html#pond) | Two independent ready events exposed controls. A hardcoded fragment selected picture 3. Mounting a greeting also ran its save callback. | [The page script](../../../after-school/playhouse/valley.js) waits for both controllers, uses Picker keys for direct visits and restores a saved index on return. Sequence starts with `initial: false` and restores the caption silently. Both controls appear together. |
| [Print](../../../after-school/playhouse/inside.css) | A site-specific ancestor reset and a list of elements to suppress. | [Stage](../../../src/stage.css#L230) isolates 15 targets across four crafts, the rocket coloring page, tickets, a notebook and a postcard. The first seven keep two separate targets for heading and content. Only the card itself prints on the last page. |

The editor uses `history.replaceState` to keep the current draft in this history entry. A child can leave for [the mailbag craft](../../../after-school/playhouse/mailbag.html) and return with Back. Each edit stays out of the Back stack. The deferred site script provides options before `elements.js` registers the components and calls [whenReady](../../../src/elements/ready.mjs) from DOMContentLoaded. The core restore in the ready callback is short.

```js
const { stamp, greeting = 0 } = history.state ?? {}
if (stamp != null) picker.controller.select(stamp)
else picker.controller.selectKey(location.hash.slice(1))
show(picker.controller.index)
greetings.controller.select(greeting, { silent: true })
```

[Picker](../../../src/playroom.js#L51) changes the pressed button silently. The page still needs `show` to match the selected illustration. [Sequence](../../../src/showtime/sequence.mjs#L38) updates its own caption silently. I kept the 24 story and instruction pages as real documents with native links, a skip link, described illustrations and stable fragment targets. They work without controllers.

## Raw site bytes

Compared the unmodified `f83f846` snapshot with this folder by summing file sizes recursively. Excludes notes, shared package files and fonts. These figures describe stored source across all 58 pages, before compression or caching.

| Files | Before | Candidate | Change |
| --- | ---: | ---: | ---: |
| HTML | 1,490,223 | 876,317 | −613,906 |
| CSS | 22,112 | 20,686 | −1,426 |
| JavaScript | 30,332 | 30,338 | +6 |
| HTML + CSS + JS | 1,542,667 | 927,341 | −615,326 |
| Separate SVG | 0 | 142,187 | +142,187 |
| **Total including SVG** | **1,542,667** | **1,069,528** | **−473,139** |

The biggest saving comes from the site's art pipeline. I extracted 26 [reused drawings](../../../after-school/playhouse/illustrations/) from 116 placements on 54 pages and kept the definitions each image references. This accounts for 604,544 fewer HTML bytes before the template changes, at a cost of 142,187 SVG bytes and extra requests on first use. Repeated pictures now have one editable source each. Drawings that depend on page fonts or scripts stay inline. Compared each image body and description against its source, checked references and retained the same 1,833 ordered anchor destinations across the 58 documents.

The package simplified coordination, with essentially flat JS size. [art.js](../../../after-school/playhouse/art.js) is unchanged at 27,369 bytes. The remaining 2,969 bytes supply hints, switch the painted landscape, restore choices, show a selected picture and call the browser print dialog. The site still owns the landmark hit boxes, folded paper, show colors, print margins and artwork sizing. In print it also clears the navy `html` background and hides navigation **inside** the marked directions. The package resets ancestors starting at `body`.

## Verification against the installed candidate

I used the `playroom-theme@0.18.0` tarball preview on port 4318. Served copies of `playroom.css`, `stage.css`, `world.css`, `composition.css` and `elements.js` matched the installed files byte for byte. The package CLI returned 0 for `playroom check after-school/playhouse`.

- **Map recovery.** At viewport widths 320 → 290 → 320, the map measured 308 → 278 → 308 CSS pixels. Composition showed art → directory → art. The same Blue House anchor kept keyboard focus, and all seven targets stayed available with scripts enabled. A forced overlap followed by refresh also recovered. The narrow list depends on JavaScript. Without it, the server supplies the picture, six destinations and a separate More Shows link.
- **Coverage.** Headless Chromium checked 58 documents at 1100, 781, 390 and 320 pixels with JavaScript on and off. All 464 combinations passed checks for page overflow, broken image loads, missing illustration descriptions on reading and step images, unresolved inline SVG uses, headings, link and button clipping, and component errors. Following visible links at 390 pixels without scripts reached all 58 pages.
- **Visitor journeys.** Chromium, Firefox and WebKit passed 12 combinations of 390 with touch or 1100 with a mouse, scripts on or off. The flow covered reading by keyboard, Back and Forward, the illustrated craft, show links, mailbox and schedule. With scripts, it also covered sun toggling and reload, picture and greeting changes, Back from the mailbag, reload and the pond link. An initial Chromium check pressed Tab before confirming fragment focus. After waiting for `#page:focus` the complete matrix passed. Six further narrow, script-free Chromium runs landed on the previous-page link after Tab. No site change was needed for this test.
- **Restore.** Instrumenting `history.replaceState` in Chromium gave zero writes on opening `#pond`, two for choosing the rocket and advancing the greeting, and zero on reload with both edits intact. Blocking `elements.js` left a printable default card and hid both editing controls.
- **Print.** Chromium produced eight single-page Letter PDFs with scripts and print backgrounds enabled, and eight more with both disabled. I checked the print view of the rocket outlines, the three starry window illustrations and a customized rocket postcard. Removing `stage.css` from the craft page exposed 28 links in print, compared with zero normally.
- **Layout.** Using [layoutImpact](../../../test/after-school-consumer/layout.mjs) on Valley alone at 1100 pixels changed at least one primary layout on every document when package styles were disabled. Removing only `world.css` switched Home from grid to block, increasing the main region from 544 to 1,496 pixels tall. Removing `playroom.css` on the Blue House page turned both sidebars from flex into blocks.

## Next release priorities

1. **Keep decorative artwork out of selected print jobs.** In an isolated Chromium check I inserted a temporary 300 × 60 inline banner beside the hidden drawing bank on A Starry Window. It contained a gradient in `<defs>` and a visible rectangle. [The SVG exception](../../../src/stage.css#L253) preserved a 300 × 60 box in print. Removing its `<defs>` hid it. This is a limitation of the candidate's broad exception. The Valley’s own bank already has zero size. Give exempt non-target SVG siblings a zero-size, clipped print viewport while retaining references. Test this with a visible gradient banner, a separate symbol bank and a nested target using that bank. Expect no banner or reserved space, and an intact illustration on one sheet.
2. **Show the classic-script handoff in the docs.** The [picker and sequence example](../../choices.md) explains silent changes well. For a static site, show the two deferred scripts in order, options before registration and `whenReady([picker, sequence], restore)` after the bundle loads. A reader waiting on the nearest bubbling event can reveal half an editor. Verify the example with both registration orders and with the bundle blocked. The default card should remain printable and neither editor should appear by itself.

I would keep native URL navigation, the history policy and the illustration artwork in the site. The checks above cover headless browsers and Chromium PDF generation. I did not test a physical printer, assistive technology, every document in Firefox and WebKit, or a deployed Pages copy.
