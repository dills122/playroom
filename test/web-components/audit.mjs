// Local-only regression probe. Run from the repo root. Each engine has a separate process.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { createFixtures } from './fixtures.mjs'
const [engine = 'chromium', target = '.', out = 'test-results/elements', ...args] =
  process.argv.slice(2)
const base = resolve(target),
  cat = JSON.parse(readFileSync(join(base, 'catalog.json')))
const { elements } = cat
const tags = Object.keys(elements)
const css = [
  ...(cat.styles.includes('elements.css') ? ['elements'] : []),
  'studio',
  'collection',
  'scene',
  'art',
  'composition',
  'direction',
  'world',
  'stage',
  'connected',
  'motion',
  'activities',
]
const browser = await { chromium, firefox, webkit }[engine].launch()
const results = {
  engine,
  browser: browser.version(),
  version: cat.version,
  tags: tags.length,
  matrix: [],
  failures: [],
}
mkdirSync(out, { recursive: true })
const file = join(out, engine + '.json')
const save = () => writeFileSync(file, JSON.stringify(results, null, 2) + '\n')
const url = (path) => pathToFileURL(join(base, path)).href
const boot = async (p, sheet) => {
  // Use a real HTML document, including on file://, to resolve the fonts relative to dist.
  await p.goto(pathToFileURL(resolve('example.html')).href)
  await p.setContent(
    '<!doctype html><html lang="en"><meta charset="utf-8">' +
      [sheet, ...css]
        .map((n) => '<link rel="stylesheet" href="' + url('dist/' + n + '.css') + '">')
        .join('') +
      '<body></body></html>'
  )
}
const error = (scope, msg) => results.failures.push([scope, String(msg).slice(0, 250)])
async function matrix(preset, sheet, kind) {
  const key = [preset, sheet, kind].join('/')
  const phase = (s) => {
    if (args.includes('--trace')) console.log(key, s, new Date().toISOString())
  }
  phase('start')
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
    offline: true,
  })
  p.on('pageerror', (e) => error(key, e.message))
  p.on('requestfailed', (r) => {
    if (r.resourceType() === 'font') error(key, r.url())
  })
  const row = { preset, sheet, kind }
  results.matrix.push(row)
  await boot(p, sheet)
  phase('markup')
  await p.evaluate(
    ({ source, preset, elements, kind }) => {
      const factory = Function('return (' + source + ')')()
      const hosts = factory({ preset, elements, kind })
      const info = Object.fromEntries(
        hosts.map((h) => [h.localName, { ready: 0, errors: [], warnings: [], issues: [] }])
      )
      // Fail and detach a host after repeated synchronous binding so the entire run can continue.
      // Also use a separate Node timer in case a renderer stops responding before emitting any event.
      for (const h of hosts) {
        const rec = info[h.localName]
        for (const evt of ['pr-ready', 'pr-error'])
          h.addEventListener(evt, (e) => {
            if (e.target !== h) return
            if (evt === 'pr-error') rec.errors.push(String(e.detail.error))
            else rec.ready++
            if (rec.ready + rec.errors.length > 12 && h.isConnected) {
              rec.issues.push('runaway binding')
              h.remove()
            }
          })
      }
      const warn = console.warn
      console.warn = (msg, ...rest) => {
        info[String(msg).split(' ')[0]]?.warnings.push(String(msg))
        warn(msg, ...rest)
      }
      const snap = (h) => {
        const r = h.getBoundingClientRect()
        return [getComputedStyle(h).display, Math.round(r.width), Math.round(r.height)]
      }
      window.audit = { hosts, info, snap }
    },
    { source: String(createFixtures), preset, elements, kind }
  )
  await p.evaluate(async () => {
    await document.fonts.ready
    for (const h of audit.hosts) audit.info[h.localName].before = audit.snap(h)
  })
  if (kind === 'valid') {
    phase('noscript')
    const fallback = await browser.newPage({
      viewport: { width: 390, height: 844 },
      javaScriptEnabled: false,
      offline: true,
      reducedMotion: 'reduce',
    })
    phase('fallback-start')
    await fallback.goto(pathToFileURL(resolve('example.html')).href, {
      waitUntil: 'domcontentloaded',
    })
    const markup = await p.content()
    phase('fallback-content')
    await fallback.setContent(
      markup.replace('</body>', '<script>document.body.id="ran"</script></body>'),
      { waitUntil: 'domcontentloaded', timeout: 15000 }
    )
    phase('fallback-style')
    // Poll from Node because Firefox can suspend page timers when script is off.
    for (let i = 0; i < 60; i++) {
      const state = await fallback.evaluate(() => {
        document.body.offsetHeight
        return [
          document.fonts.status,
          [...document.querySelectorAll('link')].filter((n) => !n.sheet).length,
          getComputedStyle(document.body).getPropertyValue('--pr-ink'),
        ]
      })
      if (i === 0 || i === 59) phase('fallback state ' + state)
      if (state[0] === 'loaded' && state[1] === 0 && state[2]) break
      if (i === 59) throw Error('Incomplete fallback styles ' + state.join('/'))
      await new Promise((r) => setTimeout(r, 35))
    }
    row.unscripted = await fallback.evaluate(() => {
      if (document.body.id === 'ran') throw Error('JavaScript enabled')
      return Object.fromEntries(
        [...document.querySelector('main').children].map((h) => {
          const r = h.getBoundingClientRect()
          return [
            h.localName,
            [getComputedStyle(h).display, Math.round(r.width), Math.round(r.height)],
          ]
        })
      )
    })
    phase('fallback-close')
    await fallback.close()
    await p.bringToFront()
  }
  phase('register')
  await p.addScriptTag({ url: url('dist/elements.js') })
  await p.addScriptTag({ url: url('dist/elements.js') })
  if (kind === 'valid') {
    phase('keys')
    row.tree = await p.locator('body').ariaSnapshot({ timeout: 15000 })
    // Tab through the whole page. Static and hidden components should not receive focus.
    await p.evaluate(() => {
      window.focused = []
      const add = (where) => {
        const b = document.createElement('input')
        b.id = where
        document.body[where](b)
        return b
      }
      add('append')
      add('prepend').focus()
      document.addEventListener('focusin', (e) => {
        const h = audit.hosts.find((el) => el.contains(e.target))
        if (h) focused.push([h.localName, e.target.localName])
      })
    })
    for (let i = 0; i < 180; i++) {
      if (i % 20 === 0) phase('key ' + i)
      await p.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
      if (await p.evaluate(() => document.activeElement.id === 'append')) break
    }
    row.keyboard = await p.evaluate(() => ({
      reachedEnd: document.activeElement.id === 'append',
      focused,
    }))
    if (!row.keyboard.reachedEnd) error(key, 'keyboard traversal did not finish')
    await p.evaluate(() => {
      document.querySelector('#prepend').remove()
      document.querySelector('#append').remove()
    })
  }
  phase('lifecycle')
  row.records = await p.evaluate(
    async ({ elements, kind }) => {
      const { hosts, info, snap } = audit
      const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      await settle()
      const survivors = hosts.filter((h) => h.isConnected)
      function inspect(h, phase) {
        const s = elements[h.localName],
          r = info[h.localName],
          n = h.control
        if (!h.matches(':defined')) r.issues.push('not defined')
        if (!n || !h.contains(n)) r.issues.push(phase + ' missing control')
        if (kind !== 'valid') {
          if (r.errors.length && !r.warnings.length) r.issues.push('missing warning')
          if (r.errors.some(e => !e.includes(h.localName) || /Cannot read|not iterable|is not a function/.test(e)))
            r.issues.push('unclear diagnostic')
          return
        }
        if (s.native && !n?.matches(s.native)) r.issues.push(phase + ' target')
        if (s.class && !n?.classList.contains(s.class)) r.issues.push(phase + ' style')
        if (s.binding && !h.controller) r.issues.push(phase + ' missing controller')
      }
      for (const h of survivors) {
        const r = info[h.localName]
        r.after = snap(h)
        r.initialReady = r.ready
        inspect(h, 'initial')
        if (kind !== 'valid') continue
        h.setAttribute('tone', 'info')
        if (h.control?.dataset.tone !== 'info') r.issues.push('tone')
        h.removeAttribute('tone')
        if (h.control?.dataset.tone === 'info') r.issues.push('sticky tone')
        h.disabled = true
        if (h.control && 'disabled' in h.control && h.control !== h && !h.control.disabled)
          r.issues.push('disabled')
        h.disabled = false
        document.querySelector('aside').append(h)
      }
      await settle()
      for (const h of survivors) {
        if (kind === 'valid') inspect(h, 'move')
        h.remove()
        if (h.control || h.controller || h.hasAttribute('data-pr-host'))
          info[h.localName].issues.push('stale binding')
      }
      if (kind === 'valid') {
        for (const h of survivors) {
          if (elements[h.localName].native) {
            const n = h.querySelector(elements[h.localName].native)
            n?.replaceWith(n.cloneNode(true))
          }
          h.options = { ...h.options }
          document.querySelector('main').append(h)
        }
        await settle()
        for (const h of survivors) {
          inspect(h, 'reconnect')
          h.setAttribute('manual', '')
        }
        await settle()
        for (const h of survivors) {
          if (h.controller) info[h.localName].issues.push('manual still active')
          h.removeAttribute('manual')
        }
        await settle()
        for (const h of survivors) {
          inspect(h, 'resume')
          h.remove()
        }
      }
      await settle()
      return info
    },
    { elements, kind }
  )
  phase('close')
  await p.close()
  if (row.unscripted && Object.keys(row.unscripted).length !== tags.length)
    error(key, 'incomplete noscript page')
  if (kind !== 'valid') {
    row.silentNative = tags.filter(
      (tag) =>
        elements[tag].native && !row.records[tag].errors.length && !row.records[tag].warnings.length
    )
    if (row.silentNative.length)
      error(key, 'missing diagnostics for ' + row.silentNative.length + ' native wrappers')
  }
  if (kind === 'valid') {
    if (row.records['pr-card']?.before[0] === 'inline') error(key, 'card starts inline')
    const stops = new Set(row.keyboard.focused.map(([tag]) => tag))
    for (const name of [
      'pr-button',
      'pr-input',
      'pr-tabs',
      'pr-favorite',
      'pr-tile',
      'pr-select',
      'pr-range',
    ])
      if (!stops.has(name)) error(key, 'unreachable ' + name)
    if (row.keyboard.focused.some(([, node]) => node.startsWith('pr-')))
      error(key, 'extra host tab stop')
  }
  const bad = Object.entries(row.records).filter(
    ([, r]) => r.issues.length || (kind === 'valid' && r.errors.length)
  )
  if (bad.length) error(key, bad.map(([k]) => k).join(', '))
  save()
}
async function deadline(scope, action, ms = 50000) {
  const timer = setTimeout(() => {
    error(scope, 'renderer deadline exceeded')
    save()
    console.error(scope, 'timeout')
    process.exit(2)
  }, ms)
  try {
    await action()
  } catch (e) {
    error(scope, e.message)
    console.error(scope, e.message)
    save()
  } finally {
    clearTimeout(timer)
  }
}
try {
  for (const preset of args.includes('--quick') ? ['midnight'] : cat.presets)
    for (const sheet of ['native', 'playroom'])
      for (const kind of ['empty', 'text', 'wrong', 'valid'])
        await deadline([preset, sheet, kind].join('/'), () => matrix(preset, sheet, kind))
} finally {
  save()
  await browser.close()
}
console.log(
  engine,
  results.matrix.length,
  'runs',
  tags.length,
  'tags',
  results.failures.length,
  'failed checks',
  file
)
if (results.failures.length) process.exitCode = 1
