// A compact review of overall composition, colors and local artwork.
// Browser tests cover hit targets, keyboard operation and exact layout geometry.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const scenes = [
  ['adventures/canopy', 1152, 768, 16],
  ['adventures/canopy', 384, 672, 12],
  ['adventures/sonar', 1152, 768, 16],
  ['adventures/sonar', 840, 396, 12],
  ['adventures/papermoon', 1152, 768, 16],
  ['adventures/papermoon', 384, 672, 12],
  ['capsule/rail', 1152, 768, 16],
  ['capsule/lagoon', 384, 672, 12],
]
const [flag, only] = process.argv.slice(2)
assert(!flag || flag === '--update', 'Usage: node test/visual.mjs [--update [demo-name]]')
const selected = scenes.filter(([path]) => !only || path.endsWith('/' + only))
assert(selected.length, 'No matching demo')

// Average every source pixel exactly once. This avoids depending on a platform's
// image resizing algorithm or on per-glyph edge rasterization.
async function sample({ png, tile = 1 }) {
  const img = new Image()
  img.src = 'data:image/png;base64,' + png
  await img.decode()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const w = (canvas.width = img.naturalWidth)
  const h = (canvas.height = img.naturalHeight)
  ctx.drawImage(img, 0, 0)
  const raw = ctx.getImageData(0, 0, w, h)
  const width = w / tile
  const height = h / tile
  if (!Number.isInteger(width) || !Number.isInteger(height)) throw Error('Invalid tile grid')
  const small = ctx.createImageData(width, height)
  for (let row = 0; row < h; row += tile) {
    for (let col = 0; col < w; col += tile) {
      const target = 4 * ((row / tile) * width + col / tile)
      const sum = [0, 0, 0]
      for (let y = row; y < row + tile; y++) {
        for (let x = col; x < col + tile; x++) {
          const source = 4 * (y * w + x)
          for (let k = 0; k < 3; k++) sum[k] += raw.data[source + k]
        }
      }
      for (let k = 0; k < 3; k++) small.data[target + k] = Math.round(sum[k] / (tile * tile))
      small.data[target + 3] = 255
    }
  }
  canvas.width = width
  canvas.height = height
  ctx.putImageData(small, 0, 0)
  return { width, height, data: Array.from(small.data), png: canvas.toDataURL().split(',')[1] }
}

function compare(expected, actual, tile) {
  const { width, height } = expected
  assert.equal(actual.width, width)
  assert.equal(actual.height, height)
  const count = width * height
  const delta = Array.from({ length: count }, (_, i) => {
    let d = 0
    for (let k = i * 4; k < i * 4 + 3; k++) d += Math.abs(actual.data[k] - expected.data[k])
    return d / 3
  })
  const mean = delta.reduce((sum, d) => sum + d, 0) / count
  const fraction = delta.filter((d) => d > 36).length / count
  // Check small neighborhoods too. A missing station or face can occupy < 1% of the screen.
  let worst = 0,
    at = ''
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let sum = 0
      for (let j = y - 1; j <= y + 1; j++) {
        for (let i = x - 1; i <= x + 1; i++) sum += delta[j * width + i]
      }
      if (sum / 9 > worst) {
        worst = sum / 9
        at = Math.round((x + 0.5) * tile) + ',' + Math.round((y + 0.5) * tile)
      }
    }
  }
  return {
    pass: mean <= 6 && fraction <= 0.045 && worst <= 65,
    detail:
      'mean ' +
      mean.toFixed(1) +
      ', changed ' +
      (100 * fraction).toFixed(1) +
      '%, peak ' +
      worst.toFixed(1) +
      (at ? ' near (' + at + ')' : ''),
  }
}

const browser = await chromium.launch()
const failures = []
try {
  for (const [path, width, height, tile] of selected) {
    const name = path.split('/')[1] + '-' + width + 'x' + height + '.png'
    const baseline = new URL('visual/' + name, import.meta.url)
    const page = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 1,
      colorScheme: 'light',
      reducedMotion: 'reduce',
      offline: true,
      locale: 'en-US',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('requestfailed', (r) => errors.push(r.url() + ' ' + r.failure().errorText))
    await page.goto(new URL('../' + path + '/index.html', import.meta.url).href)
    await page.evaluate(async () => {
      await Promise.all([...document.images].map((img) => img.decode()))
      await document.fonts.ready
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
    })
    const png = await page.screenshot({ animations: 'disabled' })
    const current = await page.evaluate(sample, { png: png.toString('base64'), tile })
    assert.deepEqual(errors, [], name)
    if (flag === '--update') {
      writeFileSync(baseline, Buffer.from(current.png, 'base64'))
      console.log('Recorded', name)
    } else {
      const previous = await page.evaluate(sample, { png: readFileSync(baseline, 'base64') })
      const result = compare(previous, current, tile)
      if (!result.pass) failures.push(name + ' ' + result.detail)
      console.log(name, result.detail)
    }
    await page.close()
  }
} finally {
  await browser.close()
}
assert.deepEqual(
  failures,
  [],
  'Review the rendered demo before refreshing the baseline. See test/visual/README.md.\n' +
    failures.join('\n')
)
