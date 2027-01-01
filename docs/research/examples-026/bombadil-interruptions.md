# What happens when a visitor interrupts the page?

We exercised four situations in five [Bombadil fixtures](../../../test/bombadil/README.md). The comparison build was the published 0.26.0 package. For integration we built a temporary archive from `e4455e1` with the source changes from [#65](https://github.com/dills122/playroom/pull/65), [#66](https://github.com/dills122/playroom/pull/66), [#68](https://github.com/dills122/playroom/pull/68) and [#69](https://github.com/dills122/playroom/pull/69). The version string alone cannot distinguish these builds.

## What broke

| Scenario | Reproduction | Outcome |
| --- | --- | --- |
| Focus during a resize | Select seat G, then change from four columns to two. | Focus remained on G while the Tab stop moved to A. [PR #69](https://github.com/dills122/playroom/pull/69) keeps the focused cell in the tab order. The original two clicks passed on replay. Disabled cells remain a separate [issue](https://github.com/dills122/playroom/issues/62). |
| Cancel and retry | Start another trip synchronously from a reset, abort or focus handler. | Cleanup reports idle while the second trip is leaving. From the abort listener it also closes the new modal and restores the first link. [#70](https://github.com/dills122/playroom/issues/70) covers state, dialog ownership and focus. A retry queued in a microtask from reset worked. |
| Child-first mount | Start the innermost picker before the middle and outer boards apply their widths. | In the first two animation frame samples, the horizontal offsets were 30px on the middle control and 129px on the leaf. They settled on sample three. [#71](https://github.com/dills122/playroom/issues/71) tracks the first-frame defect. Refreshing the middle board and then the leaf after mounting removed the drift. |

The nested offsets repeated on 30 fresh loads of 0.26.0 and 30 of the combined candidate. Each batch covered ten loads per engine in Chromium, Firefox and WebKit. With the workaround all 30 comparison loads were aligned from the first sample. These are DOM measurements at animation frames. They do not establish exactly which frames an individual display presented.

The first long trip replay diverged after Escape. A fresh `sync-retry` run reproduced the state mismatch in three clicks. Short independent probes confirmed all three triggers in all three engines. The [standalone targets](../../../test/bombadil/README.md#reproduce-outstanding-issues) preserve both failures and the earlier [automatic refit problem](https://github.com/dills122/playroom/issues/67).

## What held up

- Rapidly replacing the picker, select and output while retaining the tabs preserved the group. Delayed changes from detached fields caused no extra visitor saves in the passing run. Replacing every partner simultaneously is outside this test.
- The motion controller reversed real CSS transitions, settled superseded promises and retained the requested pose after cancellation. An early assertion required a particular order for callbacks delivered together. The public contract only requires each moving panel to reach its destination and signal once. We now check the measured stop positions and counts per panel.
- A negative control exposed an error in the test itself. Moving an entire board kept all its buttons aligned relative to that board. The test now measures board centers against the outer stage as well as checking each hit area.

## Evidence

These counts come from the successful full runs of each fixture. The nested target was rerun after adding the explicit refresh. The trip target defers retries from reset. Both workarounds are fixture code, and both underlying defects remain open.

| Target | Actions | Clicks |
| --- | ---: | ---: |
| `interrupt-trip` | 766 | 735 |
| `interrupt-motion` | 614 | 614 |
| `rapid-swap` | 450 | 368 |
| `grid-resize` | 778 | 389 |
| `deep-layout` | 341 | 341 |
| **Total** | **2949** | **2447** |

All five injected faults triggered their designated property. The five new [scripted journeys](../../../test/bombadil/journeys.mjs) contributed 78 actions per engine, including real viewport resizing, Tab and Shift+Tab. All twelve journeys passed in the three engines. The 32-target smoke run and 163 unit tests passed. Full randomized runs were scoped to this round's five fixtures.

## Implications for the next release

Start with the initial layout of nested boards and cancellation of an in-flight transition. Test the first observable geometry, who owns the active interaction and where focus goes. A final screenshot and a settled controller report would miss both defects. Keep the existing replacement API until a real consumer demonstrates a missing behavior.
