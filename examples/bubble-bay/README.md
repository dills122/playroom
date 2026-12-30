# Bubble Bay

Build a sea chart with Playroom Connected, Astro and four dive notes. Start with Node 24 and npm. Unzip the project and run `npm ci` and `npx astro dev` in the folder containing this file. Open the address Astro prints.

- [The page](src/pages/index.astro) loads Playroom, uses `bindScene` to connect the slider and progress to the map and opens the notes through Worlds.
- [The project](src/map.js) places the submarine, four buttons and their cables. Change the first Reef coordinate in the wide frame and save. Try turning the Current dial. The hose follows the button.
- [The drawing kit](src/art.js) supplies SVG fragments. Keep the keys when changing artwork or adjust the matching entries in the drawing kit.

Run `npx astro build` and `npx astro preview` to test the production output. The six-step guide also includes a portable JSON project for the [Layout Lab editor](https://dills122.github.io/playroom/docs/research/layout-lab/connected.html). Choose Astro ZIP in the editor to try a standalone site with your edits. Keep the Playroom archive beside the downloaded project’s `package.json`.

To create a fresh Lab file after editing the project, run this command in the project folder.

```sh
node --input-type=module -e "import { project } from './src/map.js'; console.log(JSON.stringify(project))" > bubble-bay.json
```
