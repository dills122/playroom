# After School!

[Open the album](https://dills122.github.io/playroom/after-school/) · [Preview all six](https://dills122.github.io/playroom/gallery/#?collection=After+School) · [Full gallery](https://dills122.github.io/playroom/gallery/)

These six fan sites explore a design idea from the early 2000s. A room, a TV or a row of portraits can be the main menu. Follow one of the paths below and use the browser’s Back button to revisit an earlier page. The 196 pages include printable projects, stories, schedules and three cases to solve.

| Site | Pages | A route to try | How the site works |
| --- | ---: | --- | --- |
| [Sector V Treehouse](https://dills122.github.io/playroom/after-school/sector-v/) | 8 | Open room 2, choose Lunch Rush, then assemble a printable mission file in the basement. | [Cutaway, controls and transitions](sector-v/NOTES.md) |
| [Barbie’s Bedroom](https://dills122.github.io/playroom/after-school/barbie/) | 12 | Pick June 12 on the calendar. Take the outfit colors from the closet into a paper pocket. | [Picture controls, dialogs and print](barbie/NOTES.md) |
| [Kids’ WB! Saturday TV](https://dills122.github.io/playroom/after-school/kids-wb/) | 32 | Select Boo Crew. Follow the 9 AM schedule entry to the episode and comic. | [Composition and TV controls](kids-wb/NOTES.md) |
| [Nick.com](https://dills122.github.io/playroom/after-school/nick/) | 52 | Find Fin, try the arcade and save a show to myNick. | [Catalog and favorites](nick/NOTES.md) |
| [Playhouse Disney](https://dills122.github.io/playroom/after-school/playhouse/) | 58 | Switch to nighttime, pick Bear’s house, read a story and make a starry window. | [Scene, storybook and pager](playhouse/NOTES.md) |
| [FFFBI Headquarters](https://dills122.github.io/playroom/after-school/fffbi/) | 34 | Pick the third F. Follow Flo’s report to the chalk marks and solve the Ghost Train case. | [Illustrated links and document layout](fffbi/NOTES.md) |

## Web Components in practice

| Site | Where the behavior lives | What to test |
| --- | --- | --- |
| Sector V | `pr-connected`, `pr-picker` and `pr-sequence` | Open a room, cancel entry with Escape and try again. Go Back from the next page. |
| Bedroom | `pr-connected`, Worlds, `pr-picker`, `pr-grid` and `pr-sequence` | Focus the diary and go from 314 to 313 px. The matching text link takes focus. |
| Saturday TV | `pr-direction`, `pr-picker` and `pr-sequence` | Wrap around the channels. Visit next week’s schedule, go Back twice and choose a program. |
| Nick | `pr-catalog`, `pr-favorite`, `pr-dialog` and `pr-sequence` | Save Fin on the show page. Remove it in myNick in a second tab. |
| Valley | `pr-composition`, `pr-guide`, `pr-picker` and `pr-sequence` | Turn day into night. Read four pages of the story and open the printable activity. |
| Bureau | `pr-composition`, `pr-dialog`, `pr-tabs` and `pr-sequence` | Change memos, close a report with Escape and follow the chalk to the solution. |

Use [Compare targets](../docs/research/layout-lab/targets.html) to check two views side by side. [Choose a map](../docs/choosing-a-map.md) explains how to position one door six ways. [Moonlight Post](../starters/doorway/index.html) is the smaller version to copy.

Run `npm run test:after-school` from the repository root after building Playroom and installing the three Playwright browsers. The Chromium crawl checks registration on every page, then verifies that plain links reach all pages from the six entrances with scripts off. The interactive routes, starter and paired views run in all three engines.

## Build a site like these

For an image with destinations, start with a [scene](https://dills122.github.io/playroom/docs/components/#scene) and ordinary links. Use a [composition](https://dills122.github.io/playroom/docs/components/#composition) when several drawings form the navigation. The Valley and the Bureau show both approaches. Open **How it’s built** in the gallery for the components used throughout each site.

The [treehouse sketch](https://dills122.github.io/playroom/after-school/sector-v-sketch/) lets you compare an early plan with the finished drawing. Try [Layout Lab](https://dills122.github.io/playroom/docs/research/layout-lab/) to place your own controls.

## Test the npm package

[The 0.18 reports](../docs/research/after-school-018/README.md) compare the current sites with [the first six rebuilds](../docs/research/after-school-field-test/README.md). Check which features moved into Playroom, which still needed site code and the cost of the optional bundles. Run `npm run build` and `npm run test:after-school -- --npm` at the repository root to pack and install the local version in an [isolated consumer](../test/after-school-consumer/README.md).

## Running locally

Keep this directory alongside the repository’s `dist/` and `fonts/`. Open `index.html` here, or run `python3 -m http.server 8000 --bind 127.0.0.1` **from the repository root** and visit [the local album](http://127.0.0.1:8000/after-school/). Use HTTP to test progress across pages. Saves use your browser and can be unavailable in private browsing. Use made-up names in activities.

All six use [Playroom Web Components](../docs/elements/index.html). The bedroom and treehouse share [Connected layouts](../docs/connected.md). [Issue #16](https://github.com/dills122/playroom/issues/16) tracks the findings from the six builds.

These independent studies have no official affiliation with the original brands. Year links in the album open historical references at Web Design Museum. Use your own illustrations and branding when adapting a site. See [artwork terms](../ASSETS.md).
