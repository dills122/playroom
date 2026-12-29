# FFFBI · What changed at the bureau in Playroom 0.18

**The sequence fix held, and the report controls now wait for the right desks.** The best layout improvement came from an existing component. On a tablet, the file index used to compete with Flo’s photograph and her account of the midnight whistle. The dossier can now take the available width, then give the index a separate row.

I compared the frozen site at `f83f846` with this rebuild in the worktree based on `758f562`. The control used the original npm package. The new site ran against the installed `playroom-theme-0.18.0.tgz` candidate on port 4318 after the readiness marker appeared. I compared all seven package responses at [HQ](../../../after-school/fffbi/index.html) with the files in the clean installation in Chromium, Firefox and WebKit. The six stylesheets and the classic element script matched byte for byte. The source links here are for maintainers. The site itself uses the public distribution with relative paths.

## Try it at the front desk

Open **Quick Reports → Evidence**. Focus Crumbs, press Right and follow the button to Finn. Finn inspected the cup. Next should take you to Faye. After Izzy, the same button should offer the final report. Escape should put you back on Quick Reports.

For the reading route, choose Flo in the third F and open [The midnight watch](../../../after-school/fffbi/reports/041-flo.html). Check [the chalk](../../../after-school/fffbi/exhibits/041-chalk.html) and follow the yellow buttons through the recording, the booth feather and the porter’s testimony. After [Sam’s reveal](../../../after-school/fffbi/cases/041-closed.html), press Back to see what the porter actually said. The whole trail works with scripts disabled.

## What moved into Playroom

### One readiness check for each independent feature

