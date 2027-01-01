# What changed across 69 sites on Playroom 0.26.0

[Review all 69 sites and their source](sites.md) · [Recalculate the totals](measure.cjs) · [Reproduce the postcard issue](postcard.mjs)

We upgraded eight npm projects from 0.25.0 to 0.26.0, rebuilt the six standalone sites and revisited all 69 gallery entries. The other two projects are [After School’s shared installation](../../../test/after-school-consumer/package.json) and the [Pinecone FM Astro tutorial](../../../examples/astro-radio/package.json). Pinecone FM is a separate consumer outside the gallery count. The remaining examples already used the repository’s distribution. We tested them against the published package and changed how their controls work together.

The library source and distribution stayed unchanged. The comparison starts at the repository’s **v0.26.0 tag**. It measures what a developer could simplify using the public release, including local refactoring.

## What got smaller

| Authored source | Before, bytes | After, bytes | Change | Nonblank lines removed |
| --- | ---: | ---: | ---: | ---: |
| JS and TypeScript | 670,127 | 660,478 | −9,649 | 328 |
| CSS | 399,206 | 395,337 | −3,869 | 157 |
| Templates and markup | 2,369,933 | 2,375,125 | +5,192 | — |
| **Combined** | **3,439,266** | **3,430,940** | **−8,326** | — |

JS, TypeScript and CSS fell by **13,518 bytes (1.26%)** and **485 nonblank lines (2.14%)**. Counting markup, total source fell by 0.24%. Across the 69 sites, 49 had less JS and CSS, 18 had more and two were even. Those site counts exclude shared files. The totals below include each shared file once.

| Collection | Sites | JS/TS change | CSS change | Markup change | Net bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| Adventure | 17 | −2,504 | −3,462 | +1,881 | −4,085 |
| Complete sites | 6 | −2,114 | 0 | +33 | −2,081 |
| Time capsule | 12 | −2,184 | 0 | +924 | −1,260 |
| Starter | 2 | +183 | −586 | −17 | −420 |
| After School | 6 | −722 | 0 | +322 | −400 |
| Activity | 15 | −1,611 | 0 | +1,381 | −230 |
| Worlds | 3 | −498 | 0 | +285 | −213 |
| Web ring | 8 | −199 | +179 | +383 | +363 |

### Where Playroom helped

- **Nested components.** [Gasworks Radio](../../../test/sites/gasworks-radio/src/pages/Desk.vue) uses Vue’s `@pr-change.self` on the split pane and its nested tabs. Restoring a position stays silent. Changing an hour cannot save a pane width. The [regression check](../../../test/sites/gasworks-radio/check.cjs) observes real storage writes.
- **Focus after deletion.** [Hut to Hut](../../../test/sites/hut-to-hut/src/scripts/huts.js), [Heather Hives](../../../test/sites/heather-hives/src/jobs.js) and [myNick](../../../after-school/nick/departments.js) all express the same policy with `focusOnRemove`. The site chooses the fallback when its last result disappears.
- **Readiness.** [Rindbook](../../../test/sites/rindbook/src/main.ts) listens to typed tab events and restores through a ready controller. [Playhouse](../../../after-school/playhouse/valley.js) enables independent groups as they become available. Neither needs to infer changes by reading the rendered tab state.
- **One owner per interaction.** [Weather](../../../examples/weather/index.html) links its day picker and menu. [FFFBI](../../../after-school/fffbi/bureau.js) uses one binding for three file launchers. [Cone Six](../../../test/sites/cone-six/src/glazes.tsx) keeps its React portal and lets the catalog filter saved glazes.
- **Shared behavior.** The Web ring retired its 1,446-byte navigation and persistence script. Playroom now handles panel focus and save slots. Per-site validation and storage notices cost some of that saving. ClickZip also gained multi-word search. Recess Rush preserves the order in which people saved their games.

A typical policy now fits in one option, as in Hut to Hut.

```js
focusOnRemove: ({ next, previous }) => next || previous || only,
```

### What belongs with the examples

The largest CSS gains came from sharing the [adventure footer](../../../adventures/footer.css), [quiz map styles](../../../adventures/quiz-map.css) and [Pond Club notebook](../../../starters/field-notes/notebook.css). The [quiz map](../../../adventures/quiz-map.js) and [twelve boards](../../../capsule/club.js) also share setup. This is ordinary reuse within related designs. Counting the removed copies without the shared replacements would overstate the improvement.

Keep the Treehouse door timing, Lady’s case data and films, TV channel history, game scoring, artwork and print formats local. The cost of these features tells us little about the usability of a generic control. The six independent consumers all shed JS/TS. Their combined 2,114-byte reduction is the clearest signal for the public API.

## What to do in v0.27

