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
- In Exterior, selecting a room opens just that room. Cutaway opens all six in order. Select the active room again or use Escape to clear the selection. At short landscape heights, use the keyboard-operable buttons over the picture.
- The two Enter links share an ordinary page address. The drawing holds its pose and zooms toward the selected hatch as one layer. The shutters stay closed until the next page is ready to open them. Press Escape during the trip to keep the same room selected. If the page takes more than three seconds to load, a Cancel trip button appears. With motion off or session storage blocked, both links go straight to the room. Browser Back restores your previous location. The Treehouse link takes you back to the current room on the map.
- Motion follows the system preference until you change the switch. The optional sound control plays locally generated mechanical clicks. It starts off. The two switches use session storage when available.
- The five saved choices live in browser storage. Opening files directly or blocking storage makes links carry a copy in the URL fragment. Use an invented name. The Next button skips rooms already on file. The same vector drawings appear in the rooms and the exported file.

## Web Components in v0.17

Keep the shared `dist/` and `fonts/` folders alongside `after-school/`. All eight pages load the theme, `elements.css` and `elements.js`. The map also needs `connected.css`. The interior pages use `stage.css`.

- [plans.js](plans.js) assigns one 900 × 750 project to `pr-connected.options`. The exterior and cutaway share the same six controls. The index calls `board.controller.select()` when the selection changes. Picture activation already selects the target. Decorating a control adds its numbered marker once, then updates its color from the current layer.
- [station.js](station.js) binds a wrapping `pr-sequence` to the native arrow buttons on each desk. The workshop has separate sequences for tool and motor. Restoring a page initializes each dial without replaying the click or entrance. `pr-cluster` groups the heading with the field file link. `pr-button` keeps save and print actions on real buttons.
- Presentation mode keeps the overlay aligned with the hatches. It leaves small-target handling to the site. The room index is the second way in when space permits. At short landscape heights the drawing remains the only way in, so check target sizes before borrowing this layout. The camera, shutters and cancel behavior depend on this drawing and its native page links.

The Web Component pass opened all eight pages at 1250, 375 and 320 CSS pixels in Chromium, Firefox and WebKit. It covered repeated room activation, Escape during departure, Back from a briefing, both workshop dials, completing the field file and direct navigation with storage blocked. Without scripts, the directory links straight to all six rooms and a briefing. Each room offers a short paper activity and a link to the next stop. The paper route remains usable if element registration fails.
