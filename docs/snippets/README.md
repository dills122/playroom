# Playroom documentation snippets

Load snippets.css, then prism.min.js with data-manual and defer, then snippets.js with defer after the host scripts. Mark each pre with data-snippet="html", "css", "javascript", "json" or "bash". Assign textContent on the pre or its existing code child. Update data-snippet when the language changes. If the page already has a button for this block, data-copy-button takes its ID and moves it into the toolbar. The host can still change its label.

For a read-only export textarea, update value and dispatch an input event. The original field stays available to download handlers. Exports of 100,000 characters or more keep wrapping and copy controls but skip tokenization to avoid blocking the editor.

The checked-in browser bundle is PrismJS 1.30.0 from [npm](https://www.npmjs.com/package/prismjs/v/1.30.0) under the MIT license. To rebuild it, retain the banner and concatenate the package’s components/prism-*.min.js files in order (core, markup, css, clike, javascript, bash, json), adding a semicolon and newline after each. Retain Prism-LICENSE.txt. No installation is needed at runtime.

Run `node test/snippets.mjs` from the repository root with the Playwright browsers installed. Run `node scripts/build-home.cjs` after editing the showcase template.
