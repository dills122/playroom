# What changed in the treehouse with Playroom 0.19

[Open the treehouse](../../../after-school/sector-v/index.html) · [Test interactions in Layout Lab 6.0](../layout-lab/interactions.html) · [Try the loading lesson](../../../starters/loading/index.html)

Start with **Cutaway**, then immediately press **Exterior**. Try again while the doors are halfway open. Select the command center, follow **Enter** and use Back. Narrow the window until the Enter link moves down to the lawn.

The treehouse is the integration. Five more sites kept their existing code. We exercised their normal journeys and temporarily attached the new helpers in browser tests to find out where the same APIs fit a different design.

## Who does what

| Task | Playroom | Treehouse |
| --- | --- | --- |
| Move a split door | [coordinateMotion](../../motion.md) groups the two panels, cancels stale completions and reports stops. | [plans.js](../../../after-school/sector-v/plans.js) chooses the sequence. [field.css](../../../after-school/sector-v/field.css) draws the movement. |
| Keep Enter reachable | [safePlacement](../../connected.md#keep-an-attached-link-reachable) measures the link against the selected center, neighboring controls and protected regions. | [plans.js](../../../after-school/sector-v/plans.js) names a safe patch of lawn and provides a second link in the text panel. |
| Travel between pages | [travel](../../travel.md) handles participating links, pending writes, cancellation, recovery and focus. | [transit.js](../../../after-school/sector-v/transit.js) owns the camera, sound and shutter effect. The room destinations remain real URLs. |
| Resume a visit | [saveSlot](../../../after-school/sector-v/file.js) stores the field file. | The site understands the previous record format, recognizes zero as a valid choice and suggests an unvisited room. |

The placement policy is supplied to the existing Connected board. Here is the attachment from [the actual map](../../../after-school/sector-v/plans.js).

```js
attachments: [{
  element: flag, offsetY: .3,
  placement: window.Playroom?.safePlacement?.({
    alternatives: [{ name: 'lawn', x: .81, y: .82 }],
    fallback: enter,
  }),
}],
```

The numbers describe a spot in the illustration. They stay the same as the drawing scales. The designer chooses that spot because the engine cannot infer that a patch of grass is expendable.

## What the checks found

- **Reversals.** We reversed the sweep at about 90, 240 and 510 ms in Chromium, Firefox and WebKit. Across nine trials every hatch closed. No stop cue fired for a hatch whose sampled transform never moved. This measures callback timing. We did not listen to the effects or test speaker latency.
- **Placement.** Six rooms at 16 widths from 320 to 1440 CSS pixels across three engines gave 288 checks at a viewport height of 1000 pixels. In 135 checks the link followed the room. In 153 it used the lawn. Every center remained clickable, the link was at least 44 pixels tall and it covered no other room. The previous hand-tuned breakpoint also kept these centers usable. The gain is a reusable measurement and a way to explain the choice.
- **First paint.** A check after two frames missed a WebKit problem. Revealing an initially hidden Enter link could leave it at the wrong position until the next frame. [The regression](../../../test/placement19.mjs) checks the result immediately after the visibility change reaches observers.
- **Fast resize.** A link could stay detached if the viewport shrank and expanded before the board committed its new width. The policy now observes the board as well as its attachments. A repeated test puts focus on a planner link, narrows to 313 pixels, checks focus in the directory and immediately restores 1024 pixels.
- **Old saves and interrupted trips.** [The room tests](../../../test/sector-v.mjs) cover existing field files and restricted storage. [Journey tests](../../../test/treehouse.mjs) cover Escape, delayed navigation and Back. [Travel tests](../../../test/travel19.mjs) exercise cancellation, failing writes and ordinary links.

## What happens if a helper is missing?

We blocked one classic script per fresh load at 390 × 1000 in Chromium, Firefox and WebKit. The results agreed in all three engines.

| Script blocked | What changed |
| --- | --- |
| `motion.js` | The six groups opened together. With Playroom they started 83 ms apart, from 0 to 415 ms. |
| `placement.js` | The first test showed the unpositioned Enter link covering each selected room’s center. The site now omits the floating link in this case and keeps the text route. With Playroom both routes are available. |
| `travel.js` | No Cancel control received focus on departure. The anchor keeps its normal URL. With Playroom the Cancel button received focus immediately. |

The [room checks](../../../test/sector-v.mjs) also follow Field File from a room, verify that the destination has no self-link and check the saved count after leaving. This exposed a separate source of custom work. The seven interior pages each repeat the same navigation markup. A shared example template could generate the current tab and omit the duplicate shortcut at build time.

## What transferred to the other sites

| Existing site | Isolated experiment |
| --- | --- |
| [Bedroom](../../../after-school/barbie/index.html) | [Add a planner link](../../../test/placement19.mjs), transfer focus on resize, reopen the style dialog and follow the planner link. |
| [Saturday TV](../../../after-school/kids-wb/index.html) | [Change the channel](../../../test/paired-motion19.mjs) through several linked controls in rapid succession. |
| [Playhouse](../../../after-school/playhouse/postcards.html) | [Switch postcard designs](../../../test/paired-motion19.mjs), leave and return without replaying a user cue. |
| [Nick](../../../after-school/nick/games.html) | [Travel through the catalog](../../../test/trip-sites19.mjs) with favorites and Back. |
| [FFFBI](../../../after-school/fffbi/index.html) | [Start in a native dialog](../../../test/trip-sites19.mjs), cancel a trip and follow a case link. |

A linked picker can change without firing another user event. Wire the feedback to the shared selection path and keep restoration silent. Give exactly one mechanism responsibility for navigation on each link.

## Cost

The baseline was the local treehouse with the revised hatches just before this integration, using the 0.18.0 package. This is a different starting point from the [earlier six-site rebuild](../after-school-018/README.md). Raw totals include all local JS and CSS in Sector V. They exclude HTML, the library, fonts and images.

| Raw site files, bytes | Before | 0.19 | Change |
| --- | ---: | ---: | ---: |
| JavaScript | 44,770 | 44,707 | −63 |
| CSS | 12,744 | 13,186 | +442 |
| Combined | 57,514 | 57,893 | +379 |
| Transition JS and CSS alone, included above | 12,257 | 11,640 | −617 |

These numbers include the Field File navigation cleanup. Including all eight HTML files, the combined size goes from 120,142 to 120,016 bytes (−126). The extra field-file handling, accessible navigation and progress UI offset the reduction in transition and map code. The strongest case for these helpers is sharing behavior and testing its failure modes.

[Homepage transfer calculation](../../../test/after-school-consumer/transfer.mjs) sums gzip bytes for the HTML and each directly linked CSS and JS file once. It excludes fonts, art, caching and HTTP overhead. The treehouse rose from **88,269 to 98,621 bytes** (+10,352). The three optional classic scripts account for 6,658 bytes, and the existing progress helper adds 3,548. Four other homepages each fell by 207 bytes from a smaller shared elements bundle. Saturday TV also uses linked controls, so its net decrease was 100 bytes after the change callback added 107 compressed bytes. Choose individual helpers when possible.

## Recheck the candidate

Run `npm run test:qualify` for the packed consumer, including the [six site journeys](../../../test/after-school.mjs), [interaction tests](../../../test/motion19.mjs), [Lab export](../../../test/lab6.mjs) and [loading example](../../../test/loading19.mjs). The placement sweep and instrumented reversal counts above are additional local measurements. The automated suite uses browser engines. A physical phone, VoiceOver listening session and first-time author study remain open.
