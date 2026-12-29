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

- The oak, supporting timbers and suburban house stay put. Each of the six rooms has its own clipped interior and shutter inside a 900 × 750 SVG drawing.
- The six room regions use Playroom's connected layout. A separate index works with the same selection state. The inked numbers are the visible markers for much larger hit areas.
- In Exterior, selecting a room opens just that room. Cutaway opens all six in order. Select the active room again or use Escape to clear the selection. The directory stays available at narrow widths, with vertical scrolling when needed.
- The two Enter links share an ordinary page address. The drawing holds its pose and zooms toward the selected hatch as one layer. The shutters stay closed until the next page is ready to open them. Press Escape during the trip to keep the same room selected. If the page takes more than three seconds to load, a Cancel trip button appears. With motion off or session storage blocked, both links go straight to the room. Browser Back restores your previous location. The Treehouse link takes you back to the current room on the map.
- Motion follows the system preference until you change the switch. The optional sound control plays locally generated mechanical clicks. It starts off. The two switches use session storage when available.
- The five saved choices live in browser storage. Opening files directly or blocking storage makes links carry a copy in the URL fragment. Use an invented name. The Next button skips rooms already on file. The same vector drawings appear in the rooms and the exported file.

## Which parts come from Playroom?

This example targets the public files in `playroom-theme@0.17.0`. The example folder sits two levels below the shared `dist/` and `fonts/` directories. Keep those two directories side by side. All eight documents import `playroom.css`, `world.css`, `stage.css`, `elements.css` and `elements.js`. The tree adds `composition.css` and `connected.css`. The same markup works with the matching files from npm or with the repository build.

| Look here | Playroom supplies | Sector V supplies |
| --- | --- | --- |
| [Map](index.html#pins) and [shared palette](sector.css) | The sidebar arrangement in `pr-world`, the stage, window, flow and control states | Palette, lettering, status text, panel scale and the switch to a denser room list on short screens |
| [Room selection](plans.js) | Two `pr-picker` controllers and six `pr-connected` control regions | Target coordinates, synchronization between the two inputs, repeated activation, Escape and history |
| [Enter link](plans.js) | Resolved control centers, widths and heights, plus placement via `pr-composition` and `pr-anchor` | The vertical offset that keeps the link clear of each hatch |
| [Workshop](workshop.html) and [desk logic](station.js) | Theater layout, responsive `pr-sidebar`, laboratory stage, readout, wrapping `pr-sequence` controllers and caption updates | The tools, motors, pictures and meaning of each choice |
| [Basement](base.html) | Progress, list rows, buttons, the window and the export control group | The five choices, print layout and SVG export |

The original map already used connected controls. The original desks already used sequences. The rebuild replaces the local page grids and component styling, gives the two selectors to Playroom, and consumes the connected layout report directly. Classes on the structural elements provide styling before upgrade. Native buttons, links and labels preserve their semantics.

## Try a dependency check

Run `npm run test:after-school` at the repository root after installing Playwright's engines. [The Sector V checks](../../test/sector-v.mjs) inspect all eight pages at six viewport sizes and exercise room selection, both workshop dials and field-file completion. The Chromium test blocks one package asset per load of the tree and workshop. Removing `world.css` drops the page grid. Removing `playroom.css` drops the room collection, desk layout and button faces. Omitting `elements.js` leaves a readable directory or paper activity. The [separate transition test](../../test/treehouse.mjs) covers cancellation, delayed navigation and Back.

## Limits observed in this example

- The world switches at 42rem. The room collection still needs its own narrower sizing and a reserved area for the Enter action to keep the picture steady. Very short or narrow screens scroll.
- A numbered target and its text button live in separate components. The site coordinates picker indexes, layer keys, repeated presses and the selected room in the URL. Presentation mode keeps the artwork aligned. The text directory provides an alternative route.
- The camera, shutter coverage during a slow page change, focus restoration through native history, motion and sound preferences and door movement remain local. See [trip handling](transit.js), [shutter drawing](transit.css) and [illustration rules](field.css).
- These tests cover this site and the package it imports. They do not measure a first-time developer's learning curve or real phone and screen reader behavior.
