# Web Component regression lab

These Playwright diagnostics include the release checks. Run them from the repository root after installing the project's development dependencies and the Chromium, Firefox and WebKit browsers. They work with an unpacked npm archive as well as a built checkout. Keep the same tests when comparing two packages.

The published 0.16.0 build has known failures. The probes return nonzero on a regression so a new baseline cannot silently bless one. CI runs the Midnight matrix, the live examples and the behavior tests alongside the main browser suites. See [the 0.16.0 results](./results-016.md).

## Run the suite

```sh
# Replace . with a built directory containing catalog.json, dist/ and fonts/.
target=.
npm run test:components
node test/web-components/audit.mjs chromium "$target" test-results/quick --quick
node test/web-components/audit.mjs chromium "$target" test-results/matrix
node test/web-components/audit.mjs firefox "$target" test-results/matrix
node test/web-components/audit.mjs webkit "$target" test-results/matrix
node test/web-components/actions.mjs "$target"
node test/web-components/viewport.mjs "$target"
node test/web-components/transitions.mjs "$target"
node test/web-components/listening.mjs
```

- **Matrix.** The quick pass uses Midnight. The full pass reads every preset from the target catalog, with each of the two base sheets, relevant add-ons and real fonts. It builds four pages per combination with empty hosts, plain text, spans and configured light DOM. A separate browser context disables JavaScript on the configured page. Output includes each tag's display mode and dimensions before and after registration, diagnostics, keyboard order, an accessibility snapshot and lifecycle results. A new release may need corresponding new fixtures.
- **Safety.** Each page has a Node deadline. A host that keeps emitting setup events is disconnected at event 13 and recorded as a failure. This lets other tags finish. An expected `pr-error` on invalid input is a diagnostic. A native wrapper accepting the wrong content silently is a failure. Some raw hosts need data or have no content requirement. Review those records individually.
- **Keyboard.** The matrix traverses a real page with Tab or WebKit's Option + Tab, checks the end sentinel and looks for extra wrapper stops. A static tag or closed dialog may have no stops. Entry into the tab order alone says nothing about useful speech or correct behavior.
- **Actions.** Each of the 40 bindings needs a separate action or observable outcome in every palette using playroom.css. Tests run at 970 px, with a dedicated inner root for the thread and a bounded preview. The direct thread, implicit iframe size and other failure paths are tested separately. The stress pass clicks a control both while connected and detached over 300 cycles. It measures callbacks, not heap retention.
- **Transitions.** Exercises a replaced control, a change during binding, initial tab selection, server list preservation, stale sort state, unrelated custom elements and transparent image pixels. The viewport test stops once a frame exceeds 5,000 px or after 12 samples.
- **Listening.** Open [The Night Desk](./voiceover.html) in Safari. Try the eight tasks with VoiceOver on a Mac and a physical iPhone. Save the plain text report before reloading. The script tests browser interaction and accessibility snapshots. Its Chromium pass runs axe on the starting page for seven palettes. It cannot evaluate spoken feedback.

## Frameworks

Use the [isolated consumer setup](../frameworks/README.md) with the same package version. The React test loads React and React DOM from that consumer but reads the element bundle from the target directory. The smoke tests use the consumer's own built applications.

```sh
consumer=/path/to/built-consumer
node test/web-components/react.mjs "$consumer" "$target"
node test/framework-smoke.mjs "$consumer" chromium
node test/framework-smoke.mjs "$consumer" firefox
node test/framework-smoke.mjs "$consumer" webkit
```

The hydrated React tree uses `manual` for all 150 tags to isolate identity, property updates and cleanup without starting 40 unrelated controllers. It records how many initial options were present before late registration. A second, live tab set runs without `manual`, updates a counter from an inline callback, rerenders and selects with the keyboard. A live React table also filters rows while sorted. Its counter stops growing at 200 to bound a render loop. A stable first selection and the latest callback should give counts 1, 1, 2.

## Extending coverage

Add missing markup or required options to `fixtures.mjs`, then add a behavior check to `actions.mjs` for each new binding. Match the consumer's markup, including accessible names and any deliberate dimensions. Preserve smaller examples for malformed, late and changing content. When a failure is fixed, keep its assertion and add it to the regular browser suite. Keep human and device results separate from automation.
