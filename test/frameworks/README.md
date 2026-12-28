# Packed consumer checks

These fixtures are outside the npm package. Use a fresh folder with Node 24 and copy this directory's contents into it. Pack Playroom from the repository root with `npm pack`. Install the tarball in the temporary folder alongside the framework tools.

```sh
npm init -y
npm pkg set type=module
npm install /absolute/path/playroom-theme-0.16.3.tgz react@19 react-dom@19 @types/react@19 @types/react-dom@19 @angular/core@20 @angular/common@20 @angular/compiler@20 @angular/compiler-cli@20 @angular/platform-browser@20 rxjs typescript@5.9 esbuild@0.27 astro@7
npx ngc -p tsconfig.json
npx esbuild compiled/angular.js compiled/playroom.js --bundle --outdir=dist-app --format=iife
npx astro build
```

From the Playroom repository, run `node test/framework-smoke.mjs /absolute/path/to/temporary-folder`. It uses Chromium and local request routing. React Strict Mode adds and undoes a saved item using tabs, a dialog and a toast. Angular checks property and event binding. Astro renders a server-built album and upgrades two native buttons on the client.
