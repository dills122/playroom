# Check Playroom imports

Run `playroom check` from your project with `playroom-theme` 0.16 or later installed. It reads local source files against the catalog bundled with that version of Playroom. The checker works offline, leaves your files unchanged and never runs your project.

```sh
npx --package playroom-theme playroom check
npx --package playroom-theme playroom check index.html
npx --package playroom-theme playroom check src pages
```

For CI, put `"check:playroom": "playroom check"` in your package scripts and run `npm run check:playroom`. A clean run prints nothing and exits with code 0. Findings go to standard error with exit code 1. A bad command, unreadable input or empty source tree returns 2. Use `playroom check --help` for usage.

## Check a site published under a URL prefix

In Playroom 0.23.2 or later, use `--base` when the deployed site lives below the domain root. For example, if your Astro build goes into `dist/` and visitors open `https://example.org/playroom/`, run the following after building.

```sh
npx --package playroom-theme playroom check dist --base /playroom/
```

The checker looks for `/playroom/_astro/site.abc1234.css` at `dist/_astro/site.abc1234.css`. Use the URL path alone. Both `--base /playroom/` and `--base=/playroom/` work. For a nested site, use the full prefix, such as `--base /museum/playroom/`. Relative imports stay relative to their own file.

See [checking an Astro build](checking-examples.md#check-an-astro-build) for details.

## Check a button or slider in 0.22

Run `playroom check index.html` on the rendered page. Each finding points to the file, line and column of the control. The checker looks for literal IDs on the same HTML page.

| Control | Target |
| --- | --- |
| `data-pr-open="letter"` | The outer `<pr-dialog id="letter">` for [declarative dialogs](dialogs.md), or a native dialog or room registered by [Worlds](interactive-worlds.md) |
| `<input type="range" data-pr-parameter="bay">` | A `<pr-connected id="bay">` in the same scope |
| `<output data-pr-progress="bay">` | The same map, in the same scope |

The nearest `data-pr-scope` sets the boundary for map controls and wrapped dialogs. Include the trigger and target inside the same boundary. Several controls may point to one map or dialog. Several labels may also display the same `data-pr-discovery` mark.

This check skips framework source routes, template expressions and markup inside scripts. A target created by a script may appear missing from the static page. Test those connections in a browser. For classic script calls the checker also recognizes `bindDialogs` from `dialogs.js`, `bindScene` from `scene-links.js`, `discoveries` from `discoveries.js` and `sound` from `sound.js`.

## Check how controls are connected

`playroom check` also reports wiring that can never work. Each finding carries the same code as the [browser console warning](wiring-warnings.md).

```text
index.html:12:48 PR-W2 · data-pr-link cannot link <input type="radio">. Use select, pr-select, pr-picker, pr-tabs, pr-sequence or pr-connected.
```

It finds repeated ids (`PR-W1`), unlinkable elements with `data-pr-link` (`PR-W2`), a `data-pr-scope` that cuts off a panel or output (`PR-W3`) and `links.refresh` passed as a listener (`PR-W4`). It cannot tell whether a group connects at runtime.

## Check an exported scene

In [Layout Lab](research/layout-lab/connected.html), choose **Export → Project JSON**. Then run the following command with the path to the downloaded drawing.

```sh
npx --package playroom-theme playroom scene bubble-bay.json
```

Try the [Bubble Bay drawing](../starters/bubble-bay/bubble-bay.json) first. A clean run prints nothing. Change a destination in one frame to a name that isn't in the project. The checker identifies the frame, control and missing destination.

- The checker uses Playroom’s packaged project and destination validators. Only JSON data is read. Scripts in your project are never loaded.
- An unlinked sketch needs no destinations. Explicit destinations must be listed in the portable project or point to `home`. Several controls can share one destination, such as a case file window.
- Each explicit `discovery` key must be unique within its frame. A control keeps its key, destination and discovery across wide and tall layouts. Labels, positions and reading order may differ.
- Check hit areas and slider extremes in Layout Lab. The offline scene command checks the project's structure and connections.

Invalid JSON or project findings return 1. An unreadable file, a non-JSON path or an incorrect command returns 2.

## Generate registrations for just the tags you use

With Playroom 0.20 or later installed, run `registrations` on your source pages. It reads the literal `<pr-…>` tags, sorts and deduplicates them and prints a JavaScript module. It leaves your source alone. The shell's `>` writes a generated file, so reserve that filename for the command.

```sh
npx --package playroom-theme playroom registrations src > register.mjs
```

For example, a site with a picker and a sequence gets this module.

```js
import { definePicker, defineSequence } from 'playroom-theme/elements'

definePicker()
defineSequence()
```

Import the generated module once from your client entry. In Astro, use a processed `<script>` in a shared layout. Repeat the scan when you add or remove tags. Keep the stylesheets, helper imports and component options your site needs.

If a tag only appears at runtime, include it explicitly. Repeat `--include` for additional tags. The [Nick example](../after-school/registrations/nick.mjs) includes `pr-favorite` this way.

```sh
npx --package playroom-theme playroom registrations --include=pr-favorite src > register.mjs
```

An unknown tag or a scan with no tags exits with code 2 and an explanation on standard error. Check the exit status before building. Run `playroom check` separately to catch missing styles and registrations.

### Build a classic script for static HTML

Install esbuild as a development dependency in the project that contains `playroom-theme`. For a site with `index.html` and a `pages/` folder, run these commands from the site root.

```sh
npm install --save-dev esbuild
npx --package playroom-theme playroom registrations index.html pages > register.mjs
npx esbuild register.mjs --bundle --minify --format=iife --target=es2020 --banner:js='// playroom-source: ./register.mjs' --outfile=register.js
```

Replace the full `elements.js` script on the home page with the generated file. Adjust the relative URL on deeper pages.

```html
<script defer src="./register.js"></script>
```

Keep `register.mjs` next to `register.js` for local checks. The banner tells `playroom check index.html` where to look for the original calls. Use a sibling filename like `./register.mjs` or `./register-source.js` outside ignored build directories. The browser only needs the compiled script. The checker cannot tell if you forgot to rebuild it.

**Choosing an approach.** The full `elements.js` is convenient for rapid experiments or tags chosen entirely at runtime. Even `definePlayroom('pr-picker')` carries the lookup table for every tag. Named calls let a bundler leave unused helpers out. One small shared script can cover every route in a static site. If you also use `whenReady` or another export from the full bundle, import it explicitly in your own entry before bundling. [See how the five sites build their scripts](../scripts/site-registrations.cjs).

## Check a bundled page

Run the checker on the source HTML **before** building. For the [trail guide](web-components.md#restore-a-picker-and-sequence-together), link the CSS entry and JavaScript module in the source page so the checker can follow their imports.

```html
<link rel="stylesheet" href="./input.css">
<script type="module" src="./trail.js"></script>
```

Run `playroom check index.html` in that folder. If the HTML only links to generated files such as `dist/main.css` and `dist/main.js`, the checker can report missing styles or registration even when the browser works. It skips build output and cannot infer the original files from a bundle name.

## Connect controls in plain HTML

For [declarative links](auto-links.md), load `auto-links.js` before calling `Playroom.autoLinks()`. The `data-pr-link` attributes become active when you call the helper. For the optional developer inspector, load `devtools.js` before calling `Playroom.inspect()` in development.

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

HTML entry points are checked separately. The checker follows relative imports, a literal Vite `root` within the scanned directory, ordinary extensionless Vite modules and root-relative paths inside the requested tree. It reads markup in HTML, JSX, TSX, Astro, Vue and Svelte files. JavaScript and TypeScript modules contribute imports. Source files outside any HTML import graph can share layout styles within a project. In 0.23.2, a nested `package.json` separates projects. See [checking examples](checking-examples.md) for registration loops, Astro bundles and app boundaries.

Directory scans skip hidden entries, symlinks, dependencies and common build folders. You can name a generated HTML entry explicitly. The checker identifies styles by import names and recognizes selectors in linked local Astro bundles. It cannot verify a remote file, resolve every bundler alias, infer dynamic classes or prove that every utility is generated. It does not execute a build, follow JavaScript-generated markup, prove that a registration ran or validate every combination of component options. Check the rendered page too.

## Check links in a built site

Run the checker on the folder you serve, after Astro or another generator has written HTML.

```sh
npx --package playroom-theme playroom links dist
npx --package playroom-theme playroom links dist exhibits
```

The second command checks pages inside `dist/exhibits` while resolving links against the whole `dist` tree. A missing target reports the referring file, line and URL. For example, `playroom links . after-school` from this repository checks the six example sites together. Exit codes match `check`.

If a client router handles named fragments without corresponding HTML IDs, [declare the exact routes](checking-examples.md#declare-a-client-route) in `playroom.routes.json` at the checked site root.

The offline scan understands literal `a` and `area` links, directory index pages, a static base URL, local HTML IDs and legacy named anchors. The chosen root corresponds to `/`. For a deployment under a prefix, check a folder containing that prefix. Symlinks, hidden directories and node_modules stay outside the scan. Remote pages, application hashes starting with `#?` or `#/`, dynamically inserted links, redirects and server rewrites need separate browser tests. This is a static convenience check. It doesn't run the app or emulate a full HTML parser.
