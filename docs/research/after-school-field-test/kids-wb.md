# Kids’ WB! Saturday TV with playroom-theme 0.17.0

**Ready for the integrated run.** The strongest result was the portrait strip. I removed the five hard-coded positions from every masthead. The same measured trail now carries buttons on the [TV](../../../after-school/kids-wb/index.html) and real links on 31 other pages. I would use that approach again. The most awkward part was getting six independent inputs to agree on one selection and to restore the right comic panel after Back.

## What I actually rebuilt

I started with the current worktree’s 32 pages. The comparison copy at `/before/after-school/kids-wb/index.html` already had a functioning channel sequence, working keyboard focus, 44 px arrow buttons, and presentational Web Components on the inside. Those were the baseline. The crooked cabinet, original SVGs, episode copy, dates, downloads and addresses stayed in place.

I tested the package installed by the clean npm consumer on port 4296. Its public files were served at the existing Pages-relative `../../dist/` and `../../../dist/` addresses with neighboring fonts. The site imports no library source files. I compared the repository source files linked below with the npm installation using `cmp` before using them as evidence. The older structural index pointed at another checkout and did not cover these pages.

| Part | Starting point | This pass |
| --- | --- | --- |
| [Home layout](../../../after-school/kids-wb/index.html#L30-L105) | A stack of site sections, stage parts and anchors marked arranged in advance | [World regions](../../../src/world.css#L4-L44) arrange the masthead, TV stage, lineup, navigation and footer. A static Jet Cat poster occupies the stage until the controllers are ready. |
| [Faces](../../../after-school/kids-wb/portraits.js) | Inline x, y and tilt on each link, rebuilt separately for the home buttons | One `pr-direction` per page. The library samples a shallow curve, measures the rotated boxes and handles fallback. The site supplies a keyed tilt map, two ratios and a 3 px movement budget. |
| [Tuning and comics](../../../after-school/kids-wb/saturday.js#L33-L117) | One channel sequence, a delegated click handler, manual pressed-state loops, panel increments and last-button text | Four pickers own selection for portraits, modes, listings and lineup. The original sequence owns channel wrapping. A second sequence owns panel position, caption, final label and completion. The TV went from one to seven mounted controllers including direction. |
| [Shows](../../../after-school/kids-wb/shows.html#L56-L105), [profiles](../../../after-school/kids-wb/boo-crew/index.html#L57-L103) and [episodes](../../../after-school/kids-wb/boo-crew/scare-school.html#L55-L83) | Independent two- and three-column grids, hand-built panels and repeated action styles | `pr-container`, `pr-world`, `pr-stage`, catalog grids, split inspectors, collections, cards, frames, clusters, nav and token-driven buttons. I kept the native episode links. |
| [Three schedules](../../../after-school/kids-wb/schedule.html#L55-L95) | Custom grid per row, four manual placement rules on phones | A stack of list items, each with a cluster for time and thumbnail plus a flexible synopsis. The cluster wraps into a narrow column. The linked show, episode and return fragment stay separate. |
| [Comic rack](../../../after-school/kids-wb/comics.html#L57-L74), [reader](../../../after-school/kids-wb/boo-crew/comic.html#L61-L74) and [downloads](../../../after-school/kids-wb/downloads.html#L58-L111) | Local grid definitions, storybook, pager and illustrated covers | Catalog tracks, framed panels with stack spacing, cards and a wrapping sidebar for each wallpaper and buddy icon. These pages need no JavaScript for their primary actions. |

The split episode layout used to specify `grid-template-columns:48% minmax(0,1fr)` and repeat the decision at two breakpoints. Now [collection.css](../../../src/collection.css#L106-L136) does the layout. On phones I set the pane minimum to 100% to keep the recap below the picture.

```html
<div class="feature pr-inspector" data-layout="split">
  <div class="picture">…</div>
  <div class="recap">…</div>
</div>
```

```css
.feature { --pr-pane: 17rem; --pr-gap: 3% }
@media (max-width: 680px) {
  .feature { --pr-pane: 100%; --pr-gap: 14px }
}
```

I kept the TV strip mounted across channel changes. Passing a getter lets the component read the active story each time. The site supplies the final destination and draws the existing art for the selected panel.

```js
strip.options = {
  items: () => shows[channel].story, initial: false,
  next: strip.querySelector('button'), position: $('page'), caption: $('speech'),
  format: (n, total) => n+'/'+total,
  last: 'Back to show', end: () => switchMode('show', true),
  change(line, index) {
    panel = index
    strip.querySelector('img').src = shows[channel].slug+'/panel-'+(index+1)+'.svg'
    remember(shows[channel].name+' '+shows[channel].episode+' '+line)
  }
}
```

## What came out and what stayed

Local JavaScript went from 11,169 to 6,840 bytes across both scripts. Much of that came from reusing the wallpaper, portrait and panel SVGs already shipped for the inner pages. I removed the duplicate generated drawings and redundant embedded definitions from the TV. That also reduced home HTML from 20,850 to 7,763 bytes. The browser now requests separate images. Those file sizes do not establish a network or performance gain.

The two local stylesheets grew from 32,994 to 33,232 bytes. Counting literal `display: grid`, `display: flex` and `grid-template-columns` declarations together, allowing optional whitespace, gave 59 before and 20 after. Repeated breakpoint rules count separately. Much of the replacement is token configuration. It is easier to see which controls belong together now, but there is still plenty of CSS to maintain.

The [TV stylesheet](../../../after-school/kids-wb/saturday.css) still positions glass and vents against a sloping illustration and moves the four molded keys below it at 700 px. The controls have fixed neighboring art, so automatic movement can put a key over the glass. [Network CSS](../../../after-school/kids-wb/network.css) still draws cover lettering, report cards, printed speech balloons, a selected-slot outline and compact episode cards. The site owns the distinction between tuning a portrait while reading a strip and selecting a time to go straight to a title screen. It also owns history, focus destinations, story data and static URLs. I would keep those choices local.

## What broke under controlled tests

At 1024 × 768 in Chromium I blocked exactly one package asset per fresh page, then compared computed styles and controller state with a normal load.

| Asset withheld | Normal load | Withheld |
| --- | --- | --- |
| `world.css` on the TV | Main element is a grid | Block layout. The seven controllers still mount. |
| `collection.css` on All shows | Two tracks about 440 px wide | Ordinary block flow. |
| `collection.css` on Scare School | Two visible panes about 435 px wide | Picture and recap stack. |
| `playroom.css` on the schedule | A flex row and a constrained container | Row becomes a block and the container grows to viewport width. |
| `elements.js` on the TV | Seven controllers, CH 01, fallback hidden | Zero controllers and no tuning. The poster appears and its separate Schedule navigation still opens the guide. |
| `elements.js` on All shows | A measured portrait strip and two columns | Portraits revert to ordinary links in flow. The catalog retains both columns. |

As a separate check I raised the profile strip’s `--pr-control-size` to 120 px and refreshed direction. Its report changed from an empty reason to `edge` with five conflicts. The helper removed `data-arranged`. Removing the size override and refreshing restored the arranged strip and cleared the conflicts. That is the diagnostic I wanted on the earlier CSS-only version.

## Ranked requests for the next release

### 1. Fix stale sequence labels after reconnect

**Reproduced on the installed package in Chromium.** I put a button labeled Continue in a disposable `pr-sequence` with two items, `last: 'Finish'` and `end: 'replay'`. I clicked it once, removed the element and appended that same instance again. After upgrade the controller was at index 0 and its button still said Finish. A reader could think they were at the end of a new strip. This was an isolated test. The delivered TV keeps that instance mounted and calls `select(0)` when starting another story.

[Sequence setup and cleanup](../../../src/showtime/sequence.mjs#L14-L59) capture the label during setup and release listeners during teardown. The [element binding](../../../src/elements/bindings.mjs#L78-L84) delegates directly to the helper. [Disconnection and refresh](../../../src/elements/runtime.mjs#L182-L243) dispose and bind again. The second binding takes the previous final label as its starting text.

Restore a library-written label on cleanup if its current text still matches the last value written by the library. Preserve an author edit and keep the existing protection for SVG children. In the actual npm build the arrow protection works. I watched both SVGs survive wrapping from 01 to 05 and back. The earlier missing-arrow finding does not reproduce here.

**Acceptance test.** Run the two-item case with plain text and with an SVG plus a `[data-pr-label]` span. After reconnect expect index 0, Continue, the same SVG node and exactly one transition per click. Repeat with an author edit before disconnection. Preserve that edit.

### 2. Give picker callbacks the activation event

**Integration friction.** [Picker](../../../src/playroom.js#L50-L69) passes an index and button on click. Its controller is a callable selector. A sequence instead has a `.select(i)` method. I liked that selecting a picker programmatically does not recursively trigger the other selectors. I had to read the implementation to be confident about calling three of them in [drawTV](../../../after-school/kids-wb/saturday.js#L33-L51).

A keyboard user opening TV Guide should land on the current program, while a pointer press can leave the keys alone. My first attempt used `:focus-visible` on the chosen button. In Firefox the keyboard test missed the first action after changing modes. I fixed my assumption by capturing the native click’s `detail` before the picker runs. See [mode handling](../../../after-school/kids-wb/saturday.js#L73-L79). That extra listener would disappear if the package passed the native event as an optional third callback argument.

**Acceptance test.** Activate a picker with Enter, Space and pointer, and mirror each selection to another picker. Verify that each real press carries the initiating event, that selecting the same choice again works and that synchronization never fires a second user callback. Verify focus on the current guide row, then on Show page after choosing it.

### 3. Show how multiple controllers restore one history entry

**Documentation request.** [The existing guidance](../../web-components.md#L60-L77) explains asynchronous readiness for a single custom element. The [runtime](../../../src/elements/runtime.mjs#L258-L283) can invoke a change callback during mount before handing back its controller. I needed the channel and comic sequences and four pickers ready before restoring the screen. [The startup code](../../../after-school/kids-wb/saturday.js#L106-L117) listens to bubbling `pr-ready`, checks the six hosts, then selects the saved channel once. Both sequences defer their first selection. This avoids resetting a restored comic to panel one.

Add an example that pairs pickers with a sequence, describes the controller shapes and shows a separate static route before registration. Test late registration, a saved panel two, Back and a missing runtime. A small worked example would be enough.

## My mistakes and the remaining limits

- My unlayered positioning on every portrait beat the library’s absolute positioning. The layout reported success but the last faces spilled outside the television. I scoped the relative positioning to the fallback and tested visible button bounds separately. A development warning when a directed anchor’s computed position is incompatible with placement would help here.
- I reused an inline artwork ID for the speech output. The first test advanced the art while the visible caption remained blank. I changed the ID, removed duplicate definitions and added checks for both a visible caption and duplicate IDs.
- Filling the entire mobile screen cropped part of Misty. I chose `object-fit: contain` to keep the full drawing visible, with dark bands on taller screens. The five compact guide rows remain small at 320 px. The full schedule is a roomier alternative.

## Checks and handoff

- The installed `playroom check after-school/kids-wb` and the scoped whitespace check passed. I ran the Kids’ WB path from the [shared journey](../../../test/after-school.mjs#L119-L135) against the npm server in my own harness. Shared tests stayed untouched.
- Chromium visited all 32 pages at 320 and 1024 px with scripts enabled and disabled, 128 page loads. All pages were reachable in each run. I checked resources, duplicate IDs, bounding boxes and registration. No missing Web Component mounts, package errors or failed resources appeared.
- Chromium, WebKit and Firefox passed wrapping, the guide and October 22 Back journey at 390 px, the Boo Crew third episode and its October 29 return link. At 320 and 1024 px I checked all five channels and 15 comic panels, keyboard focus, panel-two restoration, changing mode and a real Jet Cat wallpaper download.
- Chromium measured the guide at 320, 375, 390, 520, 521, 680, 681, 700, 701, 768, 1024 and 1280 px. Next stayed 44 px high at a viewport height of 768. The guide rows were 28 px at 320 and changed from 48 to 38 px across 700/701. The measured listing bottom stayed inside the screen. Each of the five comic PDFs fit one page in both Letter and A4.
- I did not run the entire cross-site suite, test physical devices or screen readers, or audit every download. I used reduced motion and browser viewports. The scripts and measurements for this pass are in the sibling `six-proof/kids-wb-temp` work area. No library change is required for the rebuilt site.
