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

The runner packs this checkout, installs it over the published version named in each lockfile, builds the site and runs its `check.cjs` in Chromium.

These sites stand in for people upgrading. If a check fails after a Playroom change, first ask whether the change would break a real site. Edit the site only when the new behavior is intended and the changelog says so. Some sites still carry workarounds for bugs that have since been fixed. Leave them, since real sites keep theirs too.
