# Example sites

Six small, complete sites built with Playroom. They catch problems that appear when several parts are used together. Each has its own code, storage and checks, and its content is made up.

| Site | Built with | Covers |
| --- | --- | --- |
| `sprung-floor` | Plain HTML and prebuilt files | A dance hall with classes, bookings and step charts |
| `cone-six` | React 19, Tailwind 4 | A pottery studio with glazes, kiln slots and a tab |
| `hut-to-hut` | Astro | A hiking planner with server-rendered cards |
| `gasworks-radio` | Vue 3 | A station schedule edited in two tabs |
| `rindbook` | TypeScript, Tailwind 4 | A cheese maker's ledger |
| `heather-hives` | Vite, illustrated boards | A bee club's hives, jobs and honey |

```sh
npm run test:sites
npm run test:sites -- rindbook heather-hives
```

## The live copies

[The gallery](https://dills122.github.io/playroom/sites/) serves built copies from `sites/`. After a release, pin all six projects and the [shared consumer](../after-school-consumer/package.json) to the same published version and update their lockfiles. Run `npm run test:sites -- --locked --publish` to refresh the local copies for review. Only sites that pass are copied. `node test/sites/live.mjs` then follows every step of the [device checklist](https://dills122.github.io/playroom/sites/device-check.html) on those copies, so its instructions stay true.

## How it works

By default the runner packs this checkout and substitutes the candidate after npm ci. Pass `--locked` to keep the actual registry installation and check its version against the shared consumer. Both modes build each site and run its browser checks in Chromium. The publish flag only copies files locally. It never deploys or publishes to npm.

These sites stand in for people upgrading. If a check fails after a Playroom change, first ask whether the change would break a real site. Keep the consumer unchanged while testing compatibility. During a deliberate migration, retire workarounds only after checking the original behavior and adding coverage for the replacement. The [0.26 gallery review](../../docs/research/examples-026/README.md) records the current baseline.
