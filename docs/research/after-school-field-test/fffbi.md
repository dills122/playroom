# FFFBI · A field test of Playroom 0.17.0

**I would use this package again for a site full of illustrated links.** It let me give the five portraits a measured layout, keep the same five links on a phone and make the evidence locker usable from a keyboard. The biggest release issue I found is a sequence button that can keep its ending label after a refresh. It advances to the next witness while promising the solution.

I started with the [bureau](../../../after-school/fffbi/index.html) in the shared worktree at `f2f12e0`. This version already used Web Components. My control was the frozen version under `/before/after-school/fffbi/` on the local server. Both versions ran on port 4296. I used the clean consumer installation of `playroom-theme@0.17.0`. In Chromium I compared the response bodies for the six stylesheets and one script from `dist/` at HQ to the installed files. All seven matched byte for byte. The source links below point to repository files for maintainers. The pages load only the public distribution and their own site files.

## Follow the investigation

At [Headquarters](../../../after-school/fffbi/index.html), take the third F to [Flo](../../../after-school/fffbi/agents/flo.html). Choose [The midnight watch](../../../after-school/fffbi/reports/041-flo.html) under Signed by Flo. The whistle shook her teacup, yet both [chalk stripes](../../../after-school/fffbi/exhibits/041-chalk.html) survived. Follow the yellow links to [Izzy’s recording](../../../after-school/fffbi/reports/041-izzy.html), [the booth feather](../../../after-school/fffbi/exhibits/041-feather.html) and [the porter’s testimony](../../../after-school/fffbi/reports/041-faye.html). After [the reveal](../../../after-school/fffbi/cases/041-closed.html), press Back. Can you check the exact words Sam learned? Yes, even with scripting turned off.

For the interactive comparison, open **Quick Reports → Evidence** at HQ. Focus the first tab and press Right. The cup should replace the crumbs and the yellow button should point to Finn. Press End to see the dent and go to Buck. Previous returns to Flo. Advancing past Izzy opens the final report. Escape returns to the launcher.

## What changed hands