1. **Make linked addresses recover after a burst.** Bombadil caught the postcard’s selected picture and URL disagreeing. With Chromium’s normal navigation protection, both the original and updated site failed on the 201st rapid change. The image, alt text, selected thumbnail and counter agreed. The address stayed on Harbor while the UI moved to Moon in the deterministic run. Investigate coalescing replaceable writes and checking the final address after a quiet period. Test that Back, a later user navigation or disposal cancels any stale work. Keep deliberate history entries under the caller’s control.
2. **Make save and collection restoration predictable.** [FizzFrenzy](../../../web/fizz/index.html) exposed a conflict. A strict `sets` field rejected the entire legacy array `[0, 2, 2, 11]` before the collection could remove duplicates and retired IDs. We retained the original array field and let the collection clean it. The [test](../../../test/collections.mjs) checks the first subsequent write as well. Document the tradeoff with cross-tab set merging. Prototype an explicit migration step before validation, with tests that leave a failed migration’s original save intact.
3. **Teach first render and subsequent changes together.** Show initial render, restore, user action, repeated activation and teardown in one small example for each control family. A catalog needs an initial update while a picker can select silently. An early pass left the Volt Vault binder blank on restore. Pair the classic examples with host-only events in TypeScript, Vue and React. Check the classic picker’s optional callback against its type declaration.
4. **Test focus when a choice becomes unavailable.** Removal works well. Disabling the current seat, rock or route stop still requires local focus management. Try skipping unavailable neighbors in a grid with an explicit fallback. Test the middle, edges, last available item, reset and native Tab behavior before expanding the API.
5. **Show both fit modes in Layout Lab.** Moving a standalone fit into `direction` changed the scale of Lagoon, Scoops and Wind. The [shared board setup](../../../capsule/club.js) now explicitly requests `fit: { mode: 'contain', smart: false }` for fixed artwork. Show the effective fit policy beside the preview and export it explicitly. Compare phone portrait, short landscape and wide desktop before saving.

The most useful next experiment is to give a new developer a saved catalog, nested tabs and a linked picture strip. Ask them to restore a legacy record, remove a focused item, reload a deep link and handle Back using the public docs. Track the number of special listeners, timers and manual focus queries they needed.

## Verification and limits

- All eight installs resolved to 0.26.0. The six locked builds passed their checks and the local copies passed the device checklist automation. Pinecone FM passed in all three engines. Three Astro starter archives and the bundled Lady International script matched the release checks.
- Chromium, Firefox and WebKit each opened 318 pages at 1366 × 768, 375 × 740, 740 × 375 and 320 × 568. All 3,816 page and viewport combinations passed load, title, visible-content and horizontal-overflow checks. Chromium also opened 46 declared fragment routes. These are smoke checks. They do not exercise every action.
- All 163 unit tests passed, along with browser journeys, visual baselines, Worlds, Pages and After School checks. Recess Rush and FizzFrenzy were rechecked after the last edits at all four sizes in all three engines, including saved order and legacy prize redemption.
- The local before/after comparison covered 69 homepages at 1280 × 810 and 375 × 745 in Chromium with fixed time, seeded randomness and reduced motion. Of the 138 pairs, 134 had no pixels exceeding a 24-level per-channel RGB difference. The largest change was 0.22% around Kit’s menu. No visual baselines were replaced. Physical phones, printers and live screen reader sessions remain unverified.
- Bombadil passed radio, library and weather. **Postcard still fails at burst speed.** The separate paced check passed 220 changes at 180 ms intervals. The 14 ms stress check below deliberately exits with a failure on the first mismatch. The randomized test and browser protection remain in place.

## Reproduce the results

Run from the repository root with the v0.26.0 tag, installed development dependencies and Playwright browsers. The locked build flag copies passing output into the local `sites/` directory. It has no remote deployment step.

```sh
npm ci --prefix test/after-school-consumer
npm run test:sites -- --locked --publish
node test/sites/live.mjs
npm run build
npm test
node test/starter-archive.mjs
npm run test:astro
node test/browser.mjs
node test/visual.mjs
npm run test:worlds
npm run test:pages
for engine in chromium firefox webkit
do
  node test/gallery-upgrade.mjs "$engine"
done
node docs/research/examples-026/measure.cjs
node docs/research/examples-026/postcard.mjs
```

Run the two stress checks separately.

```sh
PLAYROOM_THEME="$PWD/test/after-school-consumer/node_modules/playroom-theme" npm run test:bombadil -- --suite examples
node docs/research/examples-026/postcard.mjs --burst
```

The [measurement script](measure.cjs) compares the working tree against the tag, including new source files. It uses the [gallery catalog](../../../gallery/catalog.js) to identify site roots and reads the authored projects under `test/sites` for the six built copies. It counts UTF-8 bytes, including whitespace and comments. Script and style bodies count toward their respective languages, Astro front matter counts as JS/TS and JSX counts with its containing file. Template expressions and JSON embedded in markup stay with the template. The counts exclude dependencies, generated site copies, the compiled office bundle, media, package metadata, tests and build configuration. The counts describe source maintenance. They do not measure transferred page weight.
