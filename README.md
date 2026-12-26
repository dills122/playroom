# Playroom

Playroom is a Tailwind CSS 4 design system with the warmth of an illustrated CD-ROM. Pick a palette, set a few CSS variables, and use ordinary HTML for controls that look like you can press them. Six layout primitives work alongside Tailwind Grid and Flexbox. JavaScript is optional.

![Playroom workshop with the Shelf palette, adjustable controls and a live preview](docs/workshop.png)

## New in v0.2.0

Mix six palettes with independent controls for density, shape, material, typography and depth. Fourteen semantic colors connect the palette to real uses like actions, text and surfaces. A nested theme starts fresh.

[Compare the three rebuilds on desktop and phone](docs/rebuilds/index.html) after extracting the repository. Recess Rush, Sprout Isles and Patchwork Studio together went from **361 to 132 page-specific declarations** and **8,897 to 3,900 minified CSS bytes**. The standalone stylesheet grew from 5,496 to 8,217 bytes gzipped, including the utilities needed by the examples. See [how to measure this](#measure-the-rebuilds).

## Take a look

Clone the private repository or download its ZIP and extract it. Open the HTML files in your browser. All four starting points work offline.

- **[ClickZip!](web/index.html)** links seven original kids’ websites set in 2000 through 2006. Visit a six-game arcade, a virtual pet island, a cartoon channel and more. [Read the web ring design notes](web/README.md).
- **[The activity shelf](examples/index.html)** includes 15 hands-on websites for learning and family activities. [Browse source by pattern and read the field notes](examples/README.md).
- **[Theme workshop](showcase/index.html)** lets you try the settings, copy layout recipes and components, and export your theme as HTML and CSS.
- **[Story Spinner](example.html)** fits a whole example in one HTML file. Spin three clues, change themes and write an opening line. Your draft lasts until you reload or close the page.

| [Tidepool Detectives](examples/tidepool/index.html) | [Patchwork Studio](examples/quilt/index.html) | [Lantern Lake](examples/camp/index.html) |
| --- | --- | --- |
| ![Field guide](examples/previews/tidepool.webp) | ![Quilt editor](examples/previews/quilt.webp) | ![Packing checklist](examples/previews/camp.webp) |

## Work on Playroom

Use Node.js 22 and npm. From the repository root, run

```sh
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:browser
```

Edit the files in [src](src/) and commit the rebuilt `dist/playroom.css` alongside source changes. The [CI workflow](.github/workflows/checks.yml) checks for drift, tests the theme helper and package contents, then runs the demos in Chromium. Browser tests cover five viewport widths from 320 to 1180 pixels, common WCAG A and AA issues with axe-core, and one or more tasks on each site. Automated checks only cover part of accessibility testing.

The activity shelf, web ring, their artwork and the tests stay in the repository. The package includes the CSS sources, standalone build, fonts, theme helper, Story Spinner and workshop. To try the actual distribution locally, run `npm pack` and install the resulting tarball in a separate app. The package is private and unpublished. The initial v0.1.0 baseline is commit `267f4c9`. The last commit before the rebuilds is `a4400fe`.

## Start in plain HTML

Keep `dist/` and `fonts/` together. Link `dist/playroom.css` and put `data-playroom="shelf"` on the body or a section. This offline build includes Tailwind Preflight (a global reset), all Playroom components and the utilities used in the examples plus a starter set in `src/standalone.css`. For different utility classes or an existing Tailwind project, use the source entry below.

```html
<link rel="stylesheet" href="dist/playroom.css">
<main data-playroom="shelf" class="pr-container pr-sidebar gap-6 p-6">
  <article class="pr-card pr-stack items-start">
    <span class="pr-chip" data-tone="mint">Writing club</span>
    <h1 class="pr-heading">Story Spinner</h1>
    <a class="pr-button" href="example.html">Play a round</a>
  </article>
  <aside data-playroom="garden" class="pr-panel">
    <p class="pr-label">Bonus challenge</p>
    <p class="text-pr-ink font-bold">Give the villain an unusual hobby.</p>
  </aside>
</main>
```

## Use in a Tailwind 4 project

Install the local folder from a neighboring project. Adjust the path as needed.

```sh
npm install ../playroom
```

In your CSS entry, import Playroom after Tailwind. Your usual Tailwind build generates the utilities in your templates. The package entry adds the fonts, scoped tokens, components and layout primitives. It has no JavaScript dependency and adds no second reset.

```css
@import "tailwindcss";
@import "playroom-theme";
```

Asset-aware bundlers can resolve the font files during bundling. **The bare Tailwind CLI keeps the relative URLs.** If you emit `dist/app.css`, copy the package's `fonts/` directory beside `dist/` so `../fonts/` resolves relative to the served CSS. Preserve the font notices. Use only one of the compiled and source entries on a page.

Add further HTML paths to the `@source` list in `src/standalone.css` for a custom offline build. Use complete utility names in markup so Tailwind can discover them.

## Choose a palette and settings

Use a single `data-playroom` scope on the body or a wrapper. Omitting a setting gives the first option in its row. The original defaults still work. A nested scope resets the palette and all five settings. These attributes go on the same element.

| Attribute | Options | What changes |
| --- | --- | --- |
| `data-playroom` | `shelf`, `arcade`, `garden`, `bubblegum`, `electric`, `cosmic` | Palette, canvas and text |
| `data-density` | `comfortable`, `compact`, `spacious` | Gaps, padding, type sizes and control minimums of 44, 34 and 52px at a 16px root. Compact uses 44px on coarse pointers. |
| `data-shape` | `pill`, `square`, `soft`, `rounded` | Card and control corners |
| `data-surface` | `plastic`, `paper`, `glossy`, `beveled`, `metallic` | Fill and inset highlights on cards, panels and buttons |
| `data-typography` | `playful`, `classic-web`, `pixel` | Nunito with Fredoka, Verdana with Fredoka, or Nunito with Pixelify Sans |
| `data-depth` | `raised`, `flat`, `chunky` | 4, 0 or 7px lift and press distance |

```html
<main data-playroom="electric" data-density="compact" data-shape="soft"
      data-typography="classic-web" data-surface="glossy" class="pr-container pr-stack">
  <h1 class="pr-heading">Arcade</h1>
  <nav class="pr-cluster">
    <a class="pr-button" href="#games">Browse games</a>
    <a class="pr-button" data-tone="secondary" href="#favorites">My favorites</a>
  </nav>
</main>
```

### Colors and tokens

The original palette variables still drive the new roles. For example, `--pr-primary` defaults to `var(--pr-gold)`. Set a palette color on the scope where this alias resolves. For local changes on a descendant, set the **role** there, such as `--pr-primary`. If migrating component overrides on descendants from v0.1, check these mappings. Keep the original color names in illustrations or other uses where the specific hue matters.

| Role names after `--pr-` | Default palette colors | Tailwind examples |
| --- | --- | --- |
| primary, on-primary | gold, brown | `bg-pr-primary text-pr-on-primary` |
| secondary, on-secondary | blue, paper | `bg-pr-secondary text-pr-on-secondary` |
| accent | mint | `bg-pr-accent` |
| surface, surface-raised, surface-inset | paper, cream, paper | `bg-pr-surface-raised` |
| border, text, text-muted | edge, ink, muted | `border-pr-border text-pr-text-muted` |
| success, warning, danger | dark green, amber, red | `text-pr-success` |

Override individual tokens on a scope or descendant. An unlayered rule after the imports wins. Give dimensions a unit, including zero. Keep a distinct rim and good text contrast when changing colors.

```css
#workbench {
  --pr-gold: #ffd678;
  --pr-radius: 24px;
  --pr-button-radius: 12px;
  --pr-depth: 5px;
  --pr-stroke: 3px;
}
```

| Token names after `--pr-` | Role | Tailwind examples |
| --- | --- | --- |
| canvas, paper, cream, edge | Page, card, panel and paper outline | `bg-pr-paper border-pr-edge` |
| ink, muted, navy, brown | Body, metadata, headings and control outlines | `text-pr-navy` |
| blue, gold, focus | Banner, primary action and keyboard ring | `bg-pr-blue text-pr-gold` |
| rose, sky, mint | Pastel labels and callouts | `bg-pr-mint` |
| body, display | Nunito 400/700 and Fredoka 700 | `font-pr-display font-bold` |
| radius, button-radius | Card and button corners | `rounded-pr rounded-pr-button` |
| depth, stroke | Vertical lift and border thickness | `shadow-pr` uses depth and border |

The original color names remain available across palettes. For example, `--pr-blue` is teal in Garden. The mappings in `src/index.css` use `@theme inline`, so a generated utility reads the nearest token at the point of use. To add a palette, define only its differences under your own selector, such as `[data-playroom="sunset"]`.

## Layout primitives

Use these classes inside a Playroom scope. They have no visual treatment of their own. Layer a `pr-card` or `pr-panel` on top when needed. Tailwind utilities override the component layer, so you can adjust gaps, alignment and column counts directly on the element.

| Class | Layout | Sizing |
| --- | --- | --- |
| `pr-container` | Centered, fluid wrapper | `--pr-container-width` defaults to 68rem |
| `pr-stack` | Vertical flex group | `--pr-gap` |
| `pr-cluster` | Wrapping row, centered vertically | `--pr-cluster-gap` |
| `pr-sidebar` | Main content first, then a rail. Use `data-side="start"` for a leading rail on wide screens. | `--pr-sidebar-width` defaults to 12rem |
| `pr-workspace` | Tools first, then a flexible work area | `--pr-tool-width` defaults to 21rem |
| `pr-collection` | Auto-fitting grid | `--pr-item-min` defaults to 12rem. Override with `grid-cols-*` for an exact count. |

Sidebars and workspaces expect two direct children. They wrap in source order when the space available to the parent drops below the two preferred widths plus a gap. Both use `--pr-content-min` (27rem) for the flexible child. Set sizing variables on the layout or an ancestor. Use `gap-pr-gap`, `p-pr-pad` and `min-h-pr-control` to match the density elsewhere.

```html
<section class="pr-workspace">
  <div class="pr-panel pr-stack">
    <h2 class="pr-heading">Tools</h2>
    <label class="pr-choice"><input type="checkbox"> Mirror</label>
  </div>
  <div class="pr-collection grid-cols-2 md:grid-cols-3">
    <article class="pr-card">First patch</article>
    <article class="pr-card">Second patch</article>
  </div>
</section>
```

See [the portal](web/rush/index.html), [the island](web/isles/index.html) and [the quilt workspace](examples/quilt/index.html) for complete examples.

## Component guide

| Class | Usage |
| --- | --- |
| `pr-banner` | Full-bleed gradient header with bottom stripe. Add padding using utilities. |
| `pr-display` | Large outlined title. Place over the dark banner for contrast. |
| `pr-heading` | Section heading on paper. Override size with a utility like `text-2xl`. |
| `pr-label` | Small uppercase caption, inherits text color. |
| `pr-card`, `pr-panel` | Paper surface or raised toolbox. Both start at 1.25rem padding in comfortable mode. |
| `pr-chip` | Static tag. Use gold by default or set `data-tone` to `mint`, `sky` or `rose`. |
| `pr-button` | Primary action by default. Use `data-tone="paper"` or `data-tone="secondary"`. The original `blue` alias still works. Use a button for an action and an anchor for navigation. |
| `pr-input` | Labeled text field, textarea or native select. |
| `pr-choice` | A wrapping label with a direct checkbox or radio child. Use a fieldset and legend for a group. |
| `pr-range` | Native slider. Pair it with a label and an output for the current value. |
| `pr-progress` | Native progress element for known amounts of work. Include a label, `value`, `max` and a visible summary. |

For a custom layout, try `flex flex-wrap items-center gap-3` on a toolbar and `grid gap-5 sm:grid-cols-2 lg:grid-cols-3` on a collection. Give raised controls space for the shadow and keyboard ring. Keep the display face for short text, place supporting copy on a quiet surface, and use one strong action per group.

Use native `disabled` for unavailable controls. The `aria-disabled` style alone cannot suppress events. Toggle buttons need a stable accessible label and application code to update `aria-pressed`. The CSS handles pressed appearance, focus rings, forced colors and reduced motion.

## Optional browser helper

Load `theme.js` with a regular script tag for the `PlayroomTheme` global, or use `require("playroom-theme/theme.js")` in a CommonJS project. The helper has no dependencies. Run the following after your themed element and stylesheet have loaded.

```js
const panel = document.querySelector("[data-playroom]")
PlayroomTheme.apply(panel, "garden", { gold: "#ffda83", depth: "5px" })
PlayroomTheme.configure(panel, { density: "compact", surface: "glossy" })
const attributes = PlayroomTheme.attributes(panel)
const tokens = PlayroomTheme.read(panel)
const stylesheet = PlayroomTheme.css(panel, "lemon")
```

`configure` validates all supplied settings together. It leaves other settings in place. `attributes` returns the palette and nondefault settings for the HTML scope. The exported CSS is a snapshot of resolved palette colors, roles and dimensions. For this example, paste it after the imports and change the palette name in the copied attributes to `lemon`. Keep the other attributes to preserve the settings. The workshop uses the current palette name for both exports.

`PlayroomTheme.presets`, `.axes`, `.colors`, `.roles` and `.dimensions` describe the available choices. `apply` replaces these inline overrides on the given scope each time. It accepts 3- or 6-digit hex colors and nonnegative dimensions in px, em or rem. For other CSS values, use the stylesheet directly.

## Measure the rebuilds

Run `npm run build` and `npm run measure:css` in a clone with history. The script compares your working files to `a4400fe` by default. Pass another revision with `npm run measure:css -- <revision>`. The ZIP contains the [offline comparison](docs/rebuilds/index.html) and screenshots. Git history is required only to recompute the baseline.

| Site | Declarations | Minified bytes | Reduction in bytes |
| --- | ---: | ---: | ---: |
| Recess Rush | 206 → 68 | 4,930 → 2,039 | 58.6% |
| Sprout Isles | 121 → 45 | 2,843 → 1,239 | 56.4% |
| Patchwork Studio | 34 → 19 | 1,124 → 622 | 44.7% |
| **All three** | **361 → 132** | **8,897 → 3,900** | **56.2%** |

Lightning CSS counts declarations in page style blocks and literal style attributes, then minifies the styles. Runtime updates such as placing a meter needle are excluded in both versions. The three HTML files, including utility classes and scripts, shrank from 14,121 to 13,478 bytes gzipped. Counting those files plus one copy of each shared stylesheet (`dist/playroom.css`, `web/web.css`, `examples/examples.css`) increases the total from 22,011 to 24,158 bytes gzipped. Images, fonts and separate scripts are outside this comparison.

The biggest savings came from sharing sidebar layouts and density settings. The map coordinates, arcade visuals and quilt stitches remain with the pages that use them. For your own app, build from the source entry so Tailwind scans just your templates.

## Files and attribution

- `src/tokens.css`, `src/layouts.css`, `src/components.css` and `src/fonts.css` are separate CSS entry points for selective use. Include the tokens when using components or layouts.
- Latin WOFF2 files from Fontsource retain the Fredoka, Nunito and Pixelify Sans projects' SIL Open Font License 1.1 notices in `fonts/`.
- Tailwind CSS is distributed under the MIT license included in `dist/Tailwind-LICENSE.txt`.
- The library contains no game character artwork, audio or third-party game assets. The font and Tailwind licenses cover their respective materials only. No license has been assigned to the original Playroom work.
