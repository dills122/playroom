# Three sites with Playroom 0.22

These rebuilds ask how much work remains after the illustration, palette and story have been chosen. Each site kept its existing art and its own markup. Playroom took over the repeated work of connecting controls, tracking a visit or opening a window.

## Try the changes

| Site | In 0.21.1 | In 0.22.0 | Try it |
| --- | --- | --- | --- |
| [Moon Mail](../../../starters/moon-mail/index.html) | Keep the message inside a native disclosure until the dialog is ready. | [One summary](../../../examples/moon-mail/src/pages/index.astro) opens one copy of the letter. [The binding](../../dialogs.md) moves it into the dialog and returns it when the window closes. | Press Enter on Open letter, then Escape. With scripts disabled the same text opens inline. |
| [Bubble Bay](../../../starters/bubble-bay/index.html) | Initialize Current from the drawing’s saved value. | [A named map](../../../examples/bubble-bay/src/pages/index.astro) owns the slider and progress. [The binding](../../scene-links.md) passes each visit to Worlds. | Open Reef twice and a different stop once. Expect two visits. Export the drawing with Current at 80 and use it in a fresh build. |
| [Lady International](../../../adventures/lady-international/index.html) | Use the picture and menu’s built-in partner highlighting. | [The office](../../../adventures/lady-international/office.js) counts cities independently in one shared dialog. [Sound](../../sound.md) synchronizes the movie and the two mute buttons. | Try the safe, flip chart and phone. Reopen one file from the case map. The count should stay at three. Try reduced motion too. |

[Layout Lab 6.3](../../lab63.md) offers another way in. Open [Cloud Nine](../layout-lab/connected.html#cloud-nine), change Weather from a notice to a window, preview it, then export an Astro ZIP. [Bubble Bay](../layout-lab/connected.html#bubble-bay) uses the project data from the lesson. The editor can compare wide and tall links before you export.

## How much code changed?

| Site | 0.21.0 lines | 0.21.1 lines | 0.22.0 lines | Minified author JS, patch → 0.22 | Gzip JS per page, patch → 0.22 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Moon Mail | 13 | 20 | 4 | 460 → 117 B | 3,621 → 4,385 B |
| Bubble Bay | 25 | 25 | 11 | 681 → 348 B | 20,425 → 21,428 B |
| Lady International | 271 | 265 | 216 | 7,802 → 6,782 B | 80,312 → 81,594 B |
| **Total** | **309** | **310** | **231** | **8,943 → 7,247 B** | **104,358 → 107,407 B** |

The patch added fallback code to Moon Mail. Across the three sites, 0.22 removes **79 nonblank lines (25.5%)** against the patch and **78 (25.2%)** against 0.21.0. The equivalent minified author scripts shrink by **19.0%** against the patch. Each page ships an extra **764 to 1,282 gzip bytes**. The clearest benefit is simpler setup and shared behavior. There is no CSS saving claimed here.

[Reproduce the measurements](../../../scripts/measure-starters.mjs) from the repository root with `node scripts/measure-starters.mjs b5be7fe 55321c5`. It needs both historical commits and a built checkout at 0.22.0. The first argument is the pre-patch revision and the second is the patch. Supply equivalent local refs if your repository uses different commit IDs.

- Author JS includes imports, comments and content data in the two sites’ finished Astro script blocks and Lady International’s `office.js` and `sound.js`. Each module is minified independently with esbuild. This excludes shared library code, CSS, markup, illustrations, unchanged drawing definitions, tutorial scripts and generated files.
- The delivery estimate uses the final HTML script entries and their static JavaScript imports, counted once per page and gzipped separately at level 9. It includes bundled drawing data and sound cues. It excludes video requests, standalone assets, HTML and CSS. Actual transfers depend on server compression and caching.

## What the sites still own

- **Moon Mail** supplies a meaningful reading order and a working HTML fallback. A dialog needs an accessible name and a reason to interrupt the page.
- **Bubble Bay** owns the artwork, hose positions, notes and choice of history behavior. Slide a control with the keyboard and test both orientations before shipping. Geometry alone cannot judge whether a sign is understandable.
- **Lady International** chooses the active file, caption track, narrative, stills and replay behavior. The library handles playback coordination and discovery identity. A site decides whether to store progress.
- A static check cannot see elements created later by a framework. Use [the live Inspector](../../devtools.md) alongside [the CLI](../../check.md). The [editor export](../../lab63.md#choose-an-export) is a starting project. It does not turn existing custom pages or film logic into editable drawing data.

## Verify the package

With Node 24, npm, zip, unzip and Playwright’s three browsers installed, run these commands from the repository root.

```sh
npm ci
npm run build
npm run build:starters
node test/starter-archive.mjs
npm run test:package -- starters/playroom-theme.tgz
npm ci --prefix examples/bubble-bay
npm run test:connections
npm run test:moon-mail
npm run test:bubble-bay -- --rebuild
npm run test:lab63 -- --rebuild
npm run test:pages
```

[The archive check](../../../test/starter-archive.mjs) unpacks the library into an independent consumer and rebuilds the office with its public imports. It checks the result and four stylesheets byte for byte. Both Astro tutorial ZIPs must include that same package. Serve the editor over HTTP to bundle it into Astro downloads while testing a local release. Opening the editor directly from disk produces a registry dependency instead.
