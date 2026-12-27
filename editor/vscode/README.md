# Playroom CSS

Version 0.2.0 also completes Web Component names after `<pr-`, supported attributes and tone values from Playroom 0.16. Use **Install from VSIX** with the local build for those features. The release link below points to the earlier class-focused version.

Use Playroom’s component classes alongside Tailwind CSS IntelliSense. Open the folder containing your project with `playroom-theme` installed. In a monorepo, open the root that contains the hoisted dependency. This extension needs a trusted workspace.

1. [Download the VSIX](https://github.com/dills122/playroom/releases/download/v0.15.0/playroom-theme-tools-0.1.0.vsix) and install it through **Extensions → … → Install from VSIX**.
2. In HTML, Astro, Vue, Svelte, TSX or JSX, type `pr-` inside a quoted `class` or `className` value. Choose a component or press **Ctrl+Space** to request suggestions. Hover a class for the required stylesheet and example.
3. In CSS, type `var(--pr-` for theme properties or `@import "playroom-theme/` for stylesheet paths. Try `data-playroom="` in HTML for palettes.
4. Select markup and run **Playroom: Copy CSS Imports**. Paste the result after `@import "tailwindcss";`. Without a selection the command reads the active file. **Playroom: Open Component Guide** follows the class at the cursor.

The finder matches literal class names, including in comments. It cannot infer dynamically constructed names, optional materials, effects or behavior scripts. Review the [component guide](https://dills122.github.io/playroom/docs/components/) before copying an interactive example. For utility suggestions like `bg-pr-gold` install [Tailwind CSS IntelliSense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss). For Astro documents also install the Astro language extension.

No network access, telemetry, workspace edits or application runtime code are required for suggestions. Opening a guide uses your browser. Use a local `node_modules` installation. Playroom 0.14.0 uses the bundled catalog. Newer packages supply their own version-matched catalog. Reload the editor window after changing dependencies if needed.
