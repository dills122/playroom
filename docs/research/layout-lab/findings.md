# Where the links should go

> These observations and recorded measurements describe the original v0.7 studio and the first Lab prototype. [Layout Lab 2.0](index.html) now uses the v0.8 geometry module. [Explore the v0.8 rebuilds](../../v0.8/index.html) or the [Time capsule](../../../capsule/README.md) to see how the findings were applied.

[Open the layout lab](index.html) · [Try the published design locally](../../../designer/index.html) · [Inspect the data](results.json)

A child should be able to follow the same planet around the screen. A designer should be able to try an awkward angle, see why it fails, and move it back one degree. Those are different jobs. The most important change for Playroom is to **let an unfinished composition stay editable**.

## Reproduce the jump

Open the original Planet layout at a browser width of 961 CSS pixels. Once the fonts finish loading, the usable canvas in the recorded run was 549 px wide. Change Horizontal radius from 38% to 39%. Alternatively, reset and turn Start angle from 0° to 1°. In both cases the links move to rows and direct placement stops working. The [one-tick comparison](index.html#study) lets you see the radius change without matching the browser window.

At 38% the center of the leftmost label sits about 65.9 px from the left edge. After rotation its bounding box extends 56.8 px toward the edge, leaving 9.1 px. The next tick leaves just 3.6 px. The visitor rule requires 8 px of clearance. It only takes about 4.6 px of correction on that side, including a quarter-pixel cushion. The rightmost link also needs a smaller correction. Moving the other four buys nothing.

Two effects amplify this.

- [Composition](../../../src/showtime/composition.mjs) measures transformed rectangles. The first conflict removes the arranged state for the whole menu. [Studio](../../../designer/studio.js) uses that visitor decision during editing.
- The [studio sidebar](../../../designer/studio.css) moves beside the canvas as the browser grows from 960 to 961 px. In this run the canvas shrank from 872 to 549 px at that point. The test covered five browser widths. The space available to a particular menu is the more useful number.

The lab gives the wide draft 800 design pixels and an optional phone draft 375. Resizing the editor changes the display scale. **1∶1** lets you scroll the actual canvas. Only **Visitor preview** asks what fits at a different width. Both modes use actual Playroom labels.

## What the old sites suggest

The [Kids’ Web Atlas](../kids-web-atlas/index.html) and [CD-ROM Shelf](../cd-rom-shelf/index.html) are useful starting points. I looked for the relationship between the art and the clickable targets in specific period captures. These are visual interpretations of still images. They tell us little about the original implementation or keyboard behavior.

| Period reference | Relationship worth borrowing | Try it here |
| --- | --- | --- |
| [Cool Math 4 Kids, 2000](https://www.webdesignmuseum.org/gallery/cool-math-4-kids-in-2000) | The subjects have distinct angles and visual weights around a central graphic. | Start with Planet club. Tilt one label, offset a second, then rotate the ring. |
| [Toon Disney, 2001](https://www.webdesignmuseum.org/gallery/toon-disney-in-2001) | The viewing area and the surrounding controls read like parts of the same object. | Pickle’s console uses two rails. Change Bow to frame the picture. |
| [Strawberry Shortcake, 2003](https://www.webdesignmuseum.org/gallery/strawberry-shortcake-in-2003) | A winding route through an illustration creates a natural sequence. | In Harbor trail, bend the route around the boat and pin a destination to the shore. |
| [Tiny Planets, 2004](https://www.webdesignmuseum.org/gallery/tiny-planets-in-2004) | A compact strip can hold several choices against an expansive scene. | Open Moonbeam. Vary the arc sweep, keeping a link at either end. |
| [Nick Jr., 2000](https://www.webdesignmuseum.org/gallery/nick-jr-in-2000) | A familiar row of choices can keep its identity as the main picture changes. | Design a phone arrangement under Fit. Swap the picture or rename a link and compare both sizes. |

The lab uses Playroom’s own images. [Artwork and font terms](../../../ASSETS.md) still apply.

## How other tools informed the experiment

| Question | Reference | Choice in the lab |
| --- | --- | --- |
| Can rules and hand placement coexist? | [Rive layouts and freeform content](https://rive.app/docs/editor/layouts/layouts-overview) and [Godot anchors and offsets](https://docs.godotengine.org/en/stable/tutorials/ui/size_and_anchors.html) | A path supplies a starting point. A manual offset travels with it. A pin stays at its canvas percentages. Free captures the current arrangement as independent points. |
| How should snapping feel at different scales? | [tldraw snapping](https://tldraw.dev/sdk-features/snapping) | A five-screen-pixel tolerance, visible guide lines and an Alt override. Numeric input and arrow keys bypass snapping. |
| Which preference wins when space runs out? | [Cassowary technical report, constraint strengths](https://constraints.cs.washington.edu/cassowary/cassowary-tr.pdf#page=23) | Pins and protected artwork stay fixed. Leave conflict-free links in place. Propose small moves for the others. The lab uses these priorities with a short search. It does not implement Cassowary. |
| How far should an automatic correction go? | [Floating UI shift and limiting](https://floating-ui.com/docs/shift) and [D3 collision forces](https://d3js.org/d3-force/collide) | Try a bounded displacement from the authored center. A relaxing cluster might make a useful one-shot sketch tool. Continuous simulation would make exact placement hard to reproduce. |
| How do we space names on a drawn curve? | [SVG points at a distance](https://developer.mozilla.org/en-US/docs/Web/API/SVGGeometryElement/getPointAtLength) | Trail uses equal distance on a cubic curve. Orbit and Arc can switch between angular steps and distance along the sampled path. Equal center spacing still leaves uneven gaps for mixed label widths. |
| What decides the available room? | [Container size queries](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Containment/Container_size_and_style_queries) and [measured rectangles](https://developer.mozilla.org/en-US/docs/Web/API/Element/getBoundingClientRect) | Treat container width and rendered labels as inputs. Keep the surrounding page in normal CSS layout. Scope the illustrated arrangement to a single region. |

## Measurements

[The experiment script](../../../test/layout-lab.cjs) loaded the unmodified v0.7.0 studio at commit `75bf459` in offline Chromium 159.0.8154.6. It waited for fonts, reset the default six labels, swept one field at a time in one-unit steps, and restored the default between sweeps. The five browser widths were 960, 961, 1,024, 1,180 and 1,440 px. The measured canvas widths were 872, 549, 612, 732 and 782 px respectively.

When v0.7 entered list mode, the script temporarily restored the spatial positions to measure their boxes at that tick. The independent strict check agreed with the browser on all 2,895 positions. The alternatives reuse those measured boxes. The oval changes only which parts of the artwork are protected. They are simulations of visitor decisions. The new editor always retains the draft.

| Spacing rule | Positions requiring a list | Spatial positions | Switches within sweeps |
| --- | ---: | ---: | ---: |
| 0.7 strict | 2,191 | 704 | 87 |
| Move to nearest inside edge, unlimited | 1,441 | 1,454 | 145 |
| Local moves up to 16 px | 1,046 | 1,849 | 91 |
| Local moves up to 32 px | 584 | 2,311 | 32 |
| Same 32 px, oval artwork protection | 540 | 2,355 | 32 |

Edge clamping can push a sign directly into its neighbor. It more than doubled the number of spatial positions, yet it switched formats more often. **Count transitions as well as successful fits.** The 32 px budget is a test setting for these labels. It is adjustable.

| Field and inclusive range | Positions | Strict list | 32 px box list | 32 px oval list | Switches, strict → oval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Horizontal radius 10–45% | 180 | 123 | 80 | 80 | 10 → 7 |
| Vertical radius 12–68% | 285 | 253 | 165 | 147 | 10 → 10 |
| Horizontal center 20–80% | 305 | 278 | 232 | 232 | 10 → 10 |
| Artwork width 12–75% | 320 | 139 | 107 | 81 | 5 → 5 |
| Start angle −180° to 180° | 1,805 | 1,398 | 0 | 0 | 52 → 0 |

Rotation is 62% of the sample. Across the remaining 1,090 positions, the number of switches fell only from 35 to 32. No claim about ordinary user behavior follows from a uniform sweep of extreme settings. This is why changing the editing contract matters more than choosing a bigger correction limit.

### How far did one link jump?

For each neighboring pair of successful spatial fits, measure the largest link-center displacement. Count the pair once if any link moves more than 12 px. That cutoff is a diagnostic chosen above the largest normal one-tick horizontal motion of about 8.7 px here. It is not a perceptual standard. A 32 px correction budget limits the distance from the ideal point at each tick. Consecutive ticks may choose different directions around a corner.

| Protected artwork, 32 px limit | Reachable pairs | Pairs over 12 px | Peak step | Peak during rotation |
| --- | ---: | ---: | ---: | ---: |
| Rectangle | 2,286 | 104 | 39.4 px | 39.4 px |
| Oval | 2,330 | 3 | 20.1 px | 5.8 px |

Both methods completed all 1,800 adjacent rotation steps. All 104 large rectangular jumps happened there. With the oval, the three remaining large steps all occurred when resizing the picture. In the oval case a sign can enter the picture’s corners. Protect a rectangular illustration all the way to its corners unless the artist explicitly opts in.

### Can the small layout keep its character?

In a separate experiment the script ran all four lab scenes at 20 widths from 320 to 472 px, in 8 px steps. Without a phone layout, the default 480 px threshold intentionally used a list in all 80 cases. Adding a phone variant gives the art its own place above two columns of signs. It retains the labels, content order, image and palette. The geometry and wrapping controls belong to each layout.

| First label in each scene | List views with normal sign styling | List views with early wrapping |
| --- | ---: | ---: |
| Explore more | 7 of 80 | 0 of 80 |
| Explore the entire collection | 57 of 80 | 0 of 80 |

Early wrapping limits a sign to the smaller of 240 px or 42% of its canvas and trims horizontal padding from 21 to 12 px on each side. Text stays at 20 px. The experiment changes both width and padding together. It cannot assign the improvement to one of those changes alone. The original labels also fit all 80 cases with early wrapping enabled. These are English samples with four to six links. A long translated menu or twelve destinations may still need the list. The script also checks the final visitor rectangles for link overlap and horizontal label overflow.

One more test alternated fourteen widths around a 520 px threshold. A direct comparison changed format nine times. Requiring another 24 px to return from the small layout changed it three times. This synthetic trace tests width changes alone. The lab applies this return buffer at the chosen threshold and still falls back immediately when a link cannot fit.

## What to bring into Playroom

1. **Separate the draft from the visitor decision first.** Keep a fixed editing surface. Report the exact conflicting items. Offer See fix, Fit links and one-step Undo. Leave the ordinary ordered links usable until the measured visitor layout succeeds.
2. **Support a path plus exceptions.** Ring, arc, side rails and a cubic cover the four studies. Free placement, offsets, pins, rotation, selectable spacing and shape-aware protected regions let an illustrator break symmetry. Associate positions with stable link IDs in a production API. Keep real destination elements in reading order.
3. **Author one optional small layout.** Share content and theme. Let each layout set its own picture placement, wrapping, path and exceptions. Offer an explicit container threshold and return buffer. A visitor without enough space still gets a usable list.
4. **Keep Playroom’s tokens and Tailwind utilities in charge of appearance.** The lab uses Playroom palettes, fonts and raised buttons. A production component can put the artboard inside a normal Tailwind grid or flex region. A geometry helper should supply positions, rotations and diagnostics. The theme should own padding, colors, focus indicators and type.
5. **Test the next layer before expanding the API.** Try multiple protected zones on a face and a separate dial, two paths sharing one menu, and a manually authored narrow layout for a long translated list. Measure movement, reachable links and correction distance. Include designers trying to land a label on an illustration and visitors trying to find it again.

### How the prototype works

- [Geometry](geometry.js) plots the path, applies percentage offsets and pins, and inspects measured, rotated label bounds. A protected oval tests the closest point of the clearance-expanded label against the ellipse. A protected rectangle uses ordinary box separation.
- For a conflict, the search tries nearby canvas and obstacle boundaries, plus candidate points around the oval. Pins, the art and initially valid links stay fixed. Conflicting links get turns in source order. The closest valid candidate within the per-link budget wins. A final check prevents applying partial repairs. A different order could find a fit that this search missed.
- [The editor](lab.js) keeps edits in memory. Drag a sign, use the reading-order buttons and numeric controls, or use arrows with Shift for a larger step. The four trail handles have a selector and coordinate fields. Turn on 1∶1 for small screens. Open and save a JSON draft to keep a design, including any uploaded raster artwork.
- **Visitor preview** uses buttons that display destinations so trying one keeps the editor open. This is a research tool with a draft format. It does not export production HTML or change the npm package. Use your own illustrations for reuse. A draft containing a local image includes a copy of its data.

### Access and testing

Use [W3C’s dragging guidance](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) to check that each motion has a click or tap alternative. Check [focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order) after rearranging signs and [reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow) when the available space shrinks. [Target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) needs checking at the actual display scale. The scaled-down authoring view can make targets tiny. The separate selector, fields and 1∶1 mode matter. Production validation should include touch hardware, large text, screen readers and real navigation. Automated checks alone cannot establish usability.

From the repository root with the project dependencies and Playwright browsers installed, repeat the checks and capture a fresh data set.

```sh
node test/layout-lab.cjs
node test/layout-lab.cjs --webkit
node test/layout-lab.cjs --firefox
node test/layout-lab.cjs --measure > layout-results.json
```

Compare with the [recorded run](results.json). Exact distances can vary with fonts, platform and browser version. `fail` and `flips` follow the order of `policies`. `motion` and `oval` describe the two 32 px tests. `phones` lists widths requiring a list. `jitter` records the separate threshold trace.