The earlier bureau listened for `pr-ready` on a dialog containing multiple workspaces and tested three controller properties on each event. [The new setup](../../../after-school/fffbi/bureau.js#L71-L78) asks for the exact group it needs. The office memo has its own gate.

```js
document.addEventListener('DOMContentLoaded', () => {
  window.Playroom?.whenReady?.([memo], () => { get('next').hidden = false })
  window.Playroom?.whenReady?.([dossier, desks, exhibits], () => {
    document.querySelectorAll('footer [data-file]').forEach(button => { button.hidden = false })
  })
})
```

The setup script is deferred before the registrar. This ordering lets the site assign its options early. Waiting until DOMContentLoaded gives the second deferred script time to expose the public helper. [The helper](../../../src/elements/ready.mjs#L3-L25) checks existing controllers immediately and ignores events bubbling from unrelated children.

I tested that distinction in Chromium by delaying release of the desk sequence’s `manual` attribute in a temporary browser response. Next appeared by itself. Refreshing a nested workspace did not expose the report buttons. Releasing the desk sequence exposed all three launchers, and opening Finn’s sheet worked. I also blocked the site script, the package script and both together in separate loads. Each time there were zero visible script-only buttons, zero component errors and a usable route from Flo to Exhibit A. With both scripts present, all four controls appeared.

The two `manual` attributes still do necessary work. If the site script never loads, neither sequence has its required items. Readiness controls which buttons appear. It cannot supply missing configuration. A short example covering that distinction beside the [Web Component startup guidance](../../web-components.md) would save authors a failed-script debugging session.

### Let the file decide when to wrap

HQ retains its world and the measured portrait composition. The 33 interior documents have exactly two regions. I replaced their desktop world and its viewport-dependent gutters with a [leading sidebar](../../../after-school/fffbi/reports/041-flo.html#L27-L53). It uses the [package layout rules](../../../src/layouts.css#L19-L35) and [three sizing tokens](../../../after-school/fffbi/archive.css#L27-L31). The main file stays first in the document. The index sits on the left when the preferred widths and gap fit. Each interior also drops the world stylesheet.

I held a Chromium viewport at 1024 px with scripting off and changed only the width of the enclosing `.inner` element. These are rounded CSS pixels.

| Parent width | Original dossier / index | Rebuilt dossier / index |
| --- | --- | --- |
| 980 px | 717 / 239 side by side | 720 / 236 side by side |
| 600 px | 432 / 144 side by side | 600 / 600 stacked |
| Back to 980 px | 717 / 239 side by side | 720 / 236 side by side |

In a normal 690 px viewport, Flo’s dossier grew from 474 to 649 px wide. The next action moved up from y = 938 to 865 px. The full page became taller, from 1,102 to 1,476 px, because the index now follows the document. Readers following the case gain room. Readers who jump frequently between reports need to scroll farther to the index. That is the most significant tradeoff.

### Controls, lists and workspaces

- [The site navigation](../../../after-school/fffbi/bureau.css#L100-L117) now shares `pr-nav` between the archive masthead and the footers. Native anchors still own their destinations. The standard nav supplies wrapping, target sizing and keyboard focus.
- [Case actions](../../../after-school/fffbi/bureau.css#L274-L279) use `pr-controls` with paper-tone secondary buttons and one gold continuation. The red close control uses `pr-tool-button`. In my first narrow pass, Previous sat alone on an extra line. The four desk actions now share two rows on small phones.
- Cross-references and [the three phone log links](../../../after-school/fffbi/hotline.html) use `pr-list-item`. In [the archives](../../../after-school/fffbi/archive.html) the workspace now chooses when a banner and its description should stack from their preferred widths. I removed the local rule forcing the image to a full row at 550 px.
- In a dependency check on Flo’s file with JavaScript off, removing `playroom.css` turned the sidebar and footer from flex to block and cross-references from flex to inline. The secondary action lost its 44 px minimum height. Removing only `stage.css` took the action group from flex to block, leaving the sidebar and list intact.

## Retesting the original sequence bug

The [previous field report](../after-school-field-test/fffbi.md) described the last label leaking into an earlier report. The [0.17.1 cleanup](../../../src/showtime/sequence.mjs#L61-L74) is in this candidate. To repeat the comparison, open Finn through Quick Reports and run the following with the dialog open.

```js
const desks = document.getElementById('desks')
const next = document.getElementById('next-desk')
desks.controller.select(4)
desks.refresh()
desks.controller.select(0)
console.log(next.textContent)
next.click()
console.log(desks.controller.index, next.textContent)
```

All three engines reproduced “Final report »” on Finn and Faye in the control. On the candidate they showed “Next desk »” on both, with exactly one advance to index 1. Removing and reinserting the host at the last desk also passed on the candidate. I would retain both tests.

I also tried `select(4, { silent: true })` while Faye was visible. The sequence updated its index and ending label, emitted no change event and kept focus. Faye’s article remained visible because our change callback owns article selection. That is useful for synchronization, but it would be wrong for a reader choosing a different witness. The bureau keeps ordinary selection. The exhibit tabs already own their arrow navigation and panel associations, so I left the picker out.

## Size and print

Raw UTF-8 bytes for the site files only. The counts exclude artwork, notes, distribution files and test output. No JavaScript was moved into markup.

| Source | Frozen site | Candidate | Difference |
| --- | ---: | ---: | ---: |
| 34 HTML documents | 211,703 | 210,748 | −955 |
| Two local stylesheets | 20,850 | 19,582 | −1,268 |
| One local script | 3,378 | 3,301 | −77 |
| Total | 235,931 | 233,631 | −2,300 |

The JavaScript saving is modest. The benefit of the helper is that the library owns the timing and event filtering. Most remaining local code is editorial. It connects a clue to the right witness, changes the folder label and focuses the current heading. CSS still handles the tape, tilted stamps, manila tab, thumbnail crops and the way prose flows around photographs.

The [print rules](../../../after-school/fffbi/archive.css#L157-L171) keep the masthead, file number, article and cross-references while leaving out navigation and the jump index. The first print run often produced an entire second sheet of controls. Using headless Chromium with scripting off, US Letter, 0.35-inch margins and default background settings, the 34 documents went from 67 PDF pages to 34. I extracted each title and checked every main article paragraph against the PDF text after normalizing punctuation, case and whitespace. I also inspected rendered samples including Faye’s six signed links and the seven exhibits. Physical printers and other paper sizes may paginate differently.

## Checks and recommendation

- The installed 0.18 checker passed. Comparing the HTML trees preserved the static text and all 1,028 authored link occurrences in order, including hidden links and fragments. All 20 SVGs were byte-identical.
- Headless Chromium, Firefox and WebKit loaded every page at 1024, 390 and 320 px in both script modes. Chromium also covered 550, 672, 690, 760, 776 and 1280 px. At 1024 px the crawl reached 34 unique titles and checked 983 visible non-fragment references. No document overflow, failed image, missing scripted registration or unexpected HTTP failure appeared in that crawl.
- Each engine followed the three case trails at desktop and narrow widths, including browser history, reload and home. Scripted checks included six memos and wrap, evidence arrows, Home and End, witness links, previous and next, the conclusion, directory, hotline, About, Help, close and Escape. Flo kept focus through a 1024 → 320 → 1024 resize as the composition fell back and recovered.
- These were local site checks. I did not run the shared six-site suite, a screen reader, a physical phone or a hardware printer.

**For the next release**, keep the paired sequence regression and the delayed-controller example. In the layout guide, show a two-pane report inside a narrow parent on a wide screen. That single example makes the choice between world and sidebar much clearer than comparing their names. I found no new release blocker on these routes.
