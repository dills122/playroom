# When a scene changes under a visitor

These checks exercise the connections between a drawing, its controls and the space around it. Start with [the fixture guide](../../../test/bombadil/README.md) to run them. Compare a published 0.26.0 consumer with a temporary archive built from `e4455e1` and the three library changes below. The archives use the same version string. Identify them by source revision.

## Findings

| Reproduction on 0.26.0 | What a visitor experiences | Disposition |
| --- | --- | --- |
| Turn a section into its own scope, then choose Sun. | A parent scene changes the child's private dial and visit text. | [#65](https://github.com/dills122/playroom/pull/65) refreshes ownership on scope changes. |
| Lock a fieldset whose commands are mirrored on a map. | The map still offers a button that cannot run. The button in the first legend should remain usable. | [#66](https://github.com/dills122/playroom/pull/66) mirrors the effective native disabled state. |
| Put a 48px target on a 300px canvas in a 210px host. | The target remains 48px tall in page flow. The fitter reports 47px after undoing a scale of 0.7 in floating point. | [#68](https://github.com/dills122/playroom/pull/68) applies only the final scale when reporting. |
| Keep the canvas fixed and shrink a 60px button to 48px in a 270px host. | A button measures 43.2px under a 44px floor while the report still says 54px. Growing it again can leave the screen in page flow. | [#67](https://github.com/dills122/playroom/issues/67) needs a design for remeasurement. Calling `fit.refresh()` after the update is a verified workaround. |

Each small fix has a deterministic regression in its own PR. We replayed the original failing Bombadil traces after applying the relevant fixes. All three passed. The scope and fieldset failures also reproduced with independent scripts in Chromium, Firefox and WebKit. The stale measurement in #67 reproduced in all three engines. The regular `fit-refresh` test uses the workaround. Its `?auto` variant keeps the unassisted failure available for follow-up.

## Combined check

The candidate was packed from the three source changes together. The longer randomized Chrome runs exercised every required interaction in the seven new fixtures. The count includes keyboard actions. Each fixture compares the rendered result against the intended state after the browser has processed the turn.

| Target | Actions | Clicks |
| --- | ---: | ---: |
| `fit-refresh` | 293 | 293 |
| `kinetic` | 247 | 247 |
| `fluid-fit` | 223 | 223 |
| `responsive-board` | 377 | 377 |
| `commands` | 339 | 286 |
| `backstage` | 239 | 179 |
| `scene-scope` | 400 | 400 |
| **Total** | **2118** | **2005** |

- The [fixed journeys](../../../test/bombadil/journeys.mjs) replayed 85 actions in each of Chromium, Firefox and WebKit. All seven journeys passed in every engine.
- All 14 deliberately broken fixtures failed on the intended property. The four-second smoke check passed 26 of 27 on the first combined run. Under concurrent load, `fit-refresh` reached nine clicks of the required ten. It passed on retry with 12 and completed its full run with 293. The gate is unchanged.
- Each fix passed its own local Chromium gallery audit, covering 69 examples, 318 pages at four viewport sizes and 46 fragment routes. Those individual runs do not cover conflicts in generated downloads. Regenerate the starters and verify the archives again when combining PRs.

## What to tackle next

Prioritize the connection between an updated drawing and its outer fitter alongside [grid focus recovery](https://github.com/dills122/playroom/issues/62). Test a keyboard user moving through a board while targets disappear, reappear and resize. A successful transition keeps an enabled entry point, respects the configured floor and emits no extra visitor saves. Layout Lab could show the actual smallest target beside its reported size and flag disagreements after a rehearsal step.

Keep [address recovery](https://github.com/dills122/playroom/issues/63) and [old saves](https://github.com/dills122/playroom/issues/64) as separate acceptance cases. A new randomized test should have a concrete failure to distinguish and an independent way to predict the right outcome. See the [release notes under discussion](v0.27.md) for the earlier gallery work.
