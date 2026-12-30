# Three sites with Playroom 0.23

What happens when four controls share one window? A control needs a stable name, the window has a destination ID, and a stamp belongs to an item. [Journeys in Layout Lab 6.4](../../lab64.md) shows where those names agree and where they differ.

## What changed in the patch

An edited Bubble Bay drawing exposed two problems in 0.22.0. A visit to Cave could mark both Cave and Reef if they shared a dialog. A wide sign left unlinked could still open the tall layout’s window in the Astro export. [The replay](../../../test/scene-parity.mjs) reproduces the same keyboard journey across the editor and downloads. Version 0.22.1 fixes both cases. Existing hand-written maps without a destinations list keep their key-based routes.

## Try the same destination from different places

| Site | How to test it | What the site owns |
| --- | --- | --- |
| [Moon Mail](../../../starters/moon-mail/preview/index.html) | Open Pip’s letter, press Escape, then open Nova’s. Each reader takes the active subject as its accessible name. Disable scripts and all three letters still expand in place. | [Letter text and Read labels](../../../examples/moon-mail/src/pages/index.astro). The [dialog binding](../../dialogs.md) moves the content, restores its label and returns focus. |
| [Bubble Bay Crew Log](../../../starters/bubble-bay/preview/crew/index.html) | Choose Cave on the map, turn the page to Reef, close the window, then reopen Cave from the stamp book. The count stays at two. Try the same route at phone width. | [The chart](../../../examples/bubble-bay/src/crew.js) gives Cave its own anglerfish stamp in the Reef window. [The page](../../../examples/bubble-bay/src/pages/crew.astro) chooses the story and focuses the heading. [The original map](../../../examples/bubble-bay/src/pages/index.astro) stays small enough for the first lesson. |
| [Lady International](../../../adventures/lady-international/index.html) | Open a file from the office, turn to the next file, then reopen that city from the case map. Check the title, report, film and file count. Try stills and reduced motion. | [One activation callback](../../../adventures/lady-international/office.js) handles the picture, button list, archive and Next. The office keeps its own movie timing, story and reports. |

The reusable part is [the sign and discovery logic](../../../src/showtime/scene-actions.mjs). [Worlds](../../interactive-worlds.md) reports a successful activation. [The scene binding](../../scene-links.md) connects a drawing to a world. A single letter needs only a dialog binding. The site chooses what the content means.

## What it cost

| Page | Author JS lines, 0.22.1 → 0.23.0 | Minified author JS | Gzip JS delivered |
| --- | ---: | ---: | ---: |
| Moon Mail | 4 → 8 | 117 → 207 B | 4,385 → 4,628 B |
| Bubble Bay main page | 11 → 11 | 348 → 348 B | 21,477 → 22,299 B |
| Lady International | 216 → 227 | 6,782 → 6,967 B | 81,594 → 82,151 B |
| **Three original pages** | **231 → 246** | **7,247 → 7,522 B** | **107,456 → 109,078 B** |
| New Crew Log page | 37 | 1,109 B | 22,620 B |

The original pages gained 15 nonblank lines and 1,622 compressed bytes between them. Some extra code buys read receipts, case navigation and media fallback. Bubble Bay’s first lesson gets the updated library with the same amount of author JavaScript. The new chapter is measured separately, including its chart adapter. No CSS savings are claimed.

Run `node scripts/measure-starters.mjs v0.22.0 6191d9f --crew` in a checkout with the patch commit available. The [script](../../../scripts/measure-starters.mjs) counts nonblank script lines, including comments, and minifies them with esbuild. It follows the generated pages’ local script imports and adds gzip sizes once per file per page. The numbers exclude markup, styles, drawing data authored for the base map, media and build dependencies from author code. Delivered JavaScript includes bundled drawing data, Playroom and any embedded assets. Cross-page cache savings are excluded.

## Check a real download

Use Node 24 and a checkout with dependencies installed. Serve the editor over HTTP so the Astro download can include the same local package as both tutorials.

```sh
npm run test:connections
npm run test:lab64
npm run test:scene-parity -- --rebuild
npm run test:lab63 -- --rebuild
npm run test:moon-mail
npm run test:bubble-bay -- --rebuild
node test/lady23.mjs
node test/starter-archive.mjs
```

The in-editor checks exercise temporary preview and offline players and compare Astro source and data. They never open external links. The Node replay also installs and compiles the actual Astro ZIP. The [archive test](../../../test/starter-archive.mjs) checks both tutorial packages and rebuilds the office bundle against an isolated install. Browser automation covers keyboard behavior, layout changes and fallback content. Screen reader announcements and physical touch behavior need a person with the device.
