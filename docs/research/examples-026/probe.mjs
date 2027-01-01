// Manual research probe. Run from the repository root with the published package installed.
// This prints observations, including known failures. It is separate from the CI pass criteria.
import { chromium, firefox, webkit } from 'playwright'
import { exampleServer } from '../../../test/worlds/server.mjs'

const theme = new URL('../../../test/after-school-consumer/node_modules/playroom-theme/', import.meta.url)
const { base, server } = await exampleServer(theme)

async function investigate(engine) {
  // Normal Chromium rate limits are essential to reproducing the postcard issue.
  const browser = await engine.launch(
    engine === chromium ? { ignoreDefaultArgs: ['--disable-ipc-flooding-protection'] } : {}
  )
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(base + 'examples/cinema/')
    const nativeStops = await page.evaluate(() => {
      const seats = document.querySelector('#seats')
      const stops = [...seats.querySelectorAll('button:enabled')].filter(b => b.tabIndex === 0)
      // The real example uses native buttons. Mount the grid only in this disposable browser.
      Playroom.grid(seats, 6)
      seats.querySelector('button').focus()
      return stops.length
    })
    const active = () => page.evaluate(() => document.activeElement.textContent.trim().slice(0, 12))
    await page.keyboard.press('ArrowRight')
    const rightFromA1 = await active()
    await page.keyboard.press('ArrowDown')
    const down = await active()
    const stopsAfterDisable = await page.evaluate(() => {
      document.activeElement.disabled = true
      return [...document.querySelectorAll('#seats button:enabled')].filter(b => b.tabIndex === 0).length
    })

    await page.goto(base + 'web/fizz/')
    const saves = await page.evaluate(() => {
      function trySlot(sets) {
        const key = 'probe.fizz.' + sets.length
        localStorage.setItem(key, JSON.stringify({ unlocked: [0, 2, 2, 11] }))
        const slot = Playroom.saveSlot(key, { unlocked: [] }, { sets, onStatus() {} })
        const caps = Playroom.collection([0, 1, 2], { owned: slot.data.unlocked })
        const initial = { status: slot.status, prizes: caps.items }
        caps.add(1)
        slot.save()
        return { initial, saved: JSON.parse(localStorage.getItem(key)).unlocked }
      }
      return { liveArray: trySlot([]), strictSet: trySlot(['unlocked']) }
    })

    await page.goto(base + 'examples/post/')
    const pictures = await page.evaluate(async () => {
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const current = () => ({
        address: location.hash,
        key: document.querySelector('#scenes [aria-pressed=true]').dataset.key,
      })
      for (let step = 1; step <= 220; step++) {
        document.querySelector('#next').click()
        await wait(14)
        const { address, key } = current()
        if (address !== '#picture/' + key) {
          await wait(1400)
          return { step, address, key, afterIdle: current() }
        }
      }
      return { matched: 220 }
    })
    if (errors.length) throw Error(errors.join('\n'))
    console.log(engine.name(), JSON.stringify({ nativeStops, rightFromA1, down, stopsAfterDisable, saves, pictures }))
  } finally {
    await browser.close()
  }
}

try {
  for (const engine of [chromium, firefox, webkit]) await investigate(engine)
} finally {
  server.close()
}
