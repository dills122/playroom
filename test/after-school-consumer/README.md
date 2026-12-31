# Test After School with an installed package

From the repository root, install the usual development dependencies and Playwright browsers. Then run the following commands.

```sh
npm run build
npm run test:after-school -- --npm
node test/after-school-consumer/measure.mjs f83f846
```

The [temporary consumer](install.mjs) packs the current project and installs that archive in an empty directory, runs the installed checker and removes the directory on exit. To reuse a clean installation, set `PLAYROOM_CONSUMER` to the absolute path of the consuming project. The [lockfile](package-lock.json) pins the public version used for [gallery checks](../../docs/research/examples-023/README.md). Reproduce the original 0.17.0 control at commit `f83f846`.

The [browser test](../after-school.mjs) verifies the installed version matches the repository and [serves](../worlds/server.mjs) all `dist/` and `fonts/` URLs from that installation. A missing file returns 404. Use `npm run test:after-school` for the repository build or `npm run test:after-school -- --npm chromium` for a quicker package run.

All three engines exercise the main journeys. Chromium additionally visits every page with and without scripts. It checks component startup, ordinary link reachability and [a layout dependency](layout.mjs). At a desktop width it temporarily disables package stylesheets. At least one visible world, sidebar or workspace with two rendered children outside navigation or footer must lose its grid or flex display. The test restores the styles immediately. This detects a decorative wrapper with no layout responsibility. It cannot establish visual quality or rule out every duplicate rule.

[The comparison script](measure.mjs) needs a checkout with the requested tag and the repository’s esbuild dependency. It counts source bytes recursively in the six site folders, including untracked CSS, JS, MJS and HTML. Keep scratch files elsewhere. HTML includes inline art, attributes and embedded data. CSS and JS totals count standalone files only. For a formatting check it also minifies each stylesheet and script separately with the same esbuild version on each side. Standalone image, font and audio files are counted separately. See the [field notes](../../docs/research/after-school-018/README.md) for interpretation.

To reproduce the [first-load estimate](transfer.mjs), run `node test/after-school-consumer/transfer.mjs <old-checkout> <old-package> . <current-package>` from this checkout. Use a copy of the sites at `f83f846` and the absolute paths to each installed `node_modules/playroom-theme` folder. The script adds a gzip stream for the HTML and each local stylesheet or script linked by the home page. This comparison excludes fonts, images and HTTP headers.

## Verify the fixes

Run `npm run build` followed by `npm run test:rebind`. The two original reproductions now run against the built files in Chromium, Firefox and WebKit, with extra checks for genuine overlap, changed focus and recovery. To exercise an installed tarball instead, set `PLAYROOM_CONSUMER` to the absolute path of the consumer project containing `node_modules/playroom-theme`. The installed version must match the working package for `npm run test:after-school -- --npm`.

The sequence fixture checks both refresh and reinsertion of a plain or illustrated button. A sequence that reached the final report must recover its ordinary Next desk label. The composition fixture measures 600 → 300 → 600px with two links. The original and guarded selectors must both recover without losing focus.
