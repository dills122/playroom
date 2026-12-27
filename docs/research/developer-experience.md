# From an empty project to a discoverable component

The Shwimpcade review raised two separate questions. How does someone find a game card before learning the name `pr-tile`? Once they find it, how do they load everything it needs? This review covers development tools, published package boundaries and the path from a snippet to a working page.

## How other libraries reach developers

The package observations below come from public npm manifests. The links describe the corresponding installation and usage paths. Versions identify the packages examined.

| Reference | What a developer encounters | Decision for Playroom |
| --- | --- | --- |
| [Tailwind CSS editor setup](https://tailwindcss.com/docs/editor-setup) and [IntelliSense](https://github.com/tailwindlabs/tailwindcss-intellisense) | The language server reads a project's CSS entry and suggests registered utilities. With our Astro project it recognized `bg-pr-gold`, `font-pr-display` and `text-pr-muted`. It did not list `pr-button` or `pr-tile`. | Keep the existing CSS cascade. Use Tailwind for utilities and a component catalog for authored selectors. Changing component styles to [utilities](https://tailwindcss.com/docs/adding-custom-styles) would also change how CSS gets generated. |
| [daisyUI 5.8.3](https://daisyui.com/docs/install/) | A Tailwind plugin registers the library from the CSS entry. The package exposes a plugin and separate theme helpers. | Keep a one-import start for Playroom. A plugin requirement would also affect HTML-only consumers. |
| [Flowbite 5.0.0](https://flowbite.com/docs/getting-started/quickstart/) | The quick start covers source scanning and JS initialization. The package exposes CSS, CommonJS, ESM and declaration entries. | Show styles and behavior separately. A developer should be able to tell whether a component needs a script before copying markup. |
| [Radix Themes 3.3.0](https://www.radix-ui.com/themes/docs/overview/getting-started) | A documented stylesheet and a theme wrapper establish a working scope. CSS files are explicitly preserved as side effects. | Show the Playroom scope in every snippet. Keep stylesheet and browser registration side effects intact. |
| [Bootstrap 5.3.9](https://getbootstrap.com/docs/5.3/customize/optimize/) | A default CSS entry works immediately. The optimization guide explains selective imports. | Keep optional illustration and activity styles separate. Generate the import list from each example's dependencies. |
| [Material UI 9.6.0](https://mui.com/material-ui/guides/minimizing-bundle-size/) | Its export map names individual components. The guide even addresses VS Code's choice of auto-import paths. | List font files individually. Pair named ESM helpers and script registrations with accurate TypeScript declarations. Avoid depending on the internal folder structure. |
| [shadcn CLI](https://ui.shadcn.com/docs/cli) | Developers can preview changes and inspect what a command would add. | Let people inspect and copy an import list before editing their files. Leave editor settings and CSS entries under their control. |

## What changed in Playroom 0.15.0

The guide already recorded dependencies. Its Tailwind **CSS entry** always showed the same core imports, even on pages that needed extra styles. The ZIP was self-contained because it loaded additional CSS separately through HTML. The fix preserves this behavior and makes the copyable CSS entry work independently.

The build reads compiled CSS selectors, including selector lists, checks recipe markup and verifies package paths. It emits `catalog.json` with the owner stylesheet for each component class, related guide, theme tokens, configurable fallback properties, palettes and example files. Several selectors occur in more than one sheet. Explicit mappings distinguish base styles from refinements. Generated internals of the connected drawing renderer stay out of suggestions.

- **Find it.** Search for “game card”, “metadata”, “game portal”, “shelf heading” or the exact selector. The guide shows the required styles and scripts above the preview.
- **Import it.** Tailwind users can copy package imports. Plain HTML users can copy versioned stylesheet links. The import finder processes pasted text locally. For a full interaction use the guide's complete example.
- **Write it.** The VS Code companion offers completions in supported literal class attributes and a hover with a stylesheet and example link. Its command copies the imports from the current selection or document. See [editor setup](../developer-tools.md).
- **Update it.** A version-matched catalog travels with the package. CI checks regenerated files and compiles every distinct guide import set against the packed artifact. The editor can use the existing 0.14.0 stylesheet set from its bundled snapshot.

## Evidence and limits

- Tested the Tailwind language server 0.16.0 with Tailwind 4.3.5 and the Astro CSS entry. Tested the packaged companion separately in an isolated VS Code extension host, including the Astro extension.
- The isolated Shwimpcade build used its existing artwork and templates, switching three relative font paths to package exports and generating CSS imports from its markup. The finder recognized 13 class names. The Astro 7.5.3 build produced 70 pages. The build checks compatibility. Loading speed needs a separate measurement.
- The guide test covers 112 guides, 198 states at two widths and 20 distinct CSS import sets. Future releases should retain these checks as the catalog changes.
- Literal class discovery cannot infer a template expression's runtime value. Behavior scripts, materials and motion also depend on usage. Never add every optional module just to silence an unknown-class warning.

## Distribution and follow-up

Playroom 0.15.0 ships through npm, with its guide on GitHub Pages and an optional VSIX attached to the [GitHub release](https://github.com/dills122/playroom/releases/tag/v0.15.0). The [VS Code packaging guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) describes the separate VSIX and Marketplace paths. Trial the VSIX before deciding whether to maintain a Marketplace listing. A shared catalog also gives other editors a stable input without requiring a second CSS bundle.

The next useful test is a new developer building a featured game banner, genre navigation and a responsive card shelf from a blank Astro project. Record their first successful render, wrong imports and unsuccessful searches. Separately measure image failures, layout shifts and loading speed before choosing a picture-loading policy.
