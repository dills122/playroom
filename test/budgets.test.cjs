const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { gzipSync } = require('node:zlib')

// Each file is served separately. Sum independent gzip streams to model a cold load.
for (const [name, files, limit] of [
  // 0.24 adds viewport ordering and opt-in layout diagnostics. See docs/research/examples-024.
  ['direction', ['direction.js', 'direction.css'], 15.75 * 1024],
  // Includes the optional picture renderer and range-based editing utilities.
  ['connected', ['connected.js', 'connected.css'], 14.5 * 1024],
  ['worlds', ['worlds.js'], 4 * 1024],
  ['world', ['world.js', 'world.css'], 8.25 * 1024],
  ['art', ['art.js', 'art.css'], 4 * 1024],
  ['reset-free', ['native.css'], 6.5 * 1024],
  ['element fallback styles', ['elements.css'], 768],
  // All 150 tags with their helpers. Individual imports stay much smaller.
  // 0.26 separates visitor choices from redraws. Includes every registration.
  ['web components', ['elements.js'], 46 * 1024],
  ['effects', ['effects.js'], 3 * 1024],
  ['motion', ['motion.js'], 2.5 * 1024],
  ['travel', ['travel.js'], 3 * 1024],
  ['placement', ['placement.js'], 2.5 * 1024],
  ['inspector', ['devtools.js'], 7 * 1024],
  // Includes the linked controls runtime and delayed wiring diagnostics.
  ['automatic connections', ['auto-links.js'], 8 * 1024],
  ['dialog triggers', ['dialogs.js'], 2.5 * 1024],
  ['scene actions', ['scene-actions.js'], 2 * 1024],
  ['scene connections', ['scene-links.js'], 2.75 * 1024],
  ['discovery tracking', ['discoveries.js'], 1.5 * 1024],
  ['sound cues', ['sound.js'], 2 * 1024],
  // 0.26 keeps in-flight visitor input separate from programmatic selections.
  // Only the explicit hash adapter pays for refused-write recovery.
  ['linked controls', ['links.js'], 4.5 * 1024],
  ['studio', ['studio.js', 'studio.css'], 4.75 * 1024],
]) {
  test(name + ' stays within its optional module budget', () => {
    const bytes = files.reduce((sum, file) => sum + gzipSync(readFileSync('dist/' + file)).length, 0)
    assert.ok(bytes <= limit, name + ' is ' + bytes + ' gzip bytes, budget ' + limit)
  })
}
