# Tidepool Detectives

[Open the starter](index.html) · [Layout Lab 6.3](../../docs/research/layout-lab/interactions.html) · [Component guide](../../docs/components/index.html)

Start with ordinary HTML. The picture has dimensions and descriptive alternative text, the checklist uses real checkboxes and both destination links work without scripts.

**Loading.** Use [the base sheet](../../dist/playroom.css), [elements.css](../../dist/elements.css), [studio.css](../../dist/studio.css) and [elements.js](../../dist/elements.js). The studio sheet supplies the skeleton. Only the picture region becomes busy. A lightweight paper silhouette fills the reserved space during a simulated delay. The picture component owns preview, decode and error events once the request starts. Broken picture deliberately supplies invalid bytes. Retry loads the real illustration. A superseded request cannot update the current status.

**Saving.** Add [progress.js](../../dist/progress.js). The [page script](loading.js) stores three possible identifiers in one validated save slot. It computes the next clue and progress bar from the current selection. The bar describes finds, never network time. Back and storage events repaint quietly. If saving fails, a visible notice explains the problem and the page retains the draft.

For an application with competing concurrent writers, use the [asynchronous save methods](../../docs/data-helpers.md#save-before-leaving) consistently. This short example uses synchronous saves on each change.
