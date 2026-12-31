# Check example sites

Use Playroom 0.23.1 or later. Start with the authored markup and imports, then check links in the finished site.

```sh
npx --package playroom-theme playroom check src
npx --package playroom-theme playroom links dist
```

## Share registrations across pages

An app can register several Web Components in one client entry. The checker recognizes an immediately called loop variable when the list contains literal named imports, including aliases.

```js
import 'playroom-theme/native.css'
import 'playroom-theme/activities.css'
import { defineOrb, defineButton as registerButton } from 'playroom-theme/elements'

for (const register of [defineOrb, registerButton]) register()
```

`pr-orb` works with `activities.css` or the larger `world.css` bundle, which includes it. Importing a factory alone leaves the tag unregistered. For dynamically constructed lists, confirm the result in a browser.

HTML pages follow their own linked scripts and styles. Framework source folders such as `src` and `pages` can share a layout when checked together. A nested package with its own `package.json` gets its own set of shared imports. For multiple apps with custom source trees, run the checker from each app root.

## Check an Astro build

Run `playroom check src` before building. To inspect a generated preview, run `playroom check dist` explicitly. The checker recognizes selectors in local hashed `_astro` stylesheets and looks for Playroom registration calls in linked JavaScript chunks.

If your Astro configuration sets `base: '/playroom/'`, pass that value when checking the output.

```sh
npx --package playroom-theme playroom check dist --base=/playroom/
```

The local folder can have any name. Playroom maps references beginning with that prefix to the checked folder and follows linked files within it. A stylesheet elsewhere in the output cannot satisfy a missing link. Use `--base /` to explicitly check a site mounted at the domain root. Without `--base`, the checker keeps its previous behavior, including inferring an Astro prefix when it ends with the local folder name.

Another build tool or minifier can change those patterns. A successful static check cannot confirm that a browser runs the scripts or displays the right styles. Open the preview and try its controls too.

## Declare a client route

Suppose `/gallery/#orbit?rooms=1` opens a preview through JavaScript. The file `gallery/index.html` exists, but there is no matching HTML ID. Add `playroom.routes.json` to the root given to `playroom links`. For `playroom links dist`, that file belongs at `dist/playroom.routes.json`.

```json
{
  "gallery/index.html": ["orbit?rooms=1"]
}
```

Use the destination path from the checked root with forward slashes and no leading slash. List each decoded fragment without the initial `#`. Include any query inside the fragment exactly. This declaration accepts `#orbit?rooms=1` on that page only. It still reports `#orbit?rooms=2`, a typo on another page or a missing destination file. Wildcards are invalid.

Treat each declaration as a claim to verify in the browser. Open the URL directly and check that it reaches the expected view. Remove the entry when the route changes. See the [example site declarations](../playroom.routes.json) and [checker limits](check.md#where-static-checks-stop).
