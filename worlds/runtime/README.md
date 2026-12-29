# Preview layout scripts

These two browser bundles let Planetarium Plaza, The Curious Cabinet, Channel 99, Barbie’s Bedroom and the Sector V treehouse run from the public gallery while the next Playroom package is in development. They are the output of `scripts/build-extras.cjs` for Connected and Worlds from the 0.17.0 candidate. All other Playroom CSS, fonts and scripts used by these examples come from the existing distribution.

This directory is for the examples only. It does not add imports to the current npm package. Use the documented [released components](https://dills122.github.io/playroom/docs/components/) for your own projects.

When the matching helpers ship, point the script tags at `../../dist/`, including the treehouse sketch. Run the gallery and Pages tests before removing these preview copies. The [MIT license](../../LICENSE) applies to this code.
