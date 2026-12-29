# The Valley · Playhouse Disney

**Field test complete · playroom-theme 0.17.0**

[Open the valley](../../../after-school/playhouse/index.html) · [Choose a story](../../../after-school/playhouse/bear.html) · [Follow the firefly](../../../after-school/playhouse/smallest-light-2.html) · [Print the craft](../../../after-school/playhouse/night-window.html) · [Make a card](../../../after-school/playhouse/postcards.html)

The best test was whether I could take away my own positioning rules and still let a child choose the house by its picture. I could. The most important problem appeared on the return trip from a narrow list to a wide map. Even at the original width, the house could stay in the list. I isolated that behavior in a two-link example and found a CSS workaround.

I would use Playroom again for a site like this. The strongest feature was how much I could hand over to it while keeping working HTML pages. A family can move from the last page of the story to one sheet of instructions, choose one big step at a time, then use Back to return to the same picture. The biggest improvement for the next release would be reliable, documented transitions between the different arrangements of a map.

## What changed in this pass

I started from the 58 documents in the shared worktree. **The starting site already had working Web Components.** It had two Sequences, static landmark anchors, inline SVG definitions, reading skip links, descriptive illustrations, breadcrumbs, Storybook, Pager and real page URLs. None of those are new migration wins. I compared the original under `/before/` with the rebuilt site on port 4296. The server resolved the relative `../../dist/` and font URLs to the clean npm installation. I checked the installed package version and compared the implementation files cited below with the corresponding worktree source.

