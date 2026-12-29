# After School against the npm package

From the repository root, install the usual development dependencies and Playwright browsers. Then run the following commands. The consumer is private and has just one dependency.

```sh
npm ci --prefix test/after-school-consumer --ignore-scripts
npm run check --prefix test/after-school-consumer
npm test --prefix test/after-school-consumer
node test/after-school-consumer/measure.mjs v0.17.0
```

The [lockfile](package-lock.json) pins the npm tarball and integrity. The [browser test](../after-school.mjs) verifies the installed version and [serves](../worlds/server.mjs) all `dist/` and `fonts/` URLs from that installation. A missing file returns 404. The six actual examples keep their ordinary Pages paths. No files in the repository build need replacing. Use `npm run test:after-school` to run the same checks against the repository build, or `npm run test:after-school -- --npm chromium` for a quicker npm run.

All three engines exercise the main journeys. Chromium additionally visits every page with and without scripts. It checks component startup, ordinary link reachability and [a layout dependency](layout.mjs). At a desktop width it temporarily disables package stylesheets. At least one visible world, sidebar or workspace with two rendered children outside navigation or footer must lose its grid or flex display. The test restores the styles immediately. This detects a decorative wrapper with no layout responsibility. It cannot establish visual quality or rule out every duplicate rule.

[The comparison script](measure.mjs) needs a checkout with the requested tag and the repository’s esbuild dependency. It counts source bytes recursively in the six site folders, including untracked CSS, JS, MJS and HTML. Keep scratch files elsewhere. HTML includes inline art, attributes and embedded data. CSS and JS totals count standalone files only. For a formatting check it also minifies each stylesheet and script separately with the same esbuild version on each side. See the [field notes](../../docs/research/after-school-field-test/README.md) for interpretation.

## Run the two open regression cases

Run `node test/after-school-consumer/sequence-refresh.mjs` separately. This diagnostic exits with a failure on 0.17.0. It loads the installed script with a single sequence and a button, selects the last item, refreshes and selects the first item. The button should say “Next desk” and open the second item. The action works but the caption still says “Final report”. The normal bureau route does not refresh the controller at that point. It checks refresh and removal followed by reinsertion with both a plain button and a labeled icon button.

Run `node test/after-school-consumer/composition-recovery.mjs` to measure recovery from a narrow directory. Each browser tests 600 → 300 → 600px with two anchor links. The unguarded fallback width rule prevents recovery in 0.17.0. With `[data-fallback]:not([data-arranged])` the first link retains focus and both links return to their original positions.

Both commands exit nonzero on the pinned version. Keep them separate from the green browsing tests until the fixes are available.
