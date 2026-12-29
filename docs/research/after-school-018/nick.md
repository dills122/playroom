# Nick · Playroom 0.18 field test

[Open the portal](../../../after-school/nick/index.html) · [Visitor notes](../../../after-school/nick/NOTES.md) · [Original field test](../after-school-field-test/nick.md) · [Catalog options](../../catalog-options.md)

**I would ship these three changes.** The new catalog options let me delete both the shadow copy of the search records and the code that checked restored form values. The favorite control now fits a real action label without a site-specific size override. The clearest win came when I followed a search result, went Back and got the right list for the text still in the box.

I started from the 52-page Nick site at `f83f846` in the worktree on top of `758f562`. Before editing, I compared the site with the saved baseline. For the final checks, the local server used the installed `playroom-theme@0.18.0` tarball at the same relative distribution paths as GitHub Pages. I compared the five stylesheets, two scripts and Fredoka font served to the browser with the installed files byte for byte.

## What Playroom took over

### 1. Matching the words a visitor can see

[Home](../../../after-school/nick/nick.js#L40) passes the actual show objects to the catalog. [Search](../../../after-school/nick/departments.js#L48) uses the 58 original records and limits matching to `name`, `section` and `info`. The renderer can still use the ID and URL. The former `searchIndex` function projected each record into a new object and needed a Map to get the source back.

```js
catalog.options = {
  items: shows,
  search,
  searchFields: ['name', 'blurb', 'title', 'info'],
  rankBy: 'name',
  restoreOnShow: true,
  empty: $('#empty'),
  render,
  change
}
```

That is the home configuration with the two callbacks abbreviated. I tested the following comparisons in Chromium by removing only the named option in a local browser response. The other column is the unmodified rebuild. The previous site already hid the metadata with its own code.

| Query and page | Without `searchFields` | With `searchFields` |
| --- | ---: | ---: |
| `html` on Search | 58 | 0 |
| `Luna` on Search | 8 | 2 |
| `Fin & the Fins` on Search | 7 | 1 |
| `f05d9f` on Home, a color | 1 | 0 |
| `sidewalk in july` on Home, a puzzle answer | 1 | 0 |

The two Luna results contain Luna in their displayed text. Matching every show tag would be a different editorial choice. Searching for `lunas` or `Lúna` still found Luna’s Locker on Home in all three engines. The [matching code](../../../src/collection.js#L299) preserves the same normalization. Restricting search fields only changes the results. The puzzle answers are still delivered to the browser.

### 2. Back and restored filters

[Games](../../../after-school/nick/departments.js#L8), Home and Search now opt into [`restoreOnShow`](../../../src/collection.js#L207). I removed `restoreCatalog` and its three call sites. The remaining `pageshow` listener concerns shared favorites.

At 375px I followed a result and went Back on each page. The numbers are visible items after navigation. I disabled only `restoreOnShow` in the second Chromium run.

| Starting action | Chromium | Chromium without option | WebKit | Firefox |
| --- | --- | --- | --- | --- |
| Filter Games to Action | Action · 1 | Action · 9 | Action · 1 | Cleared · 9 |
| Type Luna on Home | Luna · 1 | Luna · 9 | Luna · 1 | Cleared · 9 |
| Open Search with `?q=Fin` and replace Fin with Luna | Luna · 2 | Luna · 6 | Fin · 6 | Fin · 6 |

The package follows what the browser restores. It does not persist drafts. In each normal run I sampled the visible count before asking the controller for a fresh update. The two counts agreed. Direct links like [Slime Surf](../../../after-school/nick/games.html#game-fin) still need Nick’s rule for clearing a category that hides a requested game.

### 3. A favorite button with room for text

[The show toolbar](../../../after-school/nick/show-fin.html#L64), the directories, episode guides and the [profile dialog](../../../after-school/nick/nick.js#L76) use `<pr-favorite variant="label">`. I deleted the local width, aspect ratio, font, padding and pressed-color exceptions. The [label style](../../../src/collection.css#L244) applies to the native button. In Chromium on Fin’s page the unpressed label measured 130 × 44px with 126px of content fitting its 126px client width. Removing just the variant gave a 44 × 87px button with 68px of content in a 40px client width.

The 44px target takes more space than the old 30px desktop or 38px phone override. At 1024px Fin’s page grew by 14px and Shows by 70px. I accepted that cost. The accessible name stays tied to the show as the star and pressed state change. Nick still decides which show to save, where focus lands after removal and when to refresh another tab.

## What changed in the site files

These are uncompressed bytes for all 52 documents, the two local stylesheets, three scripts and local artwork. The table excludes notes, shared Playroom files and fonts. I counted each file once in each tree.

| Files | Field test | 0.18 rebuild | Change |
| --- | ---: | ---: | ---: |
| CSS | 20,652 | 20,239 | −413 |
| JavaScript | 12,413 | 11,490 | −923 |
| CSS and JavaScript | 33,065 | 31,729 | −1,336 |
| HTML | 778,116 | 440,086 | −338,030 |
| HTML, CSS and JavaScript | 811,181 | 471,815 | −339,366 |
| External SVG | 1,038 | 15,813 | +14,775 |
| All four file types | 812,219 | 487,628 | −324,591 |

**Most of the reduction came from removing duplicate drawings across templates.** I moved nine portraits and eleven props into reusable files such as [Fin](../../../after-school/nick/art/fin.svg) and [his life preserver](../../../after-school/nick/art/fin-prop.svg). The [portrait strip](../../../after-school/nick/index.html#L93) uses image alt text inside native links. Each show, episode, feature, directory and schedule now reuses the same files. The wave and its preview still share one inline drawing so the poll can recolor both. I kept the logo inline so its lettering still uses Playroom’s display font.

There is a first-visit tradeoff. Counting each distinct local file referenced by the homepage once, including the HTML itself, gives 42,106 bytes before and 45,931 after. The page references nine more image files. This is a source-size comparison. It does not establish a download or speed improvement. Reusing the files helps maintenance even without a browser cache.

My first extraction also caused a layout jump. At 375px, holding back the art requests until after layout made the TV page grow by 228px when they arrived. [Reserving the square ratio](../../../after-school/nick/nick.css#L34) kept the measured heights stable on Home, Shows, Fin’s profile, his second episode, TV, Search and his interview in the same Chromium test.

## Checks and remaining work

- The installed `playroom check after-school/nick` passed. The two edited scripts passed Node syntax checks. I compared text and the ordered link destinations of each baseline document with its replacement. The 1,982 static anchor destinations and page text matched. A comparison of distinct SVG shape tags found the same 144 before and after.
- In headless Chromium, Firefox and WebKit, I checked every page at 320 and 1024px, with and without scripts. All 52 were reachable from Home through visible links at 1024px in both modes. Every image loaded and no document overflowed horizontally. Ten representative pages also passed at 375, 640, 641 and 781px.
- All three engines exercised Games filtering and a hidden game target, portrait wrap, keyboard navigation from Fin to his second episode, airtime and interview, the eight puzzle answers, five-wave run, wipeout, retry, all four poll choices, search and reset at 320 and 1024px.
- At 320px I blocked a save in the profile dialog, checked that the warning appeared inside it, restored storage and saved a different show. Both arrived in myNick in a second tab. Keyboard removal focused the next star and then the directory link. Saving all nine and reloading restored nine pressed states in each engine.
- Seven Chromium print-to-PDF comparisons retained the same extracted words and footer. The home frame, portrait band and wave stayed at 844px wide, 71px tall and 670 × 248px respectively at a 1024px viewport. The 375px wave remained 369 × 137px.

**Release assessment.** I found no blocking defect in the three new APIs used here. The [new examples](../../catalog-options.md) correctly explain the distinction between restoring a value and matching what the browser provides. I would keep the three Back cases above as regression tests, particularly the nonempty URL query. The next useful addition for this design would be a documented strip recipe for linked portraits cropped to a compact height. The [existing strip rules](../../../src/collection.css#L132) supply the columns. Nick still owns the 49px crop and how many portraits are visible.

I kept the single-dialog readiness event and the wrapping sequence. The launch button depends on one controller and every sequence change must reposition the portraits. I did not exercise multi-controller readiness, silent selection, picker changes, physical devices, screen readers or physical printing. The shared suite is a separate check.
