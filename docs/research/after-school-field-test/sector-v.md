# Sector V · A map and six rooms

[Open the tree](../../../after-school/sector-v/index.html) · [Walkthrough](../../../after-school/sector-v/NOTES.md) · [Browser checks](../../../test/sector-v.mjs) · [All six reviews](README.md)

**My verdict** — I would build the desks with Playroom again. The hardest part was keeping one room selected across the picture, the directory, the open shutters and the URL. Each component worked in isolation. I had to make them agree.

## What changed

The published example already had Connected controls and sequences. I give the rebuild credit for replacing the outer grids, room layouts, form and control styling and the two selectors. It also uses the coordinates that Playroom resolves for the picture.

| Across eight pages | v0.17.0 example | Rebuild | Difference |
| --- | ---: | ---: | ---: |
| Local CSS bytes | 37,008 | 12,207 | −24,801 |
| Local JavaScript bytes | 42,812 | 43,898 | +1,086 |
| HTML bytes | 50,828 | 60,690 | +9,862 |

These are source file sizes with no compression. Repeated markup and illustrations count. The package files are excluded. The CSS saving is real. There was no equivalent scripting saving. More markup buys explicit regions and a usable plain document. The number of distinct `--pr-*` property names used in the local styles went from 2 to 51. That measures how the palette and sizing are specified, not whether they are good.

The [map](../../../after-school/sector-v/index.html) uses a sidebar world. The [workshop](../../../after-school/sector-v/workshop.html) uses a theater, sidebar and stage with two sequences. Both keep real links, buttons and labels. The [basement](../../../after-school/sector-v/base.html) uses progress and list rows. The palette and local materials are in [sector.css](../../../after-school/sector-v/sector.css).

```html
<pr-world class="pr-world" data-arrangement="sidebar">
  <header data-region="masthead" class="pr-stack text-center">
```

I checked the dependency in Chromium by loading a fresh copy with one file blocked at a time. Removing `world.css` lost the outer grid. Removing `stage.css` lost the frame. Removing `playroom.css` lost the directory layout, desk layout and button faces. Without `elements.js` the pickers, hotspots and dials did not mount. The plain directory and paper activities remained.

## Where I had to work around the package

### 1. The same room has several representations

[Worlds directory](../../../src/showtime/world.mjs#L528) looks for direct `.pr-anchor[data-key]` children. Connected rendered six nested `.pr-hit[data-key]` controls and zero matching direct anchors. Connected can switch to a directory on its own. Here I needed a persistent, simultaneous text menu, including while viewing all six interiors. I used presentation mode, a second picker and [local coordination](../../../after-school/sector-v/plans.js#L74).

```js
const layout = board.controller;
if (layout && layout.report.selected !== selected) layout.select(selected);
menu.controller?.(rooms.findIndex(room => room.key === selected));
```

This is the work I most want to delete. The site also pairs focus and hover, handles a second press, clears with Escape, distinguishes an open shutter from a selected room and restores a URL. Give both views the same stable key. Allow a text list to stay present. Leave the decision to open one hatch or all six to the author.

**Test** — reorder the menu, focus room 2, shrink the viewport, press Escape, return from a room using Back and check that focus and selection still point at the right destination without searching an array for an index.

### 2. Keeping an action near its target takes custom math

The [Enter link](../../../after-school/sector-v/plans.js#L124) follows the resolved center. That saved me from copying six sets of coordinates. I still have to read the layer height, offset by 32% for the basement or 37% elsewhere, convert to board percentages and write `--pr-x` and `--pr-y`. A selected-layer attachment with an authored offset, edge constraints and a fallback to the directory would make that reusable. Test with the basement near the edge, a longer translated label and keyboard focus on Enter.

### 3. Fit is a choice between space and target size

[Five media-query groups](../../../after-school/sector-v/field.css#L74) tune the room collection and labels around the 42rem world switch. The menu reserves room for status and Enter so the tree stays steady. My WebKit overflow came from overriding clipping with `overflow: visible`. Removing that override fixed it. This was my mistake.

In a separate Chromium experiment I measured the closed map before fitting. All six directory buttons were at least 47px high. These were single viewport observations, not a general promise about screen fit.

| Viewport | Extra vertical scroll |
| --- | ---: |
| 320 × 568 | 211px |
| 390 × 844 | 0 |
| 568 × 320 | 465px |
| 671 × 700 | 85px |
| 672 × 700 | 83px |
| 768 × 1024 | 0 |
| 844 × 390 | 376px |
| 1024 × 768 | 0 |
| 1280 × 800 | 0 |

I also tried [fitScreen](../../../src/showtime/screen.mjs) in memory. At 320 × 568, ordinary scaling reduced a 26px link to about 19px. The smart fitter with `minTarget: 44` and `flexible: false` correctly declined to shrink it. The limiting link was my After School chip. Raising its height to 44px made the four roomy cases fit. Short screens still needed flow. I kept scrolling in the site. Layout Lab could name the limiting element, show its projected size and preview compact, docked and scrolling arrangements before an author adds another breakpoint.

### 4. A page crossing is still a small state machine

[transit.js](../../../after-school/sector-v/transit.js) and [transit.css](../../../after-school/sector-v/transit.css) are 11,092 bytes together, including the custom effect. The wood, shutter, sound and camera direction belong here. The repeatable part is waiting for the destination, cancelling with Escape, revealing a way out after three seconds, clearing stale state on Back and respecting reduced motion and unavailable storage. Route helpers and static placeholders do not manage that full cross-document handoff. Start with an opt-in bridge between ordinary links and the destination. Prove it can recover from a delayed page and an interrupted return before adding more visual effects.

## Keep local and verify again

The oak, artwork, inventory rules, mission state and SVG export are legitimate site code. More surface presets or sound hooks might help later. I would prioritize the shared state, responsive decisions and handoff tests first.

The treehouse pass exercised eight pages at six sizes in Chromium, Firefox and WebKit, plus all nine gadget combinations, URL handoff with storage blocked and exported SVG content. [Transition checks](../../../test/treehouse.mjs) cover interruption and return. These were automated desktop browser runs. A real phone and a human screen-reader pass remain open.
