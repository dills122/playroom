/* Capture the actual composition, including the custom underlay and Playroom buttons.
   Run from the repository root with node scripts/wireframe-previews.cjs. */
const { chromium } = require('playwright')
const { writeFileSync, mkdirSync } = require('node:fs')
const { pathToFileURL } = require('node:url')
;(async () => {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1030, height: 750 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e))
    await page.goto(pathToFileURL('wireframes/index.html').href)
    await page.evaluate(() => document.fonts.ready)
    mkdirSync('wireframes/thumbs', { recursive: true })
    const keys = await page
      .locator('#tiles article')
      .evaluateAll((items) => items.map((a) => a.dataset.key))
    if (!keys.length) throw Error('Gallery missing')
    for (const key of keys) {
      await page.evaluate((key) => (location.hash = key), key)
      await page.waitForSelector('#sheet[data-layout="' + key + '"] #board[data-arranged]', {
        timeout: 3200,
      })
      const image = await page.locator('#sheet').screenshot()
      const webp = await page.evaluate(async (src) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + src
        await img.decode()
        const c = document.createElement('canvas')
        c.width = 480
        c.height = 278
        const ctx = c.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, c.width, c.height)
        return c.toDataURL('image/webp', 0.9).split(',')[1]
      }, image.toString('base64'))
      writeFileSync('wireframes/thumbs/' + key + '.webp', Buffer.from(webp, 'base64'))
    }
    if (errors.length) throw errors[0]
    console.log('Made', keys.length, 'sketch previews')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
