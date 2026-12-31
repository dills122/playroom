# Six sites on Playroom 0.24

The biggest gain is that a site can let Playroom handle a resize, then use the same activation callback from a picture or a directory. Five examples shed code. The Treehouse adds a keyboard shortcut and returns focus to the exact button that started the visit.

[Try Rehearsal](../layout-lab/connected.html#cloud-nine) · [Recording guide](../../lab65.md) · [Responsive boards](../../direction-024.md) · [Activation context](../../connected.md#follow-a-press) · [Gallery](../../../gallery/index.html)

## Try the six migrations

| Example and source | What changed | Try this | Authored JS, bytes |
| --- | --- | --- | ---: |
| [Maplewood Elementary](../../../adventures/maplewood/index.html) | Pass `Playroom.react` directly to `question()`. The scrolling dialog gets an inward pulse. | Choose an incorrect answer and then the correct one in a small window. Check the right edge and the scroll position. | 2,217 → 2,074 |
| [The Treetop Clubhouse](../../../adventures/treetop/index.html) | The board handles its own resize. | Shrink the window through the switch to the directory, then widen it. | 3,568 → 3,489 |
| [Sonar Station 99](../../../adventures/sonar/index.html) | The outer layout and inner dial update in nesting order. Both resize listeners are gone. | Turn the dial, rotate, then keep tuning. | 3,146 → 2,986 |
| [Planetarium Plaza](../../../worlds/plaza/index.html) · [JS](../../../worlds/plaza/plaza.js) | Use `tallWhen` for the 9:10 layout and pass the actual opener to Worlds. | Visit a planet and return to the map at a different aspect ratio. | 8,149 → 7,946 |
| [The Curious Cabinet](../../../worlds/cabinet/index.html) · [JS](../../../worlds/cabinet/cabinet.js) | Connected observes the portrait query and supplies the button to scene interactions. | Pick an object, visit a room, then return to portrait. | 3,075 → 2,866 |
| [Sector V Treehouse](../../../after-school/sector-v/index.html) · [JS](../../../after-school/sector-v/plans.js) | The Web Component supplies the method, source and opener. An Enter press moves to the entry link. Escape returns to the original pin or directory button. | Try the same hatch from the drawing and from the list. Check the fallback link when the label has no room. | 6,100 → 6,560 |

The six changed scripts total **26,255 → 25,921 bytes**, a reduction of 334 bytes (1.3%). The first five save 794 bytes and the Treehouse adds 460. Their custom CSS is unchanged. These counts use uncompressed UTF-8 source from 0.23.1 and 0.24.0. For the first three, count inline script bodies. For the others, count the linked JS files. Exclude art, generated bundles and untouched pages.

## What the wider migration taught us

Across 24 pages, including Treetop and Sonar, removing 25 manual resize listeners saved 1,875 source bytes. This overlaps the table above. In WebKit the original 0.23 pages with the workarounds passed 120 rotations. Removing those listeners while still running 0.23.0 exposed 107 late position changes and 40 overflows across 14 pages, the largest 399 pixels. With 0.24 and the listeners removed, all 360 rotations passed across Chromium, Firefox and WebKit. The [rotation test](../../../test/responsive24.mjs) compares the first frame to later frames and checks for horizontal overflow.

Keep a controller for edits and cleanup. A plain resize no longer needs a page listener. Use `debug: true` in development or a callback for a custom inspector. Application code still decides what happens after a press and how navigation works.

## Cost of the shared behavior

Gzip sizes below use independent streams from Node’s `gzipSync`. The complete elements bundle already includes these helpers. Adding every row would double count them.

| Deliverable | 0.23.1 | 0.24.0 | Change |
| --- | ---: | ---: | ---: |
| Main CSS | 12,559 | 12,559 | 0 |
| Reactions CSS | 501 | 565 | +64 |
| Core JS helper | 1,177 | 1,404 | +227 |
| Direction JS + CSS | 14,632 | 15,759 | +1,127 |
| Connected JS + CSS | 13,676 | 14,502 | +826 |
| All Web Components | 42,819 | 44,698 | +1,879 |
| Treehouse registrations | 15,524 | 16,515 | +991 |

The shared resize lifecycle, diagnostics, activation context and containment increased the size of the optional scripts. The size tests allow 15.75 KiB for Direction, 14.5 KiB for Connected, 44 KiB for all elements, 16.25 KiB for the Treehouse registration bundle, 14,500 bytes for a single `defineConnected` import and 1,450 bytes for the core helper. The base CSS and other budgets are unchanged.

## Verification

- The [gallery audit](../../../test/gallery-upgrade.mjs) installed the local archive, checked three starter ZIPs, and visited 69 gallery entries and their surrounding pages. All 318 pages passed at 1366×768, 375×740, 740×375 and 320×568 in Chromium, Firefox and WebKit. That is **3,816 checks** for 0.24.0, with no recorded page errors, failing local responses, missing titles, blank pages or horizontal overflow over one pixel.
- On top of that sweep, Chromium opened all 46 declared [fragment routes](../../../playroom.routes.json). The [browser check](../../../test/gallery-routes.mjs) verifies the resulting destination. The [static checker](../../checking-examples.md) handles literal links and missing files.
- [Maplewood](../../../test/maplewood-motion.mjs) samples 41 positions per animation, including both feedback types. The [Treehouse](../../../test/sector-v.mjs) checks keyboard entry, Escape, placement fallback, pointer and programmatic selection. [Frame comparisons](../../../test/treehouse-frames20.mjs) inspect the door handoff.
- [Rehearsal](../../../test/lab65.mjs) checks recording, replay, slow motion, rotation and a deliberately missing mobile control. [Rapid inputs](../../../test/lab65-timing.mjs) cover focus return and discovery identity. [Saved visits](../../../test/lab65-saved.mjs) cover editing and restoring drafts. Run `node test/lab65-export.mjs --rebuild` to exercise the [downloaded tests](../../../test/lab65-export.mjs) on both offline HTML and the compiled Astro projects.

The gallery sweep checks page loading and layout. Detailed interactions have separate tests. Phone sizes are simulated. Hardware and screen-reader testing remain separate. Public dependency controls stay on the published 0.23.0 version until these candidates are released. [Reproduce the checks](../../gallery-and-development.md#check-the-gallery-before-a-release).
