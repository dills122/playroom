# Playroom

Playroom is a Tailwind CSS 4 design system with the warmth of an illustrated CD-ROM. Pick a palette, set a few CSS variables, and use ordinary HTML for controls that look like you can press them. Layout comes from Tailwind Grid and Flexbox. JavaScript is optional.

![Playroom workshop with the Shelf palette, adjustable controls and a live preview](docs/workshop.png)

## Take a look

Clone the private repository or download its ZIP and extract it. Open the HTML files in your browser. All four starting points work offline.

- **[ClickZip!](web/index.html)** links seven original kids’ websites set in 2000 through 2006. Visit a six-game arcade, a virtual pet island, a cartoon channel and more. [Read the web ring design notes](web/README.md).
- **[The activity shelf](examples/index.html)** includes 15 hands-on websites for learning and family activities. [Browse source by pattern and read the field notes](examples/README.md).
- **[Theme workshop](showcase/index.html)** lets you change colors, corners and depth, try the controls, then copy component markup or export a palette.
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

The activity shelf, web ring, their artwork and the tests stay in the repository. The package includes the CSS sources, standalone build, fonts, theme helper, Story Spinner and workshop. To try the actual distribution locally, run `npm pack` and install the resulting tarball in a separate app. The package is private and unpublished. The initial v0.1.0 baseline is commit `267f4c9`. New components on main are unreleased.

## Start in plain HTML

Keep `dist/` and `fonts/` together. Link `dist/playroom.css` and put `data-playroom="shelf"` on the body or a section. This offline build includes Tailwind Preflight (a global reset), all Playroom components and the utilities used in the examples plus a starter set in `src/standalone.css`. For different utility classes or an existing Tailwind project, use the source entry below.

```html
<link rel="stylesheet" href="dist/playroom.css">
<main data-playroom="shelf" class="grid gap-6 p-6 md:grid-cols-2">
  <article class="pr-card flex flex-col items-start gap-3">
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

In your CSS entry, import Playroom after Tailwind. Your usual Tailwind build generates the utilities in your templates. The package entry adds the fonts, scoped tokens and component classes. It has no JavaScript dependency and adds no second reset.

```css
@import "tailwindcss";
@import "playroom-theme";
```

Asset-aware bundlers can resolve the font files during bundling. **The bare Tailwind CLI keeps the relative URLs.** If you emit `dist/app.css`, copy the package's `fonts/` directory beside `dist/` so `../fonts/` resolves relative to the served CSS. Preserve the font notices. Use only one of the compiled and source entries on a page.

Add further HTML paths to the `@source` list in `src/standalone.css` for a custom offline build. Use complete utility names in markup so Tailwind can discover them.

## Switch palettes and tune the shape

Choose `shelf` (blue and gold), `arcade` (plum and coral) or `garden` (teal and mint). Every new scope resets to the base values before applying its palette. The attribute also sets the canvas, text color and body typeface. Use it on a wrapper around your components. When changing an existing scope, update just its attribute.

```js
document.querySelector("main").dataset.playroom = "arcade";
```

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
| depth, stroke | Vertical lift and border thickness | `shadow-pr` uses depth and edge |

Color names are stable roles across palettes. For example, `--pr-blue` is teal in Garden. The mappings in `src/index.css` use `@theme inline`, so a generated utility reads the nearest token at the point of use. To add a palette, define only its differences under your own selector, such as `[data-playroom="sunset"]`.

## Component guide

| Class | Usage |
| --- | --- |
| `pr-banner` | Full-bleed gradient header with bottom stripe. Add padding using utilities. |
| `pr-display` | Large outlined title. Place over the dark banner for contrast. |
| `pr-heading` | Section heading on paper. Override size with a utility like `text-2xl`. |
| `pr-label` | Small uppercase caption, inherits text color. |
| `pr-card`, `pr-panel` | Paper surface or raised toolbox. Both start at 1.25rem padding. |
| `pr-chip` | Static tag. Use gold by default or set `data-tone` to `mint`, `sky` or `rose`. |
| `pr-button` | Primary gold pill, or `data-tone="paper"` or `data-tone="blue"`. Use a button for an action and an anchor for navigation. |
| `pr-input` | Labeled text field, textarea or native select. |
| `pr-choice` | A wrapping label with a direct checkbox or radio child. Use a fieldset and legend for a group. |
| `pr-range` | Native slider. Pair it with a label and an output for the current value. |
| `pr-progress` | Native progress element for known amounts of work. Include a label, `value`, `max` and a visible summary. |

Keep layout in Tailwind. Try `flex flex-wrap items-center gap-3` on a toolbar and `grid gap-5 sm:grid-cols-2 lg:grid-cols-3` on a collection. Give raised controls space for the shadow and keyboard ring. Keep the display face for short text, place supporting copy on a quiet surface, and use one strong action per group.

Use native `disabled` for unavailable controls. The `aria-disabled` style alone cannot suppress events. Toggle buttons need a stable accessible label and application code to update `aria-pressed`. The CSS handles pressed appearance, focus rings, forced colors and reduced motion.

## Optional browser helper

Load `theme.js` with a regular script tag for the `PlayroomTheme` global, or use `require("playroom-theme/theme.js")` in a CommonJS project. The helper has no dependencies. Run the following after your themed element and stylesheet have loaded.

```js
const panel = document.querySelector("[data-playroom]")
PlayroomTheme.apply(panel, "garden", { gold: "#ffda83", depth: "5px" })
const tokens = PlayroomTheme.read(panel)
const stylesheet = PlayroomTheme.css(panel, "lemon")
```

Paste the exported rule after your imports and set `data-playroom="lemon"` to reuse the result. The export captures colors and dimensions. Typefaces still come from the base theme. `apply` replaces these inline overrides on the given scope each time. It accepts 3- or 6-digit hex colors and nonnegative dimensions in px, em or rem. For other CSS values, use the stylesheet directly.

## Files and attribution

- `src/tokens.css`, `src/components.css` and `src/fonts.css` are separate CSS entry points for selective use. Include the tokens when using components.
- Latin WOFF2 files from Fontsource retain the Fredoka and Nunito projects' SIL Open Font License 1.1 notices in `fonts/`.
- Tailwind CSS is distributed under the MIT license included in `dist/Tailwind-LICENSE.txt`.
- The library contains no game character artwork, audio or third-party game assets. The font and Tailwind licenses cover their respective materials only. No license has been assigned to the original Playroom work.
