# Playroom 0.16 stylesheet and component audit

## Choosing a styling model

A school club should be able to drop a notebook into an existing page without changing the rest of the site. An illustrated portal still needs utility classes and precise control over layout. The library now supports four ways to adopt the same design.

| Start with | Bring in | What you control |
| --- | --- | --- |
| Tailwind 4 | `tailwindcss`, then `playroom-theme` | Utilities, responsive variants, Playroom utilities and scoped palettes |
| A new HTML page | `dist/playroom.css` | Core components, a browser reset and 506 prebuilt utility selectors |
| An existing site | `playroom-theme/native.css` | Core components and local defaults inside `data-playroom`, without a global reset or utility bundle |
| An existing design language | `playroom-theme/tokens.css` or individual helpers | Your own selectors, markup and build process |

Use Web Components with any of these. For a plain page load `dist/elements.js`. For a bundler import a registration function such as `defineTabs`. For a purely visual card or button, its CSS class is sufficient. The core styles never load the element bundle.

The decision follows three observations.

- [Tailwind Preflight](https://tailwindcss.com/docs/preflight) resets ordinary elements globally. A reset-free entry lets teams keep an existing site's typography, margins and lists. Scoped defaults apply to descendants within an opted-in area.
- [Radix Themes](https://www.radix-ui.com/themes/docs/overview/styling), [Web Awesome](https://webawesome.com/docs/customizing/) and [Open Props](https://open-props.style/) show different ways to make custom properties a public styling tool. Playroom already had palettes, so the missing layer was a discoverable set of role names. Use semantic colors for ordinary controls and literal colors for artwork. CSS Modules, Sass and CSS-in-JS can set the same properties. There is no second theme definition or runtime to keep in sync.
- [Lit’s explanation of shadow boundaries](https://lit.dev/docs/components/shadow-dom/) makes the tradeoff explicit. Light DOM preserves the current Tailwind cascade and makes the buttons, labels and links visible to the host page. It also allows host styles to affect a control. The [Custom Elements Manifest](https://custom-elements-manifest.open-wc.org/analyzer/getting-started/) gives tools a shared description of tags, attributes, events and members.

## Inventory

The audit covered the 43 CSS files under `src`, including individual material sheets. The build extracts actual selector names from the shipped files with Lightning CSS. It links public selectors to guide entries, checks each recipe's stylesheet dependencies and produces the [catalog](../../catalog.json). The [contract tests](../../test/elements.test.cjs) cross-check every referenced `--pr-*` variable and each exposed element. Search the inventory in the [guide](../components/index.html) under **Explore classes, elements, tokens and utilities**.

| Group | Count | Convention |
| --- | ---: | --- |
| Public stylesheet subpaths | 39 | Pick one base, then add only the features you use. `world.css` includes `activities.css`. |
| Component and layout classes | 128 | `pr-` followed by a name. Child parts keep the component prefix. |
| Custom element tags | 150 | All public classes, native aliases and helper hosts. 40 tags have behavior adapters. Other tags apply styling and manage native child associations. |
| Theme properties | 55 | Palette values, semantic roles and scope settings |
| Local overrides | 121 | Per-part parameters, including `--pr-nav-tab`, `--pr-window-edge` and `--pr-picture-blur` |
| Engine-owned properties | 14 | Measured positions, focus, docking and paths. Excluded from public override suggestions. |
| Prebuilt utilities | 506 | Use `catalog.utilities` to verify individual names. Compiling Tailwind remains the path to arbitrary utilities. |

### What changed

- Text that inherited `overflow-wrap: anywhere` could collapse to a letter during sizing. The updated layouts preserve intrinsic word widths, wrap where possible and give wide tables a dedicated scrolling region. Use `pr-data-scroll` with a region name and keyboard focus.
- Dark themes need different roles for a bright background, a heading, a control edge and a link. Midnight uses `--pr-on-bright`, `--pr-counter-ink`, `--pr-focus-gap`, `--pr-shade-color`, `--pr-on-danger` and `--pr-link-ink`. The marquee has its own `--pr-letter-edge` override. Existing Theme Studio v1 JSON can omit new roles.
- Component rules belong to the components layer so utilities can change sizes. The screen fitting constraints are an intentional exception. Putting those constraints into a layer broke existing viewport layouts. The illustration sweep also exposed an unlayered export reset that overrode fitted image widths. The reset now applies only to uncropped images.
- Two older names have context-specific meanings. A stamp button uses `activities.css` and `pr-button`, while a scene stamp uses `scene.css`. The LED counter uses `activities.css`. The project checker handles those cases. The finder can only suggest a default for a bare name.

## Cost in gzip bytes

Measured with Node zlib on each minified file. Each file has its own gzip stream. Optional helpers are paid for only when loaded. The complete element script includes the layout and activity helpers. Use named factories for smaller builds.

| File | 0.15.1 | 0.16.0 |
| --- | ---: | ---: |
| playroom.css | 11,175 | 12,243 |
| native.css | — | 6,194 |
| elements.js | — | 38,787 |
| playroom.js | 888 | 1,024 |
| collection.js | 2,414 | 3,001 |
| progress.js | 1,839 | 2,331 |
| studio.css | 1,253 | 1,614 |
| direction.js | 12,033 | 12,476 |
| world.js | 4,616 | 5,025 |

The core CSS ceiling moved from 11 to 12 KiB to include the palette, text and form changes. The collection and save helpers now cover stale IDs, pending writes and conflicts. Their ceilings are 6 KiB for collection with its CSS and materials and 2.5 KiB for progress. The optional direction and studio pairs have 15 and 4.5 KiB limits. Separate budgets protect the new entries.

## Verification and remaining limits

The check for Midnight exercises all 213 guide states inside their own frames at 390 pixels. It runs axe color-contrast checks and inspects word boundaries. Eleven solid states per palette also have explicit contrast checks across three engines. This does not certify every image, gradient, custom palette, screen reader or device.

An isolated Shwimpcade trial used the site's locked 0.15.0 build and the new package. Both produced 70 pages. The test compared home, games and action at 390 and 1240 pixels. Tile counts, the 15 results for “shwimp's” and the phone filter agreed. The new picture wrapper kept two of eight CSS declarations and removed the inline load handler. It needs one registration call. A first pass made the desktop home page 43 pixels taller when a two-part caption wrapped below its thumbnail. Reserving the caption's minimum word width restored the old layout. The three page heights matched at both widths after that correction. The site's ranking and artwork treatments stayed in place.

The original four-site trial harness and the other three complete projects were unavailable. The [framework fixtures](../../test/frameworks) exercise the reported integration patterns independently. No site-wide deletion estimate is inferred from those fixtures. Simultaneous storage writes require cooperating async writers and Web Locks for serialization. See [data helpers](../data-helpers.md) for conflicts and fallback behavior.
