# Pinecone FM

A silent, four-lesson Astro site about connecting Playroom controls. Use Node 24 and npm.

## Run the download

Extract the ZIP, open its folder and run `npm ci` followed by `npm run dev`. The download includes the exact Playroom package used by the tutorial. npm installs Astro and its dependencies. Use `npm run build` followed by `npm run preview` to try the static build.

When working in the Playroom repository, run `npm run build:astro` from the repository root after building Playroom. It generates the example and the downloadable folder from this source using a locally packed release.

## Try a change

1. Edit the three stations in [src/stations.js](src/stations.js). Keep IDs unique. Reverse only the option order inside [Radio.astro](src/components/Radio.astro) to see how the controls match by key.
2. In [radio.js](src/radio.js), change the lamp class or the stored default. The count should only increase on a new choice. A preview is temporary.
3. Open Reuse and make independent selections. [LessonNav.astro](src/components/LessonNav.astro) owns ordinary page links. The [layout](src/pages/%5B...lesson%5D.astro) includes Astro's ClientRouter, and each element releases its own listeners on disconnect.

## Use the radio in your own site

Install the Playroom package, copy `src/components/Radio.astro`, `src/radio.js`, `src/stations.js` and the cabinet section of `src/style.css` into the same relative locations. Keep the two Playroom stylesheet imports in your layout. Use a different `slotKey` for each independent preference.

```astro
---
import 'playroom-theme/playroom.css'
import 'playroom-theme/elements.css'
import '../style.css'
import Radio from '../components/Radio.astro'
---
<main data-playroom="shelf">
  <Radio slotKey="pinecone.main" />
</main>
```

Ordinary multi-page Astro sites work too. [Astro client scripts](https://docs.astro.build/en/guides/client-side-scripts/) explain custom elements. [View transitions](https://docs.astro.build/en/guides/view-transitions/) cover client routing. The radio uses its own DOM lifecycle in either setup.
