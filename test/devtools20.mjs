import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from './worlds/server.mjs'

const consumer = process.env.PLAYROOM_CONSUMER
const { server, base } = await exampleServer(consumer &&
  pathToFileURL(resolve(consumer, 'node_modules/playroom-theme') + '/'))
try {
  for (const engine of [chromium, firefox, webkit]) {
    const browser = await engine.launch()
    try {
      const page = await browser.newPage({viewport:{width:1200,height:800}})
      const errors = []
      page.on('pageerror', err => errors.push(err.message))
      page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
      page.setDefaultTimeout(5500)
      await page.goto(base + 'docs/inspector/')
      const panel = page.locator('[data-pr-inspector] aside')
      const details = panel.locator('section')
      const snapshot = () => page.evaluate(() => Object.fromEntries(
        Object.entries(tools.snapshot()).map(([tab, rows]) => [tab, rows.map(row => row.title + ' ' + row.detail)])))
      await panel.waitFor()
      await page.waitForFunction(() => links.groups[0]?.status === 'ready')
      await details.getByText('station · ready').waitFor()
      if (process.env.PLAYROOM_SCREENSHOTS)
        await page.screenshot({path:process.env.PLAYROOM_SCREENSHOTS + '/radio.png', fullPage:true})
      assert.match(await details.innerText(), /station · ready/)
      await page.selectOption('#tuner','city')
      await page.waitForFunction(() => document.querySelector('output').value === '101.5 MHz')
      await page.click('#fault')
      await page.waitForFunction(() => links.groups[0]?.status === 'error')
      assert.match((await snapshot()).Connections.join(' '), /missing key|unexpected key/)
      await page.click('#fault')
      await page.waitForFunction(() => links.groups[0]?.status === 'ready')
      await page.locator('#presets [data-key=hill]').press('Enter')
      assert.equal(await page.inputValue('#tuner'),'hill')
      const info = await snapshot()
      assert.match(info.Layout.join(' '), /city Target/)
      assert.match(info.Motion.join(' '), /presets → hill/)
      assert.match(info.Imports.join(' '), /connected.css.*linked/)
      assert.match(info.Components.join(' '), /pr-picker#presets Ready/)
      await panel.getByRole('button',{name:'Components',exact:true}).click()
      await panel.getByRole('button',{name:'Find pr-picker#presets'}).click()
      await page.locator('[data-pr-inspector] .marker').waitFor({state:'visible'})
      await page.click('#palette')
      await page.waitForFunction(() => tools.snapshot().Theme.some(t=>t.title==='--pr-navy'))
      await panel.getByRole('button',{name:'Hide'}).click()
      await page.getByRole('button',{name:'Inspect Playroom'}).click()
      await page.setViewportSize({width:320,height:660})
      await page.evaluate(() => document.fonts.ready)
      if (process.env.PLAYROOM_SCREENSHOTS)
        await page.screenshot({path:process.env.PLAYROOM_SCREENSHOTS + '/radio320.png', fullPage:true})
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.evaluate(() => {
        tools.destroy()
        tools.destroy()
        const life = new AbortController()
        const test = Playroom.inspect(document, {signal: life.signal})
        life.abort()
        test.show()
      })
      assert.equal(await page.locator('[data-pr-inspector]').count(),0)
      assert.deepEqual(errors, [])
      console.log(engine.name(), 'inspector · six tabs, mismatch, recovery, mobile, focus and teardown passed')
    } finally { await browser.close() }
  }
} finally { server.close() }
