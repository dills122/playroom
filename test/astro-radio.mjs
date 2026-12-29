import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const archive = process.argv[2]
const dir = archive && mkdtempSync(join(tmpdir(), 'radio-site-'))
let server
try {
  if (archive) execFileSync(process.execPath, [
    'scripts/build-astro.mjs', archive, join(dir, 'starters/astro'),
  ], {stdio:'inherit'})
  const live = await exampleServer(undefined, dir ? pathToFileURL(dir + '/') : undefined)
  server = live.server
  const home = live.base + 'starters/astro/'
  const zip = await fetch(home + 'pinecone-fm.zip')
  assert.ok(zip.ok && (await zip.arrayBuffer()).byteLength > 10000)
  for (const engine of [chromium,firefox,webkit]) {
    const browser = await engine.launch()
    try {
      const p = await browser.newPage({ viewport: {width: 1100, height: 900} })
      p.setDefaultTimeout(6000)
      const errors = []
      p.on('pageerror', e => errors.push(e.message))
      p.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
      await p.addInitScript(() => {
        document.addEventListener('pr-error', e => { throw e.detail.error })
        // Keep the user's clipboard untouched while exercising the Copy button.
        Object.defineProperty(navigator,'clipboard',{ value:{
          writeText: async text => { window.copiedExample = text },
        } })
      })
      await p.goto(home)
      const radios = p.locator('pine-radio')
      const a = radios.first(), b = radios.last()
      const choose = (root,key) => root.locator('[data-key='+key+']').click()
      async function check(radio, key, count) {
        await radio.locator('pr-picker [aria-pressed=true]').waitFor()
        assert.deepEqual(await radio.evaluate(node => {
          const find = s => node.querySelector(s)
          const steps = find('pr-sequence')
          return [
            find('[aria-pressed=true]').dataset.key, find('select').value,
            steps.options.items[steps.controller.index], find('.lit').dataset.lamp,
            node.dataset.station, Number(find('[data-changes]').textContent),
          ]
        }), [key,key,key,key,key,count])
      }
      async function visit(name) {
        await p.locator('.lesson-nav').getByRole('link',{ name }).click()
        await p.locator('.lesson-nav [aria-current=page]').filter({hasText:name}).waitFor()
        await p.waitForSelector('pine-radio[data-ready]')
      }
      await check(a,'pine',0)
      const sample = p.locator('.snippet:visible').first()
      await sample.getByRole('button', {name:'Copy'}).click()
      assert.equal(await p.evaluate(() => window.copiedExample),await sample.locator('pre').textContent())
      assert.match(await sample.locator('pre').textContent(), /steps.options/)
      await choose(a,'pond')
      await check(a,'pond',1)
      await a.locator('[data-next]').press('Enter')
      await check(a,'peak',2)
      await choose(a,'peak')
      await check(a,'peak',2)
      await a.locator('select').selectOption('pine')
      await check(a,'pine',3)
      await p.evaluate(() => { window.radioDocument = true })
      await visit(/Give feedback/)
      assert.equal(await p.evaluate(() => window.radioDocument),true,'Use a client-side swap')
      await check(a,'pine',0)
      await a.evaluate(el => {
        for (const key of ['pond','peak','pine','pond']) el.querySelector('[data-key='+key+']').click()
        el.querySelector('[data-preview]').click()
      })
      await check(a,'pine',4)
      assert.equal(await a.locator('[data-locked]').textContent(),'Preview')
      await visit(/Save/)
      await check(a,'pond',0)
      await choose(a,'peak')
      await a.locator('[data-preview]').click()
      await check(a,'pine',1)
      await p.reload()
      await check(a,'peak',0)
      await visit(/Reuse/)
      assert.equal(await radios.count(),2)
      await check(a,'peak',0)
      await check(b,'pine',0)
      const component = p.locator('.snippet:visible').first()
      await component.getByRole('button',{name:'Copy'}).click()
      assert.match(await p.evaluate(() => window.copiedExample), /disconnectedCallback/)
      await choose(b,'pond')
      await check(a,'peak',0)
      await check(b,'pond',1)
      await visit(/Connect/)
      await check(a,'peak',0)
      await p.goBack()
      await p.waitForSelector('pine-radio[data-slot="pinecone.cabin"]')
      await check(a,'peak',0)
      await check(b,'pond',0)
      await a.locator('[data-next]').press('Enter')
      await check(a,'pine',1)
      await check(b,'pond',0)
      await p.setViewportSize({width:320,height:790})
      await p.getByText('Open the working source').click()
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),false)
      assert.deepEqual(errors,[])
      await p.close()
      const blocked = await browser.newPage({ reducedMotion:'reduce' })
      blocked.setDefaultTimeout(5000)
      await blocked.addInitScript(() => Object.defineProperty(window,'localStorage',{
        get(){throw new Error('Storage unavailable')}
      }))
      await blocked.goto(home + 'memory/')
      await choose(blocked.locator('pine-radio'),'pond')
      await check(blocked.locator('pine-radio'),'pond',1)
      assert.ok(await blocked.isVisible('[data-warning]'))
      assert.equal(await blocked.textContent('[data-locked]'),'On air')
      const paper = await browser.newPage({ javaScriptEnabled:false })
      await paper.goto(home)
      assert.ok(await paper.isVisible('noscript li'))
      assert.equal(await paper.locator('nav a[href]').count(),3)
      console.log(engine.name(),'Astro lessons, all controls, interruption, Back, two radios, reduced motion, no storage and no JS passed')
    } finally { await browser.close() }
  }
} finally {
  server?.close()
  if (dir) rmSync(dir,{recursive:true,force:true})
}
