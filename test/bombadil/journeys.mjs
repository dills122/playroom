// Replay fixed interactions in all three Playwright engines with the same
// independent expectations as the randomized Chrome runs.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from '../worlds/server.mjs'

const enter = (selector) => ({ selector, key: 'Enter' })
const journeys = {
  'tree-hatches': ['#early', '#last-latch', '#reverse-twice', '#midway', '#early'],
  'tree-flight': ['#approach', '#blackout', '#door-light', '#switch-entry', '#cancel-late', '#blackout'],
  'tree-layout': [
    '#narrow', '#next-room', '#rotate', '#next-room', '#next-room', '#rotate',
    '#previous-room', '#wide', '#previous-room', '#previous-room', '#previous-room',
  ],
  'tree-history': [
    '#cancel-trip', '#enter-and-back', '#change-room', '#toggle-motion',
    '#enter-and-back', '#cancel-trip', '#toggle-motion', '#enter-and-back',
  ],
  'tree-file': [
    '#field-file', '#save-mission', '#choose-mission', '#reload', '#field-file',
    '#choose-mission', '#choose-mission', '#save-mission', '#reload', '#field-file',
  ],
  'grid-resize': [
    '#start', { key: 'ArrowRight' }, { width: 390 }, { key: 'ArrowUp' },
    { key: 'Enter' }, { width: 665 }, { key: 'ArrowDown' }, { key: 'Tab' },
    { key: 'Shift+Tab' }, { key: 'ArrowLeft' }, { width: 1110 }, { key: 'Space' },
    '#remount', '#burst', '#portrait', '#tablet', '#wide',
  ],
  'deep-layout': [
    '#small', 'button:text-is("R2")', '#rotate', '#mount', '#medium', '#inner',
    '#mirror', '#zoom', 'button:text-is("R1")', '#rotate', '#zoom', '#large',
    'button:text-is("L0")', '#small', '#mirror', 'button:text-is("L2")',
  ],
  'rapid-swap': [
    '#render', 'pr-picker [data-key=c]', '#late', '#reset', '#burst', '#choose',
    enter('[role=tab][data-key=b]'), { key: 'ArrowRight' }, '#swap', '#reorder',
    '#render', '#reset', '#choose', 'pr-picker [data-key=b]',
  ],
  'interrupt-motion': [
    '#reverse', '#late', '#twice', '#cancel', '#same', '#abort', '#play',
    '#scrub', '#play', '#finish', '#twice', '#late',
  ],
  'interrupt-trip': [
    '#east', '#continue', '#again', '#continue', '#continue', '#queued', '#finish',
    '#west', { key: 'Escape' }, '#veto', '#east', '#error', '#west', '#dispose',
    '#remount', '#east', '#continue', '#continue', '[data-pr-travel-controls] button',
  ],
  'fit-refresh': [
    '#swap', '#clip', 'button[data-key=fir]', '#rebind', '#burst', '#tight',
    '#full', '#refresh', '#clip', '#swap', '#full',
  ],
  'responsive-board': [
    '#tall', '#exact', 'pr-connected [data-key=c]', '#handoff', '#wall', '#wide',
    '#wall', '#turn', 'nav [data-key=a]', '#exact', '#tiny', '#wide',
  ],
  'fluid-fit': [
    '#phone', '#bump', '#shuffle', '[data-key=c]', '#landscape', '#switch', '#middle',
    '#redraw', '#repeat', '#crash', '#wide', '#switch', '#crash',
  ],
  kinetic: [
    '#turn', '#shrink', '[data-key=green]', '#wire', '#mirror', '#swap',
    '#move', '#turn', '#wire', '#code', '#wire', '#half',
  ],
  'scene-scope': [
    '#scope', '[data-key=Sun]', '#parent', '#child', '#replace', '#set', '#scope',
    '#child', '[data-key=Rain]', '#scope', '#replace', '#scope',
  ],
  commands: [
    '#group', enter('pr-connected [data-key=info]'), { key: 'Escape' }, '#item',
    '#rebuild', '#group', '#resize', enter('fieldset [data-key=seat]'), '#close',
    '#item', enter('pr-connected [data-key=ticket]'), '#close', '#resize',
  ],
  backstage: [
    '#resize', '#next', '#reorder', enter('button[aria-controls=south]'),
    { key: 'ArrowLeft' }, { key: 'End' }, '#south pr-connected [data-key=c]',
    '#next', '#resize', '#reorder', enter('button[aria-controls=north]'),
    '#north pr-picker [data-key=c]',
  ],
}

async function exercise(page, base, id, actions) {
  const exceptions = []
  const capture = error => exceptions.push(error.message)
  page.on('pageerror', capture)
  let step = 0
  async function check() {
    // A previous turn's successful report must never satisfy the next action.
    await page.waitForFunction(previous =>
      document.body?.dataset.settled === 'yes' &&
      JSON.parse(document.querySelector('#audit').textContent).step > previous, step)
    const audit = JSON.parse(await page.locator('#audit').textContent())
    step = audit.step
    assert.deepEqual(exceptions, [])
    assert.deepEqual(audit.errors, [])
    assert.deepEqual(audit.results, {})
  }
  let action = 'mount'
  try {
    const path = id.startsWith('tree-') ? 'treehouse.html?' + id.slice(5) : id + '.html'
    await page.goto(base + 'test/bombadil/' + path)
    await check()
    for (action of actions) {
      if (typeof action === 'string') await page.locator(action).click()
      else if (action.width) await page.setViewportSize({ width: action.width, height: 930 })
      else if (action.selector) await page.locator(action.selector).press(action.key)
      else await page.keyboard.press(action.key)
      await check()
    }
  } catch (cause) {
    throw new Error(id + ' at ' + JSON.stringify(action) + ' after step ' + step, { cause })
  } finally {
    page.off('pageerror', capture)
  }
}

const requested = process.argv.slice(2)
for (const id of requested) assert.ok(Object.hasOwn(journeys, id), 'Unknown journey ' + id)
const theme = process.env.PLAYROOM_THEME
const { server, base } = await exampleServer(theme && pathToFileURL(resolve(theme) + '/'))
const failures = []
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({ viewport: { width: 1110, height: 930 } })
      page.setDefaultTimeout(5000)
      for (const [id, actions] of Object.entries(journeys)) {
        if (requested.length && !requested.includes(id)) continue
        try {
          await page.setViewportSize({ width: 1110, height: 930 })
          await exercise(page, base, id, actions)
          console.log(engine.name(), id, actions.length, 'actions passed')
        } catch (cause) {
          failures.push(new Error(engine.name() + ' ' + id, { cause }))
        }
      }
    } finally {
      await browser.close()
    }
  }
} finally {
  server.close()
}
if (failures.length) throw new AggregateError(failures, 'Scene journeys failed')
