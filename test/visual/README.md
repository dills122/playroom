# Visual checks

Run `npm run build`, then `node test/visual.mjs` from the repository root with the project's Playwright Chromium installed. The test opens pages from disk in a new offline context for each size. It waits for images, fonts and six frames of layout work before capturing the first screen with reduced motion and a device scale of one.

| Demo | Viewports |
| --- | --- |
| Canopy Courier | 1152 × 768, 384 × 672 |
| Sonar Station 99 | 1152 × 768, 840 × 396 |
| Paper Moon Theater | 1152 × 768, 384 × 672 |
| Whistle Stop | 1152 × 768 |
| Bloop Lagoon | 384 × 672 |

Each tiny PNG stores the average RGB color of each 16 × 16 desktop tile or 12 × 12 smaller tile. This reduces sensitivity to antialiasing and small variations between platforms. The test reports the average absolute channel difference on a 0–255 scale, the percentage of tiles with a difference above 36, and the most changed three-by-three group of tiles with its center in viewport pixels. It flags a mean above 6, more than 4.5% changed tiles, or a local group average above 65. This catches missing artwork and substantial changes in color or placement. Small typography and focus changes still need the interaction and accessibility tests.

## Refresh an intentional change

1. View the affected demo at the size named in the test output. Verify the artwork, text, focus order and buttons, including the reported coordinates. Check the full-resolution page before approving a replacement.
2. Run `node test/visual.mjs --update sonar` for the changed demo. Replace `sonar` with `canopy`, `papermoon`, `rail` or `lagoon` as appropriate. Omit the name to refresh all eight images.
3. Review the changed PNGs and rerun `node test/visual.mjs` and `node test/art.mjs`. Commit the affected images with the visual change.

These references contain demo artwork and stay outside the npm package. See [asset rights](../../ASSETS.md).
