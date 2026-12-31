# Playroom theme reference

[Back to the project overview](../README.md)

[Plain HTML](#start-in-plain-html) · [Tailwind](#use-in-a-tailwind-4-project) · [Palettes](#choose-a-palette-and-settings) · [Layouts](#layout-primitives) · [Components](#component-guide) · [Browser helper](#optional-browser-helper)

## Start in plain HTML

Keep `dist/` and `fonts/` together. Link `dist/playroom.css` and put `data-playroom="shelf"` on the body or a section. This offline build includes Tailwind Preflight (a global reset), core Playroom components and the utilities used in the examples plus a starter set in `src/standalone.css`. For different utility classes or an existing Tailwind project, use the source entry below.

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

Use Tailwind CSS 4.1 or later in the 4.x series. To try a local checkout in a neighboring project, substitute `npm install ../playroom` for the registry install.

```sh
npm install playroom-theme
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
| `data-playroom` | `shelf`, `arcade`, `garden`, `bubblegum`, `electric`, `cosmic`, `midnight` | Palette, canvas and text |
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

Put density on the body or a local Playroom scope. Compact on the document root changes how rem units resolve. Try the [Midnight demo](elements/index.html) for a dark palette. The [stylesheet audit](research/styling-016.md) explains color roles, layers and reset-free adoption. When using the cascade directly, set `--pr-nav-tab` and `--pr-nav-tab-ink` on individual nav links. Use `data-layout="scroll"` on the nav and `data-mobile="first"` on a sidebar whose first child should come first on narrow screens.

Use `pr-prose` on long-form text, `pr-error` for a linked summary or hint and `aria-invalid="true"` on the associated input. Wrap a wide `pr-data` table in a labeled, keyboard-focusable `pr-data-scroll` region. Add `data-sort` on the relevant headings and either wrap the table in `pr-data` as an element or call `sortable(table)` from `playroom-theme/table`. Flat headers support text and numeric sorting within each body.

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

See [the portal](https://dills122.github.io/playroom/web/rush/), [the island](https://dills122.github.io/playroom/web/isles/) and [the quilt workspace](https://dills122.github.io/playroom/examples/quilt/) for complete examples.

## Component guide

### Scenes and reactions

For Tailwind 4, add either or both optional styles after Playroom. Use `require("playroom-theme/playroom.js")` for the helper in CommonJS. The browser build exposes `Playroom`. It is independent of `PlayroomTheme`, which still handles palette settings and export.

```css
@import "tailwindcss";
@import "playroom-theme";
@import "playroom-theme/scene.css";
@import "playroom-theme/reactions.css";
```

For a plain HTML page, use a direct image child and ordinary links or buttons. The same controls form a list below the illustration in containers narrower than 28rem, without JavaScript or if the image fails. Keep each label short, set its center in percentages and test for overlap at the smallest mapped width. Only mark the scene ready after the artwork loads.

```html
<link rel="stylesheet" href="dist/playroom.css">
<link rel="stylesheet" href="dist/scene.css">
<link rel="stylesheet" href="dist/reactions.css">
<nav data-playroom="shelf" id="map" class="pr-scene" aria-label="School">
  <img src="school.webp" alt="Classrooms above the library">
  <a class="pr-button pr-hotspot pr-signpost" data-attention
     style="--pr-x:30%;--pr-y:80%" href="library.html">Library</a>
</nav>
<script src="dist/playroom.js"></script>
<script>Playroom.scene(document.getElementById('map'))</script>
```

| Pattern | Recipe |
| --- | --- |
| Guide | Pair `pr-character` with a portrait and `pr-speech`. Choose `data-side="left"`, `right` or `top` on the wrapper and `data-kind="thought"` on the bubble for a thought. Size a portrait with `--pr-portrait`. Add `pr-notice` and `data-tone="guide"` for a framed version. |
| Collecting | Use `pr-counter` for a total and a `pr-meter` row of `pr-stamp` marks. Mark collected items with `data-earned` and a text equivalent. Add `pr-meter` to a native `pr-progress` and set `--pr-segments` to match its maximum for a segmented bar. |
| Feedback | Add `pr-reward` to a `pr-notice` with a short success message. Announce changes using a persistent `role="status"` region. |
| Illustrated navigation | Combine `pr-button pr-signpost` with a short label. Use `pr-spotlight` on a two-child feature and `pr-spotlight-title` on its heading. Set `--pr-art-width` or `--pr-spotlight-color` to change its proportions or background. |
| Board | Use `pr-board` around direct button children, set each `--pr-swatch`, and choose columns with Tailwind Grid. Provide a name for each cell. |

Set `data-reaction` to `bounce`, `wiggle`, `pop`, `shake`, `float`, `sparkle` or `stamp` for a single CSS animation. Use `data-attention` for a pop on hover or keyboard focus. Customize `--pr-duration`, `--pr-ease` and `--pr-lift`. All reactions respect reduced motion. Keep the result visible in text.

| Optional Playroom method | Behavior |
| --- | --- |
| `scene(root)` | Watches the direct image child, toggles `data-ready` and returns a cleanup function. To keep the page still while the picture loads, put `data-ready` in the HTML and give the image its `width` and `height`. If the picture fails, the links return to a list. |
| `react(element, name, options?)` | Replay a reaction. Choose `{ contain: true }` for an inward pulse, or `{ contain: "auto" }` to contain feedback near viewport edges or inside scrolling or clipped panels. The default keeps the original effect. Pass `react: Playroom.react` to `question()` for automatic containment. |
| `buttons(root, labels, activate, classes)` | Appends native buttons and returns the array. The callback receives the zero-based index and button. Classes default to `pr-button`. |
| `picker(root, initial, change)` | Synchronizes `aria-pressed` for a fixed group of buttons. Pass an index or null. The callback receives the index and button. The returned function updates selection silently. |
| `grid(root, columns)` | Creates one Tab stop and arrow navigation for a fixed group of enabled buttons. Mount once after creating the buttons. |
| `on(root, key, activate)` | Delegates clicks to descendants carrying `data-{key}`. Calls the handler with the string value and element. Returns an unsubscribe function. |
| `stamps(root, labels, earned)` | Replaces the stamp row. Pass an array of earned indices. The application owns storage and the meaning of progress. |

### New in v0.3

All eight components are CSS classes on ordinary elements. Use them inside a scope with `data-playroom`. The [workshop](https://dills122.github.io/playroom/#components) includes interactive variants, source and copy buttons.

| Class | Markup and options | In use |
| --- | --- | --- |
| `pr-window` | Pair `pr-window-title` with `pr-window-body` or an unpadded list. Choose `data-variant="classic"` (default), `inset`, `floating` or `frameless`. Set `--pr-window-edge: 3px solid navy` on a window to change its border independently of its buttons. Frameless windows ignore the override. | [ClickZip!](https://dills122.github.io/playroom/web/) |
| `pr-section-title` | Use on a heading of the appropriate level. Choose `data-tone="secondary"` (default), `accent` or `primary`. | [Sprout Isles](https://dills122.github.io/playroom/web/isles/) |
| `pr-nav` | A wrapping row of direct links and buttons. Set `aria-current="page"` on the current link or `aria-pressed` on toggle buttons. The host owns routing. | [Recess Rush](https://dills122.github.io/playroom/web/rush/) |
| `pr-tile` | An image or SVG followed by content. Use `data-layout="vertical"` (default), `horizontal` or `icon`. Wrap horizontal copy in one child. Choose an anchor, a button or a static container. | [ZapTV](https://dills122.github.io/playroom/web/zap/) |
| `pr-list-item` | A compact row with an optional direct image, label and trailing content. Use an anchor or button inside a list item for interactive rows. | [Recess Rush](https://dills122.github.io/playroom/web/rush/#scores) |
| `pr-swatch` | A named toggle button with a color or gradient in `--pr-swatch`, or an image child. Set `aria-pressed` when the selection changes. A check mark leaves the sample visible. | [Patchwork Studio](https://dills122.github.io/playroom/examples/quilt/), [BuddyBits](https://dills122.github.io/playroom/web/buddy/) |
| `pr-notice` | `data-tone` accepts `info` (default), `hint`, `success`, `warning` or `danger`. Use text to convey the message. Add `role="status"` when updates should be announced. | [Sprout Isles](https://dills122.github.io/playroom/web/isles/) |
| `pr-dialog` | A native `<dialog>` with a unique accessible name, optional `pr-dialog-header` and `pr-dialog-actions`. Open with `showModal()` and include a close button in a `method="dialog"` form. | [Pet parlor](https://dills122.github.io/playroom/web/isles/) |

```html
<section class="pr-window" data-variant="floating">
  <h2 class="pr-window-title">Club news <span class="pr-chip">Today</span></h2>
  <div class="pr-window-body pr-stack">
    <h3 class="pr-section-title" data-tone="accent">Meet at the lake</h3>
    <p class="pr-notice" data-tone="hint">Pack a pencil and a notebook.</p>
  </div>
</section>
```

Color overrides for titles use `--pr-title-bg` and `--pr-title-ink`. Use `--pr-nav-active` and `--pr-nav-ink` for active navigation colors. Use `--pr-dialog-width` for a custom dialog width. Set overrides on the component, keep focus visible and check text contrast.

### Use individual components

The standard `@import "playroom-theme"` includes all eight. In a Tailwind 4 project that only needs selected styles, start with Tailwind and the scoped tokens. Import local fonts if wanted and pick files by removing the `pr-` prefix from the class name.

```css
@import "tailwindcss";
@import "playroom-theme/tokens.css";
@import "playroom-theme/fonts.css";
@import "playroom-theme/window.css";
@import "playroom-theme/list-item.css";
```

Selective imports supply only those components. The full theme supplies page defaults, base controls and Playroom-specific Tailwind utilities. Add `playroom-theme/layouts.css` for the six layout primitives. The CSS needs no JavaScript runtime. Dialog triggers, selection logic and changes to ARIA state belong to the page.

### Basic components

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

## Make your own dark palette

Start with Midnight on a scope to retain its control highlights, outlines and dark native controls. Apply the overrides below after your base stylesheet. If you use a new palette name, set `color-scheme: dark` on that scope. Custom names inherit the page scheme. Keep mint, sky and rose light enough for dark text.

```html
<main data-playroom="midnight" class="lagoon">
  <article class="pr-card pr-stack">
    <h1 class="pr-heading">Night lagoon</h1>
    <a href="#tides">Read the tide book</a>
    <button class="pr-button">Log a sighting</button>
  </article>
</main>
```

```css
.lagoon[data-playroom] {
  color-scheme: dark;
  --pr-canvas: #081d28;
  --pr-paper: #113142;
  --pr-cream: #163e52;
  --pr-edge: #8daebb;
  --pr-ink: #f1ffff;
  --pr-muted: #bfd9df;
  --pr-navy: #dbfbff;
  --pr-blue: #165370;
  --pr-gold: #ffe38e;
  --pr-brown: #162233;
  --pr-sky: #aae4ff;
  --pr-mint: #92f6d8;
  --pr-rose: #ffd1e0;
  --pr-focus: #63ffec;
  --pr-on-secondary: #fff;
  --pr-accent: #174c50;
  --pr-success: #9af4b4;
  --pr-warning: #ffe18c;
  --pr-danger: #ffb5c7;
  --pr-on-danger: #33071c;
  --pr-on-bright: #101b32;
  --pr-counter-ink: var(--pr-gold);
  --pr-link-ink: #98ecff;
  --pr-shade-color: #ffba74;
  --pr-focus-gap: var(--pr-canvas);
  --pr-light: 6%;
}
```

| Property | Check it on |
| --- | --- |
| `--pr-on-bright` | Text on light badges, chips and orbs |
| `--pr-counter-ink` | Digits on dark readouts |
| `--pr-link-ink` | Links, selected edges and checked choices |
| `--pr-on-danger` | Text on destructive actions |
| `--pr-shade-color` | Shading in raised controls |
| `--pr-focus-gap` | The space between the keyboard focus ring and its control |
