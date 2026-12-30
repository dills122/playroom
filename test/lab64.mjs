// The inspector reads the same scene that the editor previews and exports.
import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { exampleServer } from './worlds/server.mjs'

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
const lab = 'docs/research/layout-lab/connected.html'
const server = await exampleServer()
async function test(engine) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ viewport:{width:1280,height:860} })
    p.setDefaultTimeout(8000)
    const errors = []
    p.on('pageerror', e => errors.push(e.message))
    p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
    const choose = tool => p.click('#journeys [data-tool="' + tool + '"]')
    const open = () => p.click('#journeyStart')
    const close = () => p.click('#journeys form button')
    const sign = id => p.locator('#journeyList [data-sign="' + id + '"]')
    const variant = v => p.click('#journeys [data-layout="' + v + '"]')
    const text = id => p.locator('#' + id).textContent()
    const paste = scene => p.setInputFiles('#import', {
      name:'journey.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(scene))
    })
    await p.goto(server.base + lab + '#cloud-nine')
    await p.locator('#journeyStart').press('Enter')
    assert.equal(await text('journeyName'), 'Cloud Nine')
    assert.deepEqual(await p.locator('#journeySteps li strong').allTextContents(), ['On Air','Fan Mail'])
    await sign('sky').press('Enter')
    assert.match(await text('journeySteps'), /Weather/)
    await p.click('#journeyScene button[data-key="mail"]')
    assert.equal(await sign('mail').getAttribute('aria-pressed'), 'true')
    await p.click('#journeySource')
    const wide = JSON.parse(await text('journeySnippet'))
    assert.equal(wide.key, 'mail')
    assert.equal(wide.destination, 'mail')
    await variant('tall')
    const tall = JSON.parse(await text('journeySnippet'))
    assert.notEqual(tall.x, wide.x)
    await p.selectOption('#journeyFile', 'route')
    assert.equal(JSON.parse(await text('journeySnippet')).kind, 'dialog')
    await p.locator('#journeys .docs-code .token.property').first().waitFor()
    await p.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      value:{writeText(value) { window.copied = value }}
    }))
    await p.click('#journeys .docs-copy')
    assert.equal(await p.evaluate(() => window.copied), await text('journeySnippet'))
    await choose('compare')
    const pair = p.locator('#journeyPair')
    await pair.locator('[data-frame=wide] button[data-key="sky"]').click()
    assert.equal(await pair.locator('button[data-key="sky"][aria-pressed="true"]').count(), 2)
    const matrices = () => pair.locator('[data-layer=sky]').evaluateAll(items => items.map(l => l.style.transform))
    const before = await matrices()
    await p.locator('#journeySlider input').press('End')
    const after = await matrices()
    assert.ok(after.every((val, i) => val && val !== before[i]))
    assert.equal(await p.inputValue('#dial'), '38', 'The comparison slider leaves the draft alone')
    await p.keyboard.press('Escape')
    await p.locator('#journeyStart:focus').waitFor()
    assert.equal(await p.getAttribute('#wide', 'aria-pressed'), 'true')
    await p.click('#signCode')
    assert.equal(JSON.parse(await text('journeySnippet')).key, 'studio')
    await close()

    // A shared window, a missing sign, a hidden sign and a loop in one drawing.
    await p.click('.starter[data-key="bubble-bay"]')
    await p.locator('#checkCount', {hasText:'4 of 4'}).waitFor()
    const sample = JSON.parse(readFileSync('starters/bubble-bay/bubble-bay.json'))
    const find = (frame, key) => sample[frame].layers.find(l => l.key === key)
    const cave = find('wide','Cave')
    cave.destination = 'Reef'
    cave.discovery = 'coral'
    find('wide','Wreck').hidden = true
    delete find('wide','Lab').destination
    sample.destinations.push(
      {id:'first',kind:'room',title:'Menu room',next:'second'},
      {id:'second',kind:'room',title:'Loop room',next:'first'}
    )
    await paste(sample)
    await p.locator('#checkCount', {hasText:'Check'}).waitFor()
    await open()
    await sign('Cave').click()
    assert.match(await text('journeySteps'), /Also opens from Reef/)
    assert.match(await text('journeySteps'), /coral/)
    await p.click('#journeyTry')
    const scene = p.frameLocator('#sitePreview iframe')
    await scene.locator('dialog#Reef[open]').waitFor()
    assert.match(await scene.locator('output').textContent(), /^1 of/)
    await p.click('#closePreview')
    await p.locator('#journeys[open]').waitFor()
    assert.match(await sign('Reef').textContent(), /2 signs/)
    assert.match(await sign('Wreck').textContent(), /Hidden/)
    assert.match(await sign('Lab').textContent(), /Select only/)
    assert.match(await text('journeyMenu'), /Menu room/)
    await p.locator('#journeyMenu button', {hasText:'Menu room'}).click()
    await scene.locator('#first').waitFor()
    await p.click('#closePreview')
    await choose('compare')
    assert.match(await text('journeyDiff'), /different destinations/)
    await p.selectOption('#journeyPick', 'Wreck')
    assert.match(await text('journeyDiff'), /missing or hidden/)
    await choose('check')
    assert.match(await text('journeyFindings'), /loops back/)
    await p.locator('#journeyRun:enabled').waitFor({timeout:18000})
    assert.match(await text('journeyResult'), /checks passed/, await text('journeyTests'))
    await p.locator('#journeyFindings button', {hasText:'No destination'}).click()
    await p.locator('#roomBox[open]').waitFor()
    assert.equal(await p.inputValue('#linkSign'), 'Lab')
    await p.click('#roomBox form button')

    // Check the smallest editors and exercise the selection-only wireframes.
    await p.goto(server.base + lab + '#orbit')
    await p.locator('.starter[data-key="orbit"][aria-pressed=true]').waitFor()
    await p.setViewportSize({width:320,height:675})
    await open()
    assert.doesNotMatch(await text('journeyList'), /Missing link/)
    for (const tool of ['routes','compare','code']) {
      await choose(tool)
      assert.ok(await p.evaluate(() =>
        [document.documentElement,document.querySelector('#journeys .journey-page')].every(
          root => root.scrollWidth <= root.clientWidth + 1)), 'Overflow at ' + tool)
    }
    await close()

    // Check the exported setup verbatim and the actual download verifier.
    await p.setViewportSize({width:1250,height:880})
    await p.goto(server.base + lab + '#cloud-nine')
    await p.locator('#checkCount', {hasText:'3 of 3'}).waitFor()
    await p.click('#save')
    await p.click('#checkExport')
    await p.locator('#journeyRun:enabled').waitFor({timeout:18000})
    assert.match(await text('journeyResult'), /checks passed/, await text('journeyTests'))
    assert.ok(await p.locator('#journeyTests .passed').count() >= 2)
    await choose('code')
    await p.selectOption('#journeyFile', 'setup')
    const source = await text('journeySnippet')
    assert.match(source, /playroom-theme\//)
    await close()
    const [download] = await Promise.all([p.waitForEvent('download'), p.click('#astroZip')])
    assert.equal(source, execFileSync('unzip', ['-p',await download.path(),'src/scene.js'], {encoding:'utf8'}))
    await p.click('#downloads form button')
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'Layout Lab 6.4 journeys, matching artboards, code, repair and export verification passed')
  } finally { await browser.close() }
}
try {
  for (const engine of engines) await test(engine)
} finally { server.server.close() }
