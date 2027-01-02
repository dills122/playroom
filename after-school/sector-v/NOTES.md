# Sector V Treehouse

This unofficial Codename Kids Next Door fan site imagines a 2004 treehouse tour. The [2004 Cartoon Network microsite](https://www.webdesignmuseum.org/uploaded/fullscreen-others/2004/cartoon-network-2004-02.png) inspired the project. The description of the [Sector V treehouse](https://evbn.org/sector-v-treehouse-1678028117/) suggested a ship, a shuttle and a neighborhood house for the silhouette. The artwork, room plans and missions are original interpretations.

Start at [the treehouse](index.html). Open room 2 and choose **Enter** to fly through the hatch into the command center. Use the arrows to find a mission and open its full briefing. The [original drawing](../sector-v-sketch/index.html) is still available for comparison.

## Inside the treehouse

| Room | What to try |
| --- | --- |
| [1. Lookout](lookout.html) | Turn the periscope and mark a meeting spot. |
| [2. Command center](command.html) | Browse [Deep Freeze](briefing.html?op=0), [Lunch Rush](briefing.html?op=1) and [Extra Minute](briefing.html?op=2). Take a mission from the briefing or the command desk. |
| [3. Crew quarters](bunks.html) | Pick a patch and issue an ID with a made-up code name. |
| [4. Hangar](hangar.html) | Compare the three vehicles and assign a ride. |
| [5. Workshop](workshop.html) | Mix three tools with three power sources to build nine different gadgets. |
| [6. Secret basement](base.html) | Edit a choice or fill the remaining slots. Save the illustrated field file as an SVG or print it in landscape. |

## How it works

- The oak, supporting timbers and suburban house stay put. Each room has a fixed opening in the 900 × 750 SVG. Eight moving panels carry the exterior artwork for the six rooms. The same panels stay in place when closed, so there is no extra layer to switch at either end of the motion. Change direction during a sweep to reverse it without a second delay.
- The six room regions use Playroom's connected layout. A separate index works with the same selection state. The inked numbers are the visible markers for much larger hit areas.
- In Exterior, selecting a room opens just that room. Cutaway opens all six in order. Select the active room again or use Escape to clear the selection. The directory stays available at narrow widths, with vertical scrolling when needed.
- The two Enter links share an ordinary page address. The drawing holds its pose and zooms toward the selected hatch as one layer. The shutters stay closed until the next page is ready to open them. Press Escape during the trip to keep the same room selected. The Cancel trip button takes focus immediately and stays available while the page loads. With motion off or session storage blocked, both links go straight to the room. Browser Back restores your previous location. The Treehouse link takes you back to the current room on the map.
- Motion follows the system preference until you change the switch. The optional sound control plays a switch click, one mechanical stop per room and a heavier impact when the travel shutters meet. Interrupted shutters skip their stop. It starts off. The two switches use session storage when available.
- The five saved choices live in browser storage. Opening files directly or blocking storage makes links carry a copy in the URL fragment. Use an invented name. A typed alias stays out of fallback URLs. Without session storage a new page uses the sample agent name. The Next button skips rooms already on file. The same vector drawings appear in the rooms and the exported file.

## The timing of an entry

Each hatch takes 360 ms. During a full sweep, consecutive hatches start 95 ms apart so the last latch lands at 835 ms. Both halves of a split door share one sound cue.

On Enter, Playroom moves the camera for 600 ms. The edges darken first. The whole view is in shadow from 540 ms until the camera lands. Light comes up on closed doors over 160 ms. They stay closed for at least 75 ms so the second metal catch can sound before the document changes. Links between rooms skip the camera and close the shutters directly. The new page waits for the room to be ready and opens the doors over 360 ms.

Use `npm run test:transitions` to check the blackout, closed doors, continuity across the page change and interruptions.

The [Treehouse Bombadil suite](../../test/bombadil/README.md#treehouse) runs with `npm run test:bombadil -- --suite treehouse`. It tries room changes, interrupted motion, rotation, Back and saved missions in different orders. Run `npm run test:bombadil -- --faults --suite treehouse` to verify the checks detect broken behavior.

## Which parts come from Playroom?

This example targets the public files in [the pinned Playroom package](../../test/after-school-consumer/package.json). The example folder sits two levels below the shared `dist/` and `fonts/` directories. Keep those two directories side by side. All eight documents import `playroom.css`, `world.css`, `stage.css`, `elements.css`, `elements.js`, `travel.js` and `progress.js`. The tree adds `composition.css`, `connected.css`, `motion.js` and `placement.js`. The same markup works with the matching files from npm or with the repository build.

| Look here | Playroom supplies | Sector V supplies |
| --- | --- | --- |
| [Map](index.html#pins) and [shared palette](sector.css) | The sidebar arrangement in `pr-world`, the stage, window, flow and control states | Palette, lettering, status text, panel scale and the switch to a denser room list on short screens |
| [Room selection](plans.js) | One view picker and a `pr-connected` picture with a paired directory | Target coordinates, repeated activation, Escape and history |
| [Enter link](plans.js) | [Safe placement](../../docs/connected.md#keep-an-attached-link-reachable) checks the measured control against the drawing | A 30% vertical offset and an alternate location on the lawn |
| [Door movement](plans.js) | [Motion](../../docs/motion.md) owns the sweep, reversal and one stop cue for a split door | SVG leaves, resting transforms and the audio mix |
| [Page changes](transit.js) | [Travel](../../docs/travel.md) handles native links, pending writes, cancellation, focus and arrival | The camera and painted shutters |
| [Workshop](workshop.html) and [desk logic](station.js) | Theater layout, responsive `pr-sidebar`, laboratory stage, readout, wrapping `pr-sequence` controls and caption updates | Redraw the tools and motors on `change`. Run the switch sound, animation and command desk history update on `pr-change`. |
| [Field file](base.html) | A validated field file from `saveSlot` and the same native `progress.pr-progress` on the tree and basement pages, list rows, buttons, the window and the export control group | The five choices, suggested next room, print layout and SVG export |

The [0.19 field report](../../docs/research/after-school-019/README.md) covers the current interaction helpers, the five other site trials and the transfer cost. The [0.18 field report](../../docs/research/after-school-018/sector-v.md) compares both builds. The picture and list share one set of keys. The two workshop dials become interactive together through `Playroom.whenReady`. Native buttons, links and labels preserve their semantics.

## Try a dependency check

Run `npm run test:after-school` at the repository root after installing Playwright's engines. [The Sector V checks](../../test/sector-v.mjs) inspect all eight pages at six viewport sizes and exercise room selection, both workshop dials and field-file completion. The Chromium test blocks one package asset per load of the tree and workshop. Removing `world.css` drops the page grid. Removing `playroom.css` drops the room collection, desk layout and button faces. Omitting `elements.js` leaves a readable directory or paper activity. The [separate transition test](../../test/treehouse.mjs) covers cancellation, delayed navigation and Back.

## Limits observed in this example

- The world switches at 42rem. The room collection still needs its own narrower sizing and a reserved area for the Enter action to keep the picture steady. Very short or narrow screens scroll.
- The site decides what a repeated room press means and keeps the selected room in the URL. Presentation mode keeps the artwork aligned. The text directory provides an alternative route.
- Playroom drives the camera and shutter motion. The site supplies the timing, sound generation, artwork and preferences. See [trip effects](transit.js), [shutter drawing](transit.css) and [illustration rules](field.css).
- These tests cover this site and the package it imports. They do not measure a first-time developer's learning curve or real phone and screen reader behavior.