| Area | Starting build | Rebuild |
| --- | --- | --- |
| [Five desks](../../../after-school/fffbi/index.html#L25-L48) | A container with a manually asserted `data-arranged`. No fit check. | A real free composition measures five native anchors. [Local coordinates and ratio](../../../after-school/fffbi/bureau.css#L43-L51) preserve the lettering. The helper checks bounds and overlap. The same anchors flow in one line on the phone. |
| [Home and short reports](../../../after-school/fffbi/index.html#L49-L133) | The story collection, memo sequence and dialog already existed. Site JS constructed sheets, replaced the evidence buttons and refocused the selected button. | Workspace handles the art and copy. The short files live in HTML. Tabs own selected state, panel visibility, roving focus and keyboard navigation. A second sequence owns the five reports, both directions and the final action. Dialog and memo controllers stay in use. |
| [All 33 interiors](../../../after-school/fffbi/reports/041-flo.html#L20-L55) | Desktop world plus a second local grid at 775 px. Locally drawn navigation, rails, paper and list rows. | Playroom’s 42rem world breakpoint switches between side-by-side and stacked reading. A studio stage and card make the folder and paper. Nav, crumbs, prose, windows, list items, clusters and collection handle the rest. The stage comes first in the document. |
| [Archive](../../../after-school/fffbi/archive.html), [agency list](../../../after-school/fffbi/agents.html) and [evidence](../../../after-school/fffbi/evidence.html) | Custom thumbnail grid, profile grid and stacked links. | Workspace uses a preferred width for the text beside the banner. List items pair portraits and descriptions. Collections and stacks wrap evidence and captions. All 33 interior documents retain the same link destinations in the same order. |

The most useful API was the second argument to the [tabs callback](../../../src/showtime/studio.mjs#L2-L51). It gives me the selected panel. I can keep the witness on that panel and leave key handling to the package.

```html
<pr-tabs class="pr-tabs exhibits" role="tablist" aria-label="Exhibits">
  <button role="tab" id="tab-crumbs" aria-controls="crumbs" aria-selected="true">A. Crumbs</button>
  <button role="tab" id="tab-cup" aria-controls="cup">B. Cup</button>
  <button role="tab" id="tab-dent" aria-controls="dent">C. Dent</button>
</pr-tabs>
```

The [corresponding panels](../../../after-school/fffbi/index.html#L134-L177) have permanent IDs and labels. The [site callback](../../../after-school/fffbi/bureau.js#L31-L39) updates just one destination and its text. For the desks, I set `initial: false` so the first report waits for a visitor and a witness can send them straight to the correct desk.

```js
desks.options = {
  items: reports, initial: false,
  previous: get('previous-desk'), next: get('next-desk'),
  last: 'Final report »', end: () => openFile('final'),
  change(selected, index) {
    reports.forEach(report => { report.hidden = report !== selected })
    read(selected, 'Desk 0' + (index + 1))
  }
}
```

The package decides which item is current. [The bureau](../../../after-school/fffbi/bureau.js#L41-L85) chooses the document heading, updates the folder tab, resets the dialog scroll position and focuses the new heading. I kept the browser’s ordinary history for the long investigation. Switching short copies inside an open dialog has no reason to add a fragment to the visitor’s Back history.

## Cost and remaining site code

I counted raw UTF-8 file bytes from the starting directory and the finished site. These are source sizes. They exclude images, the package, notes, compression and caching.

| Source | Before | After |
| --- | ---: | ---: |
| All 34 HTML files | 173,920 | 211,703 |
| Two local stylesheets | 23,386 | 20,850 |
| One local script | 12,261 | 3,378 |
| Combined | 209,567 | 235,931 |

Total source grew by 26,364 bytes. The short reports moved from shared strings and rendering functions to authored HTML. HQ alone grew from 4,996 to 23,006 HTML bytes. Some of the JavaScript reduction is content relocation. The genuine behavior reduction is easy to locate. There is no local exhibit click loop, tab keyboard handler, report HTML renderer or end-of-list calculation. Both site stylesheets together went from 13 `grid-template-*` declarations to zero.

The [bureau stylesheet](../../../after-school/fffbi/bureau.css#L151-L270) still has substantial work. The manila tab projects beyond the folder, a photograph is taped to the paper and the stamp tilts to miss the title. I used stage border, bevel, radius, paper finish and padding tokens for the surfaces. The tape and stamp stay local. In the [archive stylesheet](../../../after-school/fffbi/archive.css#L34-L101), the photo floats into the text so a witness statement can continue underneath it. A two-column workspace would waste that space. The current-page mark uses `aria-current` on a link. The list item’s pressed state is intended for a different interaction. I would keep the agency lettering, witness relationships, clip art, folder styling and case order with the site.

## Is the installed package actually doing the work?

I blocked one request per fresh Chromium page at 1024 × 768. The comparison uses HQ and Flo’s report. Values are computed CSS or DOM measurements. They describe this particular setup.

| Blocked file | Change observed |
| --- | --- |
| `playroom.css` | The story grid became a block. The file list links went from flex rows to inline links. The paper lost 24 px of top padding and the yellow next link’s minimum height fell from 44 px to zero. |
| `world.css` | The world changed from grid to block. The rail and stage began at x = 26 and 287 px normally. Without the sheet both started at x = 26 px. |
| `stage.css` | The folder lost 23 px of top padding. The paper inside retained its 24 px. |
| `studio.css` | The breadcrumb group became a block and the tab minimum height went from 44 px to zero. |
| `composition.css` | The portrait links changed from absolute placement to relative positioning even with the controller present. |
| `elements.js` | HQ went from five controllers to zero. Quick Reports and Next took no space. Static portraits, story links and interior layouts remained. |
| Site `bureau.js` | Three package controllers still mounted. The two data-dependent sequences stayed manual, their launch controls stayed hidden and there were no component errors. |

## Ranked recommendations for the next release

### 1. Preserve the ordinary sequence label on refresh

**Confirmed behavior defect in an explicit refresh test.** On HQ, open Quick Reports and choose Finn. Run this with the dialog still open.

```js
const desks = document.getElementById('desks')
const next = document.getElementById('next-desk')
desks.controller.select(4)
desks.refresh()
desks.controller.select(0)
console.log(desks.controller.index, next.textContent)
next.click()
console.log(desks.controller.index, next.textContent)
```

In Chromium, WebKit and Firefox the first log gave index 0 on Finn with “Final report »”. Clicking gave index 1 on Faye with the same ending label. Keeping the same controller and going from index 4 to 0 restored “Next desk »” correctly. The bureau uses that stable path. A site refreshing its controls after editing the report list would give the reader a false promise.

The [sequence helper](../../../src/showtime/sequence.mjs#L15-L30) captures the label from the current DOM and changes it at the end. [Destroy](../../../src/showtime/sequence.mjs#L56-L60) removes listeners. [Element refresh](../../../src/elements/runtime.mjs#L230-L257) releases the binding before it mounts again. The second mount reads its predecessor’s final text as the ordinary label.

**Fix and acceptance test.** Restore the original text on teardown if the target still contains the helper’s own last write. Preserve an author edit and leave illustrated children intact. Test the example above with plain text and a nested `data-pr-label` beside an icon. After refresh the first label should be Next desk, one activation should advance exactly once and the final label should appear only on Izzy. Repeat after disconnect and reconnect. I tested explicit refresh here. Reconnection is a proposed regression case.

### 2. Narrow the image fallback promise

**Verified difference between docs and implementation.** The [composition recipe](../../design-recipes.md#L329-L355) describes missing-image fallback in general. The [refresh check](../../../src/showtime/composition.mjs#L45-L54) inspects only the first image under a direct center. Our five pictures belong to links, with no center.

I temporarily gave a portrait the invalid source `data:image/png;base64,AAAA`, waited for the error event and called `refresh()`. In all three engines its natural width was zero yet the helper returned an empty reason and left the arrangement active. As a control I restored the image and put Izzy on Finn’s x coordinate. The same helper correctly returned `overlap` and put the links back in flow. These were isolated page mutations. All shipped images loaded.

A missing drawing takes a letter out of the agency name. The desk remains usable because its real text survives. Document the first-center check now. If stronger protection is wanted, let an author identify required pictures. A failed decorative hover variant should not dismantle a good layout. Verify a bad center, a bad linked portrait, source recovery, overlap and focus on the same native anchor across transitions.

### 3. Show partial script failure in the Web Component starter

**Documentation opportunity and my own wiring mistake.** The [Web Component guide](../../web-components.md#L33-L62) explains classes before upgrade, readiness, `manual` and options. The [runtime](../../../src/elements/runtime.mjs#L255-L287) allows required options to arrive late. I initially left both sequences on automatic mounting. Blocking only `bureau.js` still loaded the package. Each sequence then reported a missing items array. Disabling all scripting would have missed this combination.

I now supply `manual` in the markup and remove it after setting [memo options](../../../after-school/fffbi/bureau.js#L8-L22) and [desk options](../../../after-school/fffbi/bureau.js#L50-L60). The setup script loads before the deferred registrar. An unrelated child workspace can also emit a bubbling ready event. I check all three dialog-related controllers before revealing the launchers. The failure mode leaves a reader with a usable archive instead of invitations to open incomplete controls.

Add a small nested-dialog example showing two controllers, their readiness check and the four combinations of available registration and setup scripts. Test all four for zero component errors, visible ordinary links and no inert buttons. Keep the existing diagnostics for a genuinely misconfigured automatic host.

### 4. Document the two-region desktop grid

**Measured layout limitation.** With the regular [world template](../../../src/world.css#L4-L31) and [desktop arrangement](../../../src/world.css#L52-L65), unoccupied rows can keep their gaps. On Flo’s report at 1024 × 768 I changed only `--pr-world-gap` from zero to 10 px in Chromium. The grid grew from 784 to 814 px and the rail began 10 px below the grid’s top. That extra space pushes the reading controls down. The 10 px is an explicit probe value.

I retained a zero world gap and set the [horizontal gutter](../../../after-school/fffbi/archive.css#L34-L47) separately. A small top margin separates the rail when stacked. Show this stage-and-rail recipe alongside the full desktop. Test empty and occupied masthead, dock and footer at 671, 672 and 1024 px with a 16 px root. A compact option could follow if other studies need the same treatment.

## Verification and limits

- The installed `playroom check after-school/fffbi` returned 0. The [shared journey](../../../test/after-school.mjs#L176-L199) guided the local tests. I ran my own headless Playwright checks against the npm-backed server. The integrated six-site suite is separate.
- With scripting enabled and disabled, the three engines visited every document at 1024, 390 and 320 px. Chromium also checked 550, 672, 768 and 1280 px. These were viewport changes on loaded pages. Each crawl found 34 reachable, uniquely titled documents and 983 visible non-fragment link occurrences at 1024 px, including repeated navigation. No missing image, document overflow, missing registration on scripted loads or failed HTTP response appeared in the normal crawl. All 20 original SVG files were unchanged.
- In each engine at 1024, 390 and 320 px, both script modes completed the seven-link Flo journey, Back, Forward, reload and HQ return, plus the yellow next links through #042 and #040. Scripted runs also checked six memos and wrap, the three exhibit tabs, arrow keys, Home, End, the corresponding desks, previous and next, final report, directory, help, phone log, about, close button, Escape and launcher focus return.
- I reviewed desktop and narrow captures against the starting version. The yellow Next control and active masthead tab now use the package faces. At intermediate widths the two-column dossier begins earlier because I removed the site’s separate grid breakpoint.
- This is a local field test. The dimensions simulate devices. I did not test physical touchscreens, screen readers, slow networks, browser zoom or translated copy. The byte counts cannot predict page speed. The control and image failure probes are deliberate interventions, separate from normal reading.

**Release decision.** Keep the stable sequence and tabs API. Fix the ending label on rebind first. For the bureau, the most valuable thing to preserve is the ability to open one report, follow one real link to an exhibit and get straight back to the sentence that made it suspicious.
