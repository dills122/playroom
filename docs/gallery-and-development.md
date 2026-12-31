# Gallery and development

[Back to the project overview](../README.md)

[Gallery](#take-a-look) · [Design research](#design-research) · [Build and test](#work-on-playroom) · [Measurements](#measure-the-rebuilds)

## Take a look

Start in the [example gallery](https://dills122.github.io/playroom/gallery/) with 69 sites and demos. Search by name, subject or class such as `pr-swatch`. Filter by collection, activity, palette and component. Select a screenshot for a working preview, switch between 375px and 1180px without losing the current activity, or choose **Open site**. Stars stay in this browser where local storage is available. A link such as [all scenes](https://dills122.github.io/playroom/gallery/#?component=scene) opens a filtered collection.

[![Playroom Demo Gallery with search, example previews and saved stars](https://dills122.github.io/playroom/docs/gallery.png)](https://dills122.github.io/playroom/gallery/)

- **[Lady International • After Hours](https://dills122.github.io/playroom/adventures/lady-international/)** lets you explore Catherine’s office and watch three captioned heists. The [build notes](../adventures/lady-international/README.md) show how the picture controls and keyboard directory open the same cases.
- **[After School!](https://dills122.github.io/playroom/after-school/)** collects six illustrated fan sites with 196 pages. [Preview all six](https://dills122.github.io/playroom/gallery/#?collection=After+School) or read the [tour and build notes](../after-school/README.md).
- **[Interactive worlds](https://dills122.github.io/playroom/worlds/)** pairs three working websites with studies of the original layouts. Compare a planetarium, a curiosity cabinet and a TV. Each uses the [worlds helper](interactive-worlds.md) included with Playroom.
The two Astro lessons use the same package archive as Layout Lab. Run `npm run build` followed by `npm run build:starters` with Node 24, npm and zip after a package change. This refreshes the shared archive, both lockfiles, example pages and downloadable projects. Keep the bundled archive in place when installing.

- **[Bubble Bay](../starters/bubble-bay/index.html)** teaches Connected layouts in six steps. Edit [the checkpoints](../examples/bubble-bay/lessons/) or [finished project](../examples/bubble-bay/src/). With Node 24, npm and zip, run `npm run build:bubble-bay` to regenerate the previews, code, drawing kit, Layout Lab JSON and Astro ZIP. Run `npm run test:bubble-bay` to follow the lessons and check the editor handoff.
- **[Moon Mail](../starters/moon-mail/index.html)** starts with an empty Astro page and uses the bundled Playroom package. Edit [the checkpoints](../examples/moon-mail/lessons/) or [finished page](../examples/moon-mail/src/pages/index.astro). With Node 24, npm and zip, run `npm run build:moon-mail` to rebuild the previews, snippets and download, then `npm run test:moon-mail`. Serve the site under `/playroom/` to match Pages.
- **[Pinecone FM](../starters/astro/index.html)** pairs the [Astro source](../examples/astro-radio/README.md) with four working lessons. Run `npm run build:astro` after the package build to regenerate the static site and its ZIP, then `npm run test:astro` to exercise it.
- **[Complete sites](https://dills122.github.io/playroom/sites/)** shows six full projects in HTML, React, Astro, Vue, TypeScript and Vite. The gallery links to authored templates in `test/sites/`. For module-based sites, run a local HTTP server or choose the live site. The file-based gallery includes offline screenshots.
- **[Pond Club](https://dills122.github.io/playroom/starters/field-notes/)** is a two-page CSS starter. **[Radio Club](https://dills122.github.io/playroom/docs/v0.12/)** demonstrates an illustrated radio with nine stations.
- **[Wireframes](https://dills122.github.io/playroom/wireframes/#all)** offers 24 interactive sketches. Choose **Editable** to take a variation into Layout Lab.
- **[ClickZip!](https://dills122.github.io/playroom/web/)** links seven original kids’ websites set in 2000 through 2006. Visit a six-game arcade, a virtual pet island, a cartoon channel and more. [Read the web ring design notes](https://github.com/dills122/playroom/blob/main/web/README.md).
- **[The activity shelf](https://dills122.github.io/playroom/examples/)** includes 15 hands-on websites for learning and family activities. [Browse source by pattern and read the field notes](https://github.com/dills122/playroom/blob/main/examples/README.md).
- **[Theme workshop](https://dills122.github.io/playroom/showcase/)** lets you try the settings, copy layout recipes and components, and export your theme as HTML and CSS.
- **[Story Spinner](https://dills122.github.io/playroom/example.html)** fits a whole example in one HTML file. Spin three clues, change themes and write an opening line. Your draft lasts until you reload or close the page.

| [Tidepool Detectives](https://dills122.github.io/playroom/examples/tidepool/) | [Patchwork Studio](https://dills122.github.io/playroom/examples/quilt/) | [Lantern Lake](https://dills122.github.io/playroom/examples/camp/) |
| --- | --- | --- |
| ![Field guide](https://dills122.github.io/playroom/examples/previews/tidepool.webp) | ![Quilt editor](https://dills122.github.io/playroom/examples/previews/quilt.webp) | ![Packing checklist](https://dills122.github.io/playroom/examples/previews/camp.webp) |

## Design research

The [Docs Field Guide](https://dills122.github.io/playroom/docs/research/docs-field-guide/) compares twelve design systems and tools, records the v0.9 workshop audit and explains the three pilots. Its measurements describe the original v0.9.0 release.

Open the [Kids’ Web Atlas](https://dills122.github.io/playroom/docs/research/kids-web-atlas/) for 50 sites from 1999–2007 or [The CD-ROM Shelf](https://dills122.github.io/playroom/docs/research/cd-rom-shelf/) for 24 games and creative tools. Both guides work locally after cloning or extracting the repository. The [research notes](https://github.com/dills122/playroom/blob/main/docs/research/README.md) pair the references with Playroom examples. External screenshots and archives require a connection.

## Work on Playroom

Use Node.js 22 and npm. From the repository root, run

```sh
npm ci
npm run build
npm test
npm run test:package
npm run test:types
npx playwright install chromium firefox webkit
npm run test:browser
npm run test:engines
npm run test:pages
npm run test:components
npm run test:rebind
npm run test:field
npm run test:build-path
npm run test:after-school -- --npm
npm run test:worlds
```

To review a release locally, use Node.js 24 and run `npm run test:qualify`. Open `test-results/qualification/index.html` for the results. The [qualification guide](../test/qualification/README.md) explains what runs against the packed package, how to repeat a failing sequence and which checks need a person.

GitHub Pages serves the root of `main` with `.nojekyll`. Edit the [homepage](../index.html) and [theme workshop](../showcase/index.html) separately. The shared navigation lives in [site.js](site.js) and [site.css](site.css). Run `npm run build` to refresh public counts, version labels and the library assets. Include regenerated files alongside source changes. The Pages test runs under a local `/playroom/` prefix. After a deployment, `npm run test:pages -- --live` checks the public site. The [CI workflow](https://github.com/dills122/playroom/blob/main/.github/workflows/checks.yml) checks for drift, tests the theme helper and package contents, then runs the demos in Chromium. A second job checks key layout, editor and interaction flows in Firefox and WebKit. Chromium also compares fixed scenes with stored visual references. Browser tests cover five viewport widths from 320 to 1180 pixels, common WCAG A and AA issues with axe-core, and one or more tasks on each site. Automated checks only cover part of accessibility testing.

The npm package includes the CSS sources, standalone build, fonts, optional helpers and Story Spinner. The workshop, gallery, wireframes, research, illustrated demos and tests stay in the repository. Run `npm run test:package` to install the tarball in a temporary project and compile a consumer stylesheet. See the [changelog](https://github.com/dills122/playroom/blob/main/CHANGELOG.md) and [release instructions](https://github.com/dills122/playroom/blob/main/RELEASING.md).

To add a reference page, edit [library.js](https://github.com/dills122/playroom/blob/main/docs/components/library.js). Declare the usage note, keyboard check, file dependencies and markup together. The workshop and guide share [recipes.js](https://github.com/dills122/playroom/blob/main/showcase/recipes.js) and [basics.js](https://github.com/dills122/playroom/blob/main/showcase/basics.js). Run `npm run build` to regenerate the search index, demo links and offline bundles. Use `npm run test:reference` to check both viewport sizes, shared links and downloaded projects.

When adding a demo, update [gallery/catalog.js](https://github.com/dills122/playroom/blob/main/gallery/catalog.js). Run `npm run gallery:previews` with Chromium and the `cwebp` command installed to refresh the screenshots. Run `npm run build` to rebuild the component index, counts and the links shown with scripts disabled. The browser suite checks the links, component index, filters and live previews. The gallery uses the source templates for framework projects and includes interior pages of the After School sites.

### Check the gallery before a release

Run `npm run build` and `npm run build:starters` first. Then rebuild the six independent projects against this checkout with `npm run test:sites -- --publish`. That flag refreshes the local Pages files only. Check them with `node test/sites/live.mjs`.

Run `npm run test:gallery -- chromium`, then repeat with `firefox` and `webkit`. Each run installs the starter archive in a clean project, checks the three ZIPs, compares installed source, styles and fonts, and visits the gallery and its supporting pages at four viewport sizes. Set `PLAYROOM_REPORT` to a JSON filename to keep the per-page results. The Chromium pass also opens every fragment declared in `playroom.routes.json` to verify the resulting view. GitHub runs Chromium for each change and all three engines for release builds.

The public controls keep their last published lockfiles while a candidate is under review. After publication, follow the [installed package procedure](../test/sites/README.md), update the Pinecone FM source pin, install the shared control and run `node test/gallery-upgrade.mjs chromium` for a registry comparison.

## Measure the rebuilds

### Responsive sites in v0.24

[Compare the six sites, rotation checks and bundle sizes](research/examples-024/README.md). Across 24 pages, Playroom now handles the resize work that used to take 25 extra listeners.

### After School in v0.18

Across the same 196 pages, the six sites now use 7,313 fewer bytes of custom CSS and JavaScript (2.9%). The full Web Components bundle grew. [Compare the six rebuilds and their transfer sizes](research/after-school-018/README.md) to see how much each site delivers to visitors.

Try the [trail guide](https://dills122.github.io/playroom/docs/components/#trail-guide) to see how a map, a picker and Previous/Next share a selection. Use Back to restore the previous stop.

### After School in v0.17

We rebuilt six [After School sites](../after-school/README.md) to exercise Web Components on the way into each activity and back. A Chromium crawl found 477 mounted tags across 196 pages. Of these, 169 had behavior controllers on 65 pages. The remaining tags supply presentation. With scripting off, ordinary links reached all 190 interior pages, up from 182.

| Site | Pages | Mounted tags | Controllers | What required site code |
| --- | ---: | ---: | ---: | --- |
| Treehouse | 8 | 23 | 7 | Coordinating the room selection, the Enter link and returning from another document |
| Bedroom | 12 | 33 | 3 | Moving focus from a picture into matching links and carrying colors into a printout |
| Saturday TV | 32 | 99 | 1 | Keeping the schedule and program in sync with Back |
| Nick | 52 | 154 | 154 | Synchronizing the saved list across tabs and searching only visible copy |
| Valley | 58 | 132 | 2 | Switching day and night while keeping the stories and printable artwork usable offline |
| Bureau | 34 | 36 | 2 | Keeping focus on the right case file and preserving a link to every original report |

The changes added 1,444 bytes of custom JavaScript and 856 bytes of custom CSS across all six sites. We compared separate site-owned `.js` and `.css` files, gzipped individually, against the v0.16.6 baseline. HTML grew by 221,902 gzip bytes across all pages, mostly because the Valley now includes its drawings directly in the documents. These are totals for the whole exercise, separate from the shared library and assets.

Use `npm run test:after-school` to repeat the crawl and exercise the six journeys. For static pages, [use the CSS classes directly](web-components.md#choose-an-entry-point) when the tag adds only a style. The examples deliberately load the full registration script to exercise upgrades and reuse the cached file across documents.

### Earlier exercises

[Compare the six Time Capsule sites and gallery](https://dills122.github.io/playroom/docs/v0.11/#comparison) at desktop, portrait phone and short landscape sizes. Run `npm run measure` with baseline commit `a33e698` available locally. Use `npm run compare` to refresh the [measurements](https://dills122.github.io/playroom/docs/v0.11/measurements.json) and tour after building.

| Across the seven pages | Before | After | Change |
| --- | ---: | ---: | ---: |
| CSS declarations | 256 | 233 | −9.0% |
| Minified custom CSS | 7,510 B | 6,802 B | −9.4% |
| Minified custom JavaScript | 7,975 B | 7,777 B | −2.5% |
| Gzip HTML and linked code, shared files counted once | 61,973 B | 65,260 B | +3,287 B |

Camp Firefly saved the most custom JavaScript. Four pages needed some extra JavaScript for their layout settings. The transfer total includes the engine and the expanded gallery catalog. It excludes the three new activities, artwork, fonts and editors. Images show the layout changes separately from the byte counts.

Use `npm run measure -- --v09` for the [v0.9 group](https://dills122.github.io/playroom/docs/v0.9/) and [original totals](https://dills122.github.io/playroom/docs/v0.9/measurements.json).

Use `npm run measure -- --v08` for the prior group against `75bf459`. The [v0.8 comparison](https://dills122.github.io/playroom/docs/v0.8/) covers Saturday Morning TV, Wonder Workshop, Moonbeam, Pocket Planet, Maplewood, Sprout Isles and the gallery. Custom CSS fell from 16,942 to 14,012 bytes and JavaScript from 19,246 to 18,362. Compressed HTML and code grew from 65,998 to 71,932 bytes with shared resources counted once. The 15 new demos are outside the comparison. The gallery includes their catalog entries. [Inspect the raw data](https://dills122.github.io/playroom/docs/v0.8/measurements.json).

### Previous comparison

Use `npm run measure -- --v07` to measure the previous group against v0.6.0. The [v0.7 comparison](https://dills122.github.io/playroom/docs/v0.7/) shows matching desktop and phone screenshots, interactive demos and the [raw measurements](https://dills122.github.io/playroom/docs/v0.7/measurements.json). The three new adventures are outside the seven-page sample.

| Website | Declarations | CSS bytes | JS bytes | Cold gzip bytes |
| --- | ---: | ---: | ---: | ---: |
| [Recess Rush](https://dills122.github.io/playroom/web/rush/) | 17 → 17 | 709 → 709 | 6,256 → 6,021 | 28,044 → 30,393 |
| [ZapTV](https://dills122.github.io/playroom/web/zap/) | 30 → 24 | 1,011 → 766 | 2,617 → 1,431 | 20,554 → 22,729 |
| [Lantern Library](https://dills122.github.io/playroom/examples/library/) | 20 → 9 | 647 → 272 | 2,047 → 548 | 14,928 → 17,051 |
| [Discovery Lab](https://dills122.github.io/playroom/adventures/lab/) | 59 → 33 | 2,093 → 1,355 | 2,399 → 2,304 | 21,039 → 22,894 |
| [Pocket Planet](https://dills122.github.io/playroom/adventures/planet/) | 114 → 64 | 2,828 → 1,804 | 2,656 → 2,490 | 19,617 → 21,512 |
| [Word Express](https://dills122.github.io/playroom/examples/train/) | 32 → 21 | 956 → 638 | 1,341 → 1,357 | 14,496 → 17,240 |
| [Demo Gallery](https://dills122.github.io/playroom/gallery/) | 152 → 120 | 4,113 → 3,395 | 3,645 → 3,316 | 27,017 → 29,793 |
| **Total** | **424 → 288** | **12,357 → 8,939** | **20,961 → 17,467** | **145,695 → 161,612** |

Lightning CSS minifies page styles, literal style attributes and gallery.css. esbuild minifies inline scripts and gallery.js. Custom CSS shrank **27.7%** and custom JavaScript **16.7%**. Roughly 2,324 of the 3,494 saved JavaScript bytes were story arrays moved into HTML. Replacing those arrays with empty arrays in the baseline gives a **6.3%** reduction. Shared scripts and catalog data bring total minified JavaScript from 39,255 to 40,585 bytes.

Cold gzip counts HTML and linked stylesheets and scripts once per site. With shared files counted just once across the group, the total grew from **58,751 to 62,102 bytes** (+3,351). This excludes fonts, artwork, the sticker atlas, HTTP headers and pages inside live previews. The two new stylesheets, combined Showtime script and four individual finishes weigh 5,552 bytes gzipped. Core CSS remains below 11 KiB gzip.

Earlier reports cover [v0.6](https://dills122.github.io/playroom/docs/v0.6/), [v0.5](https://dills122.github.io/playroom/docs/v0.5/) and [v0.4](https://dills122.github.io/playroom/docs/v0.4/). Pass `--v06`, `--v05` or `--v04` after `npm run measure --` to measure those groups against your current checkout.
