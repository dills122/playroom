# Release review · 0.19.1

This is a local review of the open issues. The issue tracker remains unchanged.

- [#19 · Cutaway edges](https://github.com/dills122/playroom/issues/19). The two command shutters shared a 3-unit vertical strip and the hangar shutters shared a 3-unit horizontal strip. Both pairs now meet on a single fixed coordinate. The [treehouse check](../../test/treehouse.mjs) measures both seams, pauses all eight leaves at the start of each direction and compares the closed and open frames. Check with motion on and reverse a sweep halfway through it.
- [#16 · After School trials](https://github.com/dills122/playroom/issues/16). Compare the [0.17 fixes](../../CHANGELOG.md#0170--interactive-worlds), [0.18 field report](after-school-018/README.md) and [0.19 tests](after-school-019/README.md) with the original tasks. Sequence content, picture visibility, selection, empty filters and composition recovery received changes. Follow up separately on project-wide URL checks, durable TV deep links, small artwork and manual device tests. The five temporary helper experiments still need production integrations.
- [#6 · Four-site trials](https://github.com/dills122/playroom/issues/6). Web Components, picture loading, Midnight, saved records, the checker and explicit registration have shipped. See [data ownership](../data-helpers.md) and [registration](../web-components.md). Do not mark every trial verified without reproducing the original consumer journeys, including simultaneous writes and stale records.
- [#5 · Editor distribution](https://github.com/dills122/playroom/issues/5). Keep Marketplace identity, extension publishing and editor release automation separate from npm.

Manual follow-up remains a physical phone check, live screen reader listening and a first-time author working exclusively from the package and docs.
