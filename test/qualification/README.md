# Review a Playroom candidate locally

Use Node 24, npm and unzip. Start in the repository root. This command builds the checked-out files, packs the npm candidate once, installs it in a clean temporary consumer and runs two suites at a time. It does not publish, change a tag or write to GitHub. Framework compilers and other test-only tools can require registry access on first use.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run test:qualify
node test/qualification/review-test.mjs
```

Open **test-results/qualification/index.html** directly in a browser. The report works offline. The overview lists failures and logs. Search **Components** for `pr-picker` to inspect the control's test evidence. **Recipes** opens each copied page. **Visual checks** opens the original size images. **Test sites** links to the recompiled projects. **Manual review** lets you record and export human observations.

The candidate ID is the SHA-256 of the exact npm archive in the report. Every run writes its own `run-*` directory. The index always presents the most recent run, including a failed or interrupted attempt. Preserve the whole results directory before a new run if you need that index for later. Results, local paths and archives stay under the ignored test-results directory. Run one qualification at a time per checkout. After edits to the library or review fixtures, run qualification again before collecting manual evidence.

## Choose a scope

For randomized tests of linked controls, ownership, component lifecycles, saved collections, scene geometry, fitted screens and five real pages, see [Nightly browser exploration](../bombadil/README.md). Its traces supplement the repeatable release checks.

- `npm run test:qualify -- --quick` checks the Midnight lifecycle matrix, standalone pages, independent sites and core suites. The report marks full-only suites as skipped. Use the full run for a release decision.
- `PLAYROOM_QA_SEED=552 npm run test:qualify` changes the deterministic interaction samples. The default seed is 18017. A generated failure includes the seed, shrink path and reduced inputs in the behavior log. Reuse the same seed and source to replay. Fixed regression cases still run.
- `npm run build:astro` uses Node 24, npm, zip and unzip. It builds [Pinecone FM](../../examples/astro-radio/README.md) from an extracted starter. `npm run test:astro` tests the generated site. A full qualification repeats both steps in a temporary directory using the exact archive under review.
- `node test/qualification/visual.mjs` compares the current local build to [the visual references](visual/README.md). The separate `--update` operation writes baselines. Review any changed images explicitly. A new reference is not verification.
- `node test/qualification/behavior.mjs`, `node test/qualification/sites.mjs` and `node test/qualification/docs.mjs` run narrower probes against the current build. Set `PLAYROOM_QA_THEME` to an absolute installed playroom-theme directory to check a different local installation. The full runner supplies it automatically.

## Evidence and limits

| Phase | What runs | How to interpret it |
| --- | --- | --- |
| Executable docs | Every component guide variant's Full page output in Chromium. The CDN prefix resolves to files verified against the installed package. Required scripts and styles come from the installed catalog. Live Web Component recipes run in all three engines. The trail guide also exercises the ZIP, copy path, Tailwind and JavaScript builds. | A loaded page verifies the runnable example. Further interaction checks are listed separately. Missing CSS and classic-script tests remove one dependency at a time from Orbit Scouts. |
| Behavior | Generated postcard actions exercise an independent history model. Search and reader transitions include empty results and focus restoration. Random weekday order tests identity independently of position. Deliberate mutations swap controls and drop a search field. The full matrix runs every tag with four child arrangements, two stylesheets and seven palettes across three browsers. | The tag matrix checks lifecycle and fallback. Only interactive tags receive the additional binding exercises. The report identifies specific journeys separately. |
| Visuals and accessibility | Chromium screenshots, keyboard, axe, selected accessibility trees, forced colors, reduced motion and timed shutter positions. | Region comparisons detect changes against approved images. They cannot decide whether the original art has an overlap, verify continuous playback, or assess speech quality. |
| Release qualification | Install and check public package exports, type declarations, the [three framework apps](../frameworks/README.md), three independent projects and six After School sites. The manual form has a synthetic test which never records human evidence. | Passing automation leaves the physical device, screen reader and paper tasks pending. Export completed notes before navigating away. The form does not persist data. |

The three projects under `sites/` came from independent builds using the package and public guides. Their source and original art are fixtures. The runner runs their build scripts in a temporary directory against the installed package and rejects unexpected requests. The Wigglewater consumer explicitly focuses its drawer opener before opening to cover browsers that leave focus on the document after a pointer click. Keep personal data out of the printable pass. Its bookmark includes the nickname.

## What to keep after a failure

Start with the failing job's text log. A missing dependency should name its source file. For generated behavior preserve the reduced inputs, package digest, engine and seed. For visual failures keep the candidate, comparison and diff images in the run directory. For a manual check record what happened, what you expected and the actual browser and device. Reproduce the problem and add a focused regression before updating any baseline.
