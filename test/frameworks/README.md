# Packed framework consumers

Use Node 24 and the [local qualification command](../qualification/README.md) from the repository root. It uses a temporary project, the locked dependencies in this directory and the exact installed Playroom candidate. There is no need to install framework tooling in the package itself.

To run only this suite against an existing clean npm install, supply absolute paths for the installed package and a new results folder.

```sh
PLAYROOM_QA_THEME=/absolute/path/to/node_modules/playroom-theme \
PLAYROOM_QA_OUT=/absolute/path/to/results \
node test/qualification/frameworks.mjs
```

The runner compiles the Angular fixture with strict templates, bundles Angular and React with esbuild, then builds Astro. [The browser test](../framework-smoke.mjs) intercepts a local test origin in Chromium, Firefox and WebKit. It verifies React Strict Mode tab and panel changes, a dialog and Undo, Angular's non-default property and event bindings, and Astro's static album with JavaScript disabled followed by client interactions with JavaScript enabled.

When updating a toolchain, change the pinned version and regenerate the fixture lock in this directory. Rerun all three engines before accepting the result.
