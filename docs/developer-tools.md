# Find a component and load its styles

Install `playroom-theme@0.15.0` or later for the component catalog and public font imports. The optional VS Code companion can also suggest classes for 0.14.0 using its bundled catalog.

## Web Components and project checks

With 0.16, the [element guide](web-components.md) covers native children, typed properties, lifecycle, framework examples and server rendering. The optional VS Code **0.2.0** build completes `<pr-` tags, element attributes, palettes and tones. See [VS Code setup](#vs-code) for installation.

Use [playroom check](check.md) for static diagnostics. The package exports `Tone`, `Palette`, `PlayroomProperty`, `PlayroomStyle` and `PlayroomClass` from `playroom-theme/types`. Use the catalog's `elements`, `classes`, `styles`, `tokens`, `overrides`, `utilities`, `tones` and `presets` for completions. The separate `runtimeProperties` map records internal layout measurements.

## Connect a map to a menu

Search for `pr-connected` or paste `<pr-connected class="pr-stack">` in the [component guide](https://dills122.github.io/playroom/docs/components/). The tag takes precedence over its styling class. Try **Build a trail guide** to combine the map with a picker and Previous/Next. [Edit the stops](web-components.md#restore-a-picker-and-sequence-together) to see how the pieces fit. The [connection guide](link-controls.md) explains when to share a key, pass a list or keep an ordinary link.

In **Tailwind 4**, paste your own HTML under **Find imports from your markup**. Copy the CSS imports into your stylesheet and the registration calls into your JavaScript entry. The example’s **JS module** already includes those calls. You still supply the options and callbacks that describe what each control does.

## Try a game card

In the [component guide](https://dills122.github.io/playroom/docs/components/) search for **game card**. Open **Media tile**, then try **Ribbon**. The required files appear below the code example. **Copy CSS imports** gives you package imports in Tailwind mode. **Copy stylesheet links** gives you CDN links in plain HTML mode.

In an existing Tailwind 4 project, use a single CSS entry.

```css
@import "tailwindcss";
@import "playroom-theme";
@import "playroom-theme/collection.css";
```

```html
<section data-playroom="arcade" class="pr-collection grid-cols-2 md:grid-cols-4">
  <a href="/games/taxi/" class="pr-tile">
    <strong>Snow Taxi</strong>
    <small class="pr-cluster mt-auto">
      <span class="pr-chip" data-tone="mint">Mobile</span>
      <span class="pr-ribbon">High scores</span>
    </small>
  </a>
</section>
```

The grid, tile, cluster and chip ship in core. The ribbon uses `collection.css`. Add `playroom-theme/scene.css` for an illustrated spotlight. Paste several classes into **Find CSS imports from your markup** for a deduplicated list. Review scripts and optional effects on each guide. The finder reads literal class names, so interpolated names may be incomplete and commented examples can add matches.

## VS Code

1. Install [Tailwind CSS IntelliSense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss) for utilities. Include `@import "tailwindcss";` in an actual CSS file. For Astro, install the [Astro extension](https://marketplace.visualstudio.com/items?itemName=astro-build.astro-vscode).
2. Open a trusted folder containing your installation of `playroom-theme`. [Download Playroom CSS 0.2.0](https://github.com/dills122/playroom/releases/download/v0.16.0/playroom-theme-tools-0.2.0.vsix) and install it through **Extensions → … → Install from VSIX**. To build it locally see [Building the companion](#building-the-companion).
3. Open HTML, Astro, TSX, JSX, Vue or Svelte markup. Use Ctrl+Space after typing a prefix in a literal attribute. Hover a class to see its stylesheet and guide.
4. Select the markup and run **Playroom: Copy CSS Imports**. Paste after Tailwind in your CSS entry, merging any imports already present. **Playroom: Open Component Guide** opens the selected class in the public docs.

| Where you type | Try | Provided by |
| --- | --- | --- |
| `class="…"` | `bg-pr-gold`, `font-pr-display` | Tailwind CSS IntelliSense |
| `class="…"` or `className="…"` | `pr-tile`, `pr-spotlight-title` | Playroom CSS |
| `data-playroom="…"` | `arcade`, `shelf` | Playroom CSS |
| CSS value | `var(--pr-gold)` | Playroom CSS |
| CSS property | `--pr-nav-active` | Playroom CSS |
| CSS import | `@import "playroom-theme/scene.css";` | Playroom CSS |
| TypeScript import | `import { connected } from 'playroom-theme/connected'` | TypeScript |

If suggestions are missing, check the file's language mode and use Ctrl+Space inside the quotes. The companion looks for a local `node_modules/playroom-theme` from your file up to the workspace root. Open the monorepo root for hoisted installs. The current version requires a physical installation. If Tailwind detects the wrong CSS entry, the [official extension guide](https://github.com/tailwindlabs/tailwindcss-intellisense) explains how to set `tailwindCSS.experimental.configFile`. These settings are optional and remain under your control.

## Load a font early in Astro

Use [Vite asset URLs](https://vite.dev/guide/assets.html) so the font preload and generated stylesheet refer to the same file. This example uses the display face.

```astro
---
import '../styles/site.css'
import heading from 'playroom-theme/fonts/fredoka-700.woff2?url'
---
<head>
  <link rel="preload" as="font" href={heading} type="font/woff2" crossorigin />
</head>
```

The other paths in the same directory are `nunito-400.woff2`, `nunito-700.woff2` and `pixelify-sans-700.woff2`. Preload faces used on the first screen and confirm requests in the browser's network panel. See [font loading guidance](https://web.dev/articles/optimize-webfont-loading). The bare Tailwind CLI still needs [fonts beside the output folder](theme-reference.md#use-in-a-tailwind-4-project).

## Choose an entry point

| Entry | Use |
| --- | --- |
| `playroom-theme` | CSS imported after Tailwind 4 |
| `playroom-theme/playroom.css` | Prebuilt theme for a bundler without Tailwind |
| `playroom-theme/collection.css` | Optional collection styles |
| `playroom-theme/connected` | Named ESM exports and types |
| `playroom-theme/connected.js` | Browser bundle for the connected engine |
| `playroom-theme/catalog.json` | Metadata for custom integrations |

Browser examples list files relative to the CDN or extracted directory. The small `sequence.js`, `activity.js`, `guide.js`, `composition.js`, `viewport.js`, `atlas.js` and `question.js` scripts register functions on `globalThis.Playroom`. In a bundled application use named imports from their extensionless paths.

For external tooling load the versioned catalog. Check `schema` before reading it.

```js
import catalog from 'playroom-theme/catalog.json' with { type: 'json' }
if (catalog.schema !== 1) throw Error('Unknown Playroom catalog')
const { style, guide } = catalog.classes['pr-spotlight-title']
console.log(style, catalog.guides[guide].css)
```

The class record identifies the stylesheet that supplies the selector. A complete example can use additional modules. The guide record lists those styles and any external scripts.

## Building the companion

From the repository root with Node 22 and npm, run the commands below. VS Code packaging stays separate from the library's install and build dependencies.

```sh
npm ci
npm run build
npm exec --package=@vscode/vsce@4.1.1 -- node scripts/package-editor.cjs
bash test/editor-host.sh playroom-theme-tools-0.2.0.vsix
```

Set `ASTRO_VSCODE_PATH` to a local Astro VS Code extension directory to include its language mode in the host test. The test runs in a disposable profile and leaves your regular extensions and settings untouched. See the [comparison and testing notes](research/developer-experience.md).
