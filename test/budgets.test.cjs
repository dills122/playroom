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
  // 0.25 helpers also report which changes the visitor made.
  ['world', ['world.js', 'world.css'], 8.25 * 1024],
  ['art', ['art.js', 'art.css'], 4 * 1024],
  ['reset-free', ['native.css'], 6.5 * 1024],
  ['element fallback styles', ['elements.css'], 768],
  // All 150 tags with their helpers. Individual imports stay much smaller.
  // 0.25 adds pr-update, visitor-only pr-change and controllers that survive a move.
  ['web components', ['elements.js'], 45.75 * 1024],
  ['effects', ['effects.js'], 3 * 1024],
  ['motion', ['motion.js'], 2.5 * 1024],
  ['travel', ['travel.js'], 3 * 1024],
  ['placement', ['placement.js'], 2.5 * 1024],
  ['inspector', ['devtools.js'], 7 * 1024],
  // 0.25 includes owner checks, group readiness and incremental refresh, plus
  // nested owner boundaries, remembered choices and scope lookup.
  ['automatic connections', ['auto-links.js'], 6.75 * 1024],
  ['dialog triggers', ['dialogs.js'], 2.5 * 1024],
  ['scene actions', ['scene-actions.js'], 2 * 1024],
  ['scene connections', ['scene-links.js'], 2.75 * 1024],
  ['discovery tracking', ['discoveries.js'], 1.5 * 1024],
  ['sound cues', ['sound.js'], 2 * 1024],
  // 0.25 also follows selections made by code.
  ['linked controls', ['links.js'], 3.5 * 1024],
  // 0.25 tells presses, arrow keys and finished drags from calls made by code.
  ['studio', ['studio.js', 'studio.css'], 4.75 * 1024],
]) {
  test(name + ' stays within its optional module budget', () => {
    const bytes = files.reduce((sum, file) => sum + gzipSync(readFileSync('dist/' + file)).length, 0)
    assert.ok(bytes <= limit, name + ' is ' + bytes + ' gzip bytes, budget ' + limit)
  })
}
