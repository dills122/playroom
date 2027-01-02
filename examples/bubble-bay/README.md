# Bubble Bay

Build a sea chart with Playroom Connected, Astro and four dive notes. Start with Node 24 and npm. Unzip the project and run `npm ci` and `npx astro dev` in the folder containing this file. Open the address Astro prints.

- [The page](src/pages/index.astro) loads Playroom, uses `bindScene` to connect the slider and progress to the map and opens the notes through Worlds.
- [The project](src/map.js) places the submarine, four buttons and their cables. Change the first Reef coordinate in the wide frame and save. Try turning the Current dial. The hose follows the button.
- [The drawing kit](src/art.js) supplies SVG fragments. Keep the keys when changing artwork or adjust the matching entries in the drawing kit.

## Test the chart at different sizes

Shorten the window, then switch to portrait. The chart uses `fitScreen(document.body, { smart: true, maxScale: 1 })` after the map is ready. Playroom fits the page while the smallest target stays at least 44 CSS pixels across. Below the limit the page scrolls. Changing the size of a porthole with `map.controller.update(project)` automatically rechecks that limit, even when the map itself stays the same size.

## Bonus chapter · Pip’s crew log

Open **Pip’s crew log** from the main chart or go to `/crew/`. Choose Cave on the map, turn the page to Reef, press Escape, then choose Reef in the stamp book. You should have two stamps.

[The crew chart](src/crew.js) copies the two layouts and calls `sceneActions(chart)` to get the stamp book links from the map. [The crew page](src/pages/crew.astro) connects the portholes and the text buttons to the same `worlds` callback. For Cave, the destination `Reef` names the window, the key `Cave` chooses the note and the discovery `anglerfish` picks the stamp. Two other portholes have their own windows. The plain reading list stays available when scripts are off.

## Build and edit

Run `npx astro build` and `npx astro preview` to test the production output. The six-step guide also includes a portable JSON project for the [Layout Lab editor](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html). Choose Astro ZIP in the editor to try a standalone site with your edits. Keep the Playroom archive beside the downloaded project’s `package.json`.

To create a fresh Lab file after editing the project, run this command in the project folder.

```sh
node --input-type=module -e "import { project } from './src/map.js'; console.log(JSON.stringify(project))" > bubble-bay.json
```