| Responsibility | Before | What runs it now |
| --- | --- | --- |
| [Home page](../../../after-school/playhouse/index.html#L48) | Local grid and flex breakpoints arranged the heading, landscape and grown-ups lane. A narrow-screen CSS override kept all seven controls absolute. | World assigns masthead, stage and rail. A free Composition measures the links, detects collisions and returns them to rows. The original Sequence drives day and night. Guide owns the hint output and restores the welcome prompt. |
| [All five show entrances](../../../after-school/playhouse/bear.html) | Absolute banner lettering, a hand-built activity grid and individual margins | Spotlight holds the lettering and picture. A Stack spaces the activities. Each activity is one native link combining List Item and Card. |
| [All 57 interiors](../../../after-school/playhouse/inside.css#L25) | Two local grids and another set of rules for stacking, panel, padding and shadow | A leading Sidebar holds a local Collection and a Window. Inside its body a second Sidebar pairs the content and notes. The 117 paper notes use Card in auto-fitting Collections. The header uses Nav on all 58 pages. |
| [Reading and making](../../../after-school/playhouse/smallest-light-2.html#L61) | Storybook and Pager with a locally arranged number strip | The 24 reading pages retain their native links. Pagination supplies the strip layout and current state. The 12 illustrated craft steps share List Item with the illustrated activity links. The two [schedules](../../../after-school/playhouse/schedule.html) use the package’s scrolling table and row treatment. |
| [Postcards](../../../after-school/playhouse/valley.js#L42) | Four local click listeners and a loop setting pressed attributes. A second loop hid three of four headings. | Picker handles clicks and pressed state. Sequence writes its caption into one heading. The page owns the link from a choice to its picture and remembers the two indices in browser history. |

### Two examples of the transfer

The interior used to declare `grid-template-columns:19.5% 79.4%` and replace the grid with a column of flex items on phones. Now the [outer and inner layouts](../../../after-school/playhouse/postcards.html#L46) both use [Sidebar’s sizing and source-order rules](../../../src/layouts.css#L19). The outer rail precedes the content in keyboard order. The notes follow it.

```html
<div class="site-grid pr-sidebar" data-side="start" data-mobile="first">
  <div class="rail">…</div>
  <main class="sheet pr-window" data-variant="floating">
    <div class="paper pr-window-body">
      <div class="columns pr-sidebar">
        <div>…</div>
        <div class="notes pr-collection">…</div>
      </div>
    </div>
  </main>
</div>
```

On the card, I removed my `stamps.forEach` click binding and `aria-pressed` writes. This is the remaining selection logic, abbreviated from [valley.js](../../../after-school/playhouse/valley.js#L42).

```js
const active = history.state?.stamp ?? (location.hash === '#pond' ? 3 : 0)
const show = stamp => designs.forEach((el, i) => { el.hidden = i !== stamp })
show(active)
picker.options = {
  active,
  change(stamp) {
    show(stamp)
    remember({ stamp })
  }
}
```

The amount of hand-written code changed less than its job. The two local stylesheets went from 22,599 to 22,112 bytes. A simple count of `display` declarations went from 55 to 30. I replaced dimensions and grid logic with local values for public tokens, and added an illustrated fallback. The local interaction script went from 2,985 to 2,963 bytes and is requested by nine pages instead of 58. Those are raw source sizes. They exclude the unchanged art, HTML and package assets, so they say nothing about total transfer or load speed.

## What broke when I removed a dependency

I blocked one distribution file per navigation in headless Chromium at 1100 × 800, waited for fonts and layout, then compared the same elements with an unblocked visit. Coordinates and sizes below are rounded CSS pixels.

| Removed | Normal | With that file blocked |
| --- | --- | --- |
| `world.css` on the valley | Main is a grid. Stage at x 236, y 111, width 847. | Main becomes a block. Stage at x 17, y 629, width 1067. The adult lane loses its place next to the landscape. |
| `composition.css` on the valley | Bear is absolute, 219 × 172. | The link becomes static, 821 × 44. Its picture no longer sits on the house site. |
| `playroom.css` on Bear’s home | Both Sidebars are flex layouts, notes a grid, first illustrated link a flex row. | Both layouts and notes become blocks. The link becomes inline. The first row moves from y 494 to y 2006. |
| `stage.css` on story page two | A 12px spine and a flex pager | No spine. The pager becomes a block. The links still navigate. |
| `elements.js` on the postcard | Picker and Sequence mounted. Four picture choices and a greeting button. | Neither controller mounted. The editor stayed hidden. The default card and local print action remained available. |

## Findings for the next release, in priority order

### 1. Clear the previous fallback while measuring the proposed layout

**Reproduced package interaction.** In the first revision my directory rule targeted `[data-fallback]`. At a 290px viewport the site correctly changed to a list. At 320 and 390 it stayed in the list with reason `edge`. A child rotating a phone could lose the whole illustration until reloading.

[Composition refresh](../../../src/showtime/composition.mjs#L49) sets `data-arranged` before reading the boxes. The previous `data-fallback` survives through measurement and is cleared only after success. A perfectly reasonable full-width directory style can therefore cause its own next rejection.

I removed the Valley entirely for this check. Load the package’s core, Composition and element styles and registration. Use two short native `pr-button pr-anchor` links directly inside a free `pr-composition` with centers at 25% and 75%, both at 50% height. Leave default options. Add one rule.

```css
[data-fallback] > a { width:100% }
```

| Container width | 600px | 300px | 600px again |
| --- | --- | --- | --- |
| Single rule above | arranged | width | edge |
| `[data-fallback]:not([data-arranged]) > a` | arranged | width | arranged |

Focus stayed on the first link throughout both runs. The [shipped workaround](../../../after-school/playhouse/valley.css#L83) guards the settled directory. On the actual site, 320 → 290 → 320 restored the same focused house and all seven controls.

**Release test.** Clear the old reason before measuring, or provide a documented selector for the settled directory. Repeat the two-link test with a full-width directory and with real overlap. The first must recover on expansion, the second must remain a list until clear. Verify stable focus, unchanged node identity and no repeated resize callbacks after settling. Add the guarded example to [Choosing a map](../../choosing-a-map.md#composition-and-direction).

### 2. Show the boundary between an illustration and its active rectangle

**Authoring and documentation need.** The map guide is useful and already distinguishes Scene, Composition, Direction and Connected. I chose Composition because the artwork is inline, the links should remain native and the target rectangles need actual fit checks. Scene’s [28rem list rule](../../../src/scene.css#L48) works well for ordinary labels. Here it would detach the buildings from their landscape. Connected supports shaped targets, but I did not need a second rendered set of controls.

I fitted rectangles inside the painted eaves and gave the SVG its own size in container units. The duck needs a larger touch area than its drawing on a phone. The [link styles](../../../after-school/playhouse/valley.css#L74) preserve 44px minimum targets. Composition checks element rectangles, so my protruding roof and the separate More Shows tab still need visual and pointer checks. The site starts with `data-arranged` so the illustrated links work before upgrade. With scripting disabled that initial arrangement cannot detect collisions.

In an isolated page instance I moved the duck onto the mailbox by changing only `--pr-x`. The position changed without an immediate fallback. Hiding and revealing the duck triggered an overlap report. Restoring the coordinate and calling `controller.refresh()` restored the map. The [observer](../../../src/showtime/composition.mjs#L24) tracks hidden and source attributes. A move without a resize can go unnoticed. My shipped stops have fixed coordinates.

**Recommendation and test.** Add an inline-art example with a visible hit-box overlay, one small drawing, an overhanging sign and a coordinate editor calling `refresh()`. Check center and sign hits, keyboard focus and list recovery at the smallest working width. Document which edits need an explicit refresh. I would avoid observing every style mutation because the helper itself writes CSS properties.

### 3. Put initial state and restoration in the Picker example

**API distinction.** [Picker](../../../src/playroom.js#L49) selects the initial pressed button silently. [Sequence](../../../src/showtime/sequence.mjs#L19) updates the initial caption and calls its change handler. Relying on the same callback pattern for both would give a visitor arriving from Stanley a pressed Pond button over a Blue House picture. That is why the site calls `show(active)` before binding. On subsequent clicks Picker does the pressed-state work.

Document an initial render alongside a change callback, including a deep link and Back. Keep silent programmatic selection for existing consumers. Test entry through `postcards.html#pond`, change the picture and greeting, leave and come back, then reload. Require exactly one pressed button, the corresponding drawing and the expected heading. Verify that blocking registration leaves a printable card with no dead editor buttons.

### 4. Make the linked reader and nested print view one worked example

**Documentation opportunity.** The [current print recipe](../../design-recipes.md#print-and-png-recipes) explicitly uses a direct child of the body. Hiding all other body children here would hide the ancestor of the craft. I kept [local print rules](../../../after-school/playhouse/inside.css#L180) that reset both Sidebar layouts and remove the rail, notes and controls. The browser print command stays native.

Pair one linked story spread with a craft sheet inside a Window. Test skip to heading, Next, keyboard navigation to Back, browser Back and a print preview. Check that three pictures and three paragraphs remain, the controls disappear and the result is one nonblank page. Include a number link beside a current span. Pagination styles its current item but gives its button treatment to buttons, so [the numbered anchors](../../../after-school/playhouse/inside.css#L118) still need their own target sizes.

## What I would leave with the designer

The paper folds, silver bevel, lettering, original SVG definitions, story text, local destinations and history choices belong to the Valley. The [World sidebar](../../../src/world.css#L50) supplies the region placement and switches at 42rem. I adjusted track proportions to keep the lane at 19.5%. That puts the rail beside the map at 768px, where the older design stacked it. The interior pages still give the rail a full row at 780px and below. A documented track-width variable would remove the local track rule. The artwork’s proportions would remain a design decision.

Two mistakes were mine. I let the link color override the current page numeral and initially left one postcard choice alone on a new row. Scoping the color to anchors and changing Collection’s item minimum in a narrow container fixed those. A More Shows decoration also expanded over the directory when its parent lost positioning. I suppressed that decoration in the list and checked the 290px view again.

## Verification and limits

- The clean consumer’s `playroom check after-school/playhouse` exited 0. The worktree diff passed whitespace checks. The original and finished captures show the same 847px map width at x 236 on a 1100px viewport.
- Chromium 159.0.8154.6 loaded 58 documents at 1100, 781, 390 and 320px with scripts both on and off. Across 464 page and width combinations I found no document overflow, missing SVG references, failed component mounts or missing reading illustration labels in the checks. All 58 distinct titles were present. Following visible links without scripting at 390px reached every page. The scripted pass counted 134 mounted hosts and five active controllers across the site.
- Chromium, Firefox 159.0 and WebKit 27.2 completed the linked journeys at 390 and 1100px with and without scripting. I tested all six landmark destinations, skip and page links, Back and Forward, the craft steps, the schedule and the static postcard. With scripting on I also checked the guide, night state after reload, picture selection, greeting wrap, Back, reload, Pond entry and a stubbed print action. In the Mac WebKit harness ordinary Tab skipped links. Option+Tab reached Back. That was a test setup difference.
- Chromium generated eight one-page Letter PDFs with backgrounds on. Each of the four instruction sheets kept all three steps. I checked the package failures and small-width map recovery separately in Chromium. I did not run the shared suite, use physical devices, listen with a screen reader, test a physical printer or observe a child using the site. Center hits and screenshots cannot verify every painted edge.
