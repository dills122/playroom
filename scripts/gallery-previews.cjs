// Run from the repository root with Playwright Chromium and cwebp installed.
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const { pathToFileURL } = require('node:url')
const { mkdirSync } = require('node:fs')
const demos = require('../gallery/catalog.js')
;(async () => {
  const browser = await chromium.launch()
  try {
    mkdirSync('gallery/previews', { recursive: true })
    const page = await browser.newPage({
      viewport: { width: 1120, height: 748 },
      offline: true,
      reducedMotion: 'reduce',
    })
    const ids = process.argv.slice(2)
    for (const demo of demos) {
      if (ids.length && !ids.includes(demo.id)) continue
      // Framework projects already have captures from their HTTP test run.
      if (demo.collection === 'Complete sites') {
        execFileSync('cwebp', ['-quiet', '-q', '87', '-resize', '660', '0', '-o',
          'gallery/previews/' + demo.id + '.webp', 'sites/shots/' + demo.id + '.jpg'])
        continue
      }
      await page.goto(pathToFileURL(demo.path).href)
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((img) => img.decode()))
        // Wait for placement and the viewport fit to settle after font and image loads.
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
      })
      const image = await page.screenshot()
      execFileSync(
        'cwebp',
        [
          '-quiet',
          '-q',
          '89',
          '-resize',
          '660',
          '0',
          '-o',
          'gallery/previews/' + demo.id + '.webp',
          '--',
          '-',
        ],
        { input: image }
      )
    }
  } finally {
    await browser.close()
  }
})()
