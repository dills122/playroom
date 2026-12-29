# Check Playroom imports

Run `playroom check` from your project with `playroom-theme` 0.16 or later installed. It reads local source files against the catalog bundled with that version of Playroom. The checker works offline, leaves your files unchanged and never runs your project.

```sh
npx --package playroom-theme playroom check
npx --package playroom-theme playroom check index.html
npx --package playroom-theme playroom check src pages
```

For CI, put `"check:playroom": "playroom check"` in your package scripts and run `npm run check:playroom`. A clean run prints nothing and exits with code 0. Findings go to standard error with exit code 1. A bad command, unreadable input or empty source tree returns 2. Use `playroom check --help` for usage.

## Check a bundled page

Run the checker on the source HTML **before** building. For the [trail guide](web-components.md#restore-a-picker-and-sequence-together), link the CSS entry and JavaScript module in the source page so the checker can follow their imports.

```html
<link rel="stylesheet" href="./input.css">
<script type="module" src="./trail.js"></script>
```

Run `playroom check index.html` in that folder. If the HTML only links to generated files such as `dist/main.css` and `dist/main.js`, the checker can report missing styles or registration even when the browser works. It skips build output and cannot infer the original files from a bundle name.

## Connect controls in plain HTML

The checker also recognizes direct calls to `Playroom.coordinateMotion`, `Playroom.safePlacement` and `Playroom.travel`. Load `motion.js`, `placement.js` and `travel.js` respectively. Each script is optional. Importing `motion.css` adds decorative styles only. The check covers literal classic scripts, including guarded calls. A host bundle or an indirect alias may hide the dependency.

For [linked controls](link-controls.md), load the classic helper before the script that calls it. The elements bundle registers Web Components. The separate links bundle supplies `Playroom.linkControls`.

```html
<script defer src="dist/elements.js"></script>
<script defer src="dist/links.js"></script>
<script defer src="planetarium.js"></script>
```

Run `playroom check index.html`. If the second tag is missing, a literal call in the page or a directly linked local script produces a finding like this one.

```text
planetarium.js:45:15 Playroom.linkControls() needs links.js. Load it in index.html before the call.
```

The checker examines each HTML page separately, including pages that share one script. It recognizes the original `links.js` filename even on a CDN. This check skips module calls, standalone JavaScript files and pages with opaque custom bundles that could supply the helper. It cannot verify that a file loads successfully or in the right order. Try both controls in a browser, too. If their keys disagree, the runtime error includes the control’s ID when available.

## Try a broken page

Save the sample as `index.html` and run `npx --package playroom-theme playroom check index.html`.

```html
<link rel="stylesheet" href="./playroom.css">
<main data-playroom="arcade">
  <h1 class="pr-spotlight-title">Moon Club</h1>
  <button class="pr-buton mt-8">Join</button>
  <span class="pr-chip" data-tone="mnit">Open</span>
</main>
```

Each finding names a file, line and column. In 0.16 the page has four problems.

| Finding | Fix |
| --- | --- |
| `pr-spotlight-title` needs `scene.css` | Link the additional sheet after `playroom.css`, or import `playroom-theme/scene.css` in your app. |
| Unknown `pr-buton` | Use `pr-button`. |
| `mt-8` is missing from the prebuilt sheet | Use a bundled utility such as `mt-4`, write a local rule or compile with Tailwind. |
| Unknown `data-tone="mnit"` | Use `data-tone="mint"`. |

The [developer tools guide](developer-tools.md) shows how to find imports and editor suggestions. See `playroom-theme/catalog.json` for the complete class, element, palette, tone and prebuilt utility lists.

## What gets checked

- Literal `class`, `className` and Astro `class:list` values, quoted class tokens in conditions and templates, `pr-*` custom elements and the stylesheets they need. Use standard `<link rel="stylesheet">` tags, CSS `@import` statements or JavaScript imports. Package subpaths, CDN links and local copies with their original CSS filenames are recognized.
- Likely palette misspellings and density, shape, surface, typography and depth values on `data-playroom` scopes. Tone and material checks apply on Playroom markup, including `tone` on elements. The checker flags close misspellings of `--pr-` properties. The checker accepts custom selector names found in linked or inline CSS.
- Common Tailwind utilities such as spacing, sizing, alignment and responsive visibility when a page uses `playroom.css` or `native.css`. The first includes a fixed utility set. The second includes none. Importing Tailwind disables these utility checks. Tailwind decides what to generate during your build.

## Web Component checks in 0.17

If a page uses `<pr-button>`, give it a registration. The checker understands a linked `elements.js`, a call to `definePlayroom()`, a literal list such as `definePlayroom('pr-button', 'pr-card')`, and named factories like `defineButton()`. It follows linked local modules and named import aliases. Merely importing a factory does not register the element. Rendered snapshots marked with the runtime’s `data-pr-host` already show evidence of registration.

- Use a positive whole number for `pr-grid` columns.
- Use a non-negative index for active tabs or pickers and a non-negative number for toast duration.
- Assign objects as JavaScript properties, such as `shelf.options = { items }`. A literal `options="…"` attribute only passes text.

Dynamic factories, framework bootstraps, conditional calls, server-rendered HTML and external bundles may be invisible to a static scan. Treat a missing registration as a prompt to inspect the entry point.

## Where static checks stop

HTML entry points are checked separately. The checker follows relative imports, a literal Vite `root` within the scanned directory, ordinary extensionless Vite modules and root-relative paths inside the requested tree. It reads markup in HTML, JSX, TSX, Astro, Vue and Svelte files. JavaScript and TypeScript modules contribute imports. Source files outside any HTML import graph are checked together so framework routes can share layout styles. Run the command separately in each app in a monorepo.

Directory scans skip hidden entries, symlinks, dependencies and common build folders. You can name a generated HTML entry explicitly. The checker identifies styles by import names. It cannot verify a remote file, resolve every bundler alias, infer dynamic classes or prove that every utility is generated. It does not execute a build, follow JavaScript-generated markup, prove that a registration ran or validate every combination of component options. Check the rendered page too.
