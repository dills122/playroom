# Moving a site from 0.10 to 0.11

## Try a local build

Open [the tour](index.html) directly from the extracted preview. In an existing Tailwind 4 project, point npm to your local copy of the tarball.

```sh
npm install ./playroom-theme-0.11.0.tgz
```

For plain HTML, keep `dist/` and `fonts/` next to each other. Load the files you use from `dist/`. The Lab's **Download HTML** and **Offline ZIP** work before publication. The versioned CDN snippets and public installation commands depend on the release being available.

## Upgrade one scene at a time

1. Keep your existing markup, imports and layout configuration for the first pass. Check the original screen sizes. The default compact threshold and the ordinary `fitScreen` behavior remain available. Load styles and scripts from the same release.
2. Give every moving control a stable `data-key`. Test keyboard order with JavaScript disabled. The navigation should read in the right order even when the artwork is absent.
3. On layouts with a phone and a wide design, try `fluid: { from: 400, to: 900 }`. Use **Sweep widths** in [Layout Lab](../research/layout-lab/index.html) to find places where paths cross. A matching named artboard takes priority over the blend. Check intermediate widths by hand too.
4. Try `fit: true` on one full-screen `direction` scene, or pass `smart: true` to your existing `fitScreen`. Use one fitter per host. The smart fitter starts with a 44 px target floor. It can return to scrolling when the available height is too small. With fixed illustrations try `flexible: false` to preserve the aspect ratio.
5. Inspect `chart.report` for moved or docked links. Test short landscapes, long labels, large type, reduced motion, the footer toggle and keyboard focus after resizing. Keep a readable list available if the composition cannot fit. For nested layouts use separate composition roots as in [Sonar Station 99](../../adventures/sonar/index.html). Each board owns its controls.
6. When unmounting, call `destroy()` on the controllers you created. A fitter created with `direction(board, { fit: true })` shares the parent controller's lifetime.

## Project files

| Input | What to do |
| --- | --- |
| A Layout Lab draft | Back up the JSON first. **Open draft** reads legacy version 1 scenes including revisions 1 and 2. **Save draft** writes `playroom.scene` revision 3. Use the original copy to go back to an older Lab. |
| A saved browser snapshot | Use **Projects** in the same browser and origin. Export a file to move between machines, local files and hosted Pages. |
| A Theme Studio file | Save `playroom.theme` revision 1 for later editing. Layout Lab imports colors and roles. Use the exported CSS to carry the type and surface choices to the finished site. |
| Runtime settings | Use these for the [JavaScript API](../spatial-engine.md). Keep the editable JSON alongside your exported page. |

The package exposes `playroom-theme/scene.schema.json` and `playroom-theme/theme.schema.json` for structural validation. Reopen the scene in the Lab to check its image data, links and references. Built-in illustrations become placeholders in exported scenes. Replace them with pictures you can redistribute. See [asset terms](../../ASSETS.md).

## Package compatibility and verification

While Playroom is pre-1.0, pin a minor line in production and check the changelog before taking another minor. The optional [art](../art.md) and studio modules have separate CSS and JavaScript entry points. The guide includes both [plain HTML examples](../components/index.html) and [framework recipes](../frameworks.md). The package ships declarations for the JavaScript entry points. Run `npm run test:types` to check the public signatures and `npm run test:package` to compile the same calls against an installed archive.

The browser suite includes eight visual references at desktop, short landscape and phone sizes. Review an intentional change at full size before refreshing its reference with `node test/visual.mjs --update canopy` or another demo name. These checks compare areas of color. The separate interaction tests check geometry, focus and behavior. Run `npm run test:engines` for the additional Firefox and WebKit checks.
