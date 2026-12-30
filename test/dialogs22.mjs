import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium, firefox, webkit } from 'playwright'
import { bindDialogs } from 'playroom-theme/dialogs'

assert.equal(typeof bindDialogs, 'function', 'module imports without a DOM')
const folder = process.env.PLAYROOM_CONSUMER
  ? resolve(process.env.PLAYROOM_CONSUMER, 'node_modules/playroom-theme') : process.cwd()
const entry = name => ({ path: resolve(folder, 'dist', name + '.js') })

async function exercise(browser) {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', error => errors.push(error.message))
  p.setDefaultTimeout(4500)
  await p.setContent(`<!doctype html>
    <main data-pr-scope>
      <section id="home" data-pr-room>
        <button id="start" data-pr-open="letter">Read <span>now</span></button>
        <button id="plain" data-pr-open="memo">Native</button>
        <button id="cancelled" data-pr-open="letter" onclick="event.preventDefault()">Cancel</button>
        <button id="untouched">Keep focus</button>
        <section data-pr-scope>
          <button id="other" data-pr-open="letter">Outside</button>
        </section>
      </section>
      <dialog id="memo"><button data-pr-close>Okay</button></dialog>
      <pr-dialog id="letter"><dialog aria-label="Luna">
        <button data-pr-close>Back</button>
      </dialog></pr-dialog>
      <details>
        <summary data-pr-open="postcard">Read postcard</summary>
        <p data-pr-content>Same postcard</p>
      </details>
      <pr-dialog id="postcard"><dialog aria-label="Postcard">
        <form method="dialog"><button>Finish</button></form>
      </dialog></pr-dialog>
    </main>`)
  await p.addScriptTag(entry('dialogs'))
  await p.evaluate(() => {
    window.root = document.querySelector('main')
    window.life = new AbortController()
    window.binding = Playroom.bindDialogs(root, { signal: life.signal })
  })
  // The module does not require registration order, or hijack inline reading.
  await p.locator('summary').press('Enter')
  await p.locator('details[open] p').waitFor()
  await p.addScriptTag(entry('elements'))
  await p.locator('#start[aria-haspopup=dialog]').waitFor()
  assert.equal(await p.locator('summary').getAttribute('aria-haspopup'), null)
  assert.ok(await p.locator('details[open] p').isVisible())
  await p.locator('summary').press('Enter')
  await p.locator('summary[aria-haspopup=dialog]').press('Space')
  await p.locator('#postcard dialog[open] p').waitFor()
  assert.equal(await p.locator('[data-pr-content]').count(), 1)
  await p.click('#postcard button')
  await p.locator('details [data-pr-content]').waitFor({ state: 'attached' })
  await p.locator('summary:focus').waitFor()
  assert.equal(await p.locator('details').getAttribute('open'), null)

  for (const id of ['#other', '#cancelled', '#plain']) {
    await p.click(id)
    assert.equal(await p.locator('dialog[open]').count(), 0)
  }
  await p.click('#start span')
  await p.locator('#letter dialog[open]').waitFor()
  await p.evaluate(() => {
    const old = document.querySelector('#start')
    const next = old.cloneNode(true)
    next.id = 'replacement'
    old.replaceWith(next)
  })
  await p.keyboard.press('Escape')
  await p.locator('#replacement:focus').waitFor()
  await p.locator('#replacement').press('Enter')
  await p.click('#letter button')
  await p.locator('#replacement:focus').waitFor()

  // Replace and move a Web Component without reinstalling the binding.
  await p.evaluate(() => {
    const host = document.getElementById('letter')
    const next = host.cloneNode(true)
    host.replaceWith(next)
    root.prepend(next)
  })
  await p.click('#replacement')
  await p.locator('#letter dialog[open]').waitFor()
  await p.evaluate(() => {
    document.querySelector('#letter dialog').close()
    document.getElementById('untouched').focus()
  })
  await p.locator('#untouched:focus').waitFor()
  await p.locator('summary').click()
  await p.locator('#postcard dialog[open] p').waitFor()
  await p.evaluate(() => {
    life.abort()
    binding.destroy()
    binding.refresh()
  })
  assert.equal(await p.locator('dialog[open]').count(), 0)
  assert.equal(await p.locator('details p').count(), 1)
  await p.locator('summary').press('Enter')
  await p.locator('details[open] p').waitFor()
  await p.locator('summary').press('Enter')

  // The native dialog belongs to Worlds, the wrapped one to bindDialogs.
  await p.addScriptTag(entry('worlds'))
  for (const worldFirst of [true, false]) {
    await p.evaluate(first => {
      if (first) window.world = Playroom.worlds(root, { history: false })
      window.binding = Playroom.bindDialogs(root)
      if (!first) window.world = Playroom.worlds(root, { history: false })
    }, worldFirst)
    await p.click('#plain')
    await p.locator('#memo[open]').waitFor()
    await p.click('#memo button')
    await p.click('#replacement')
    await p.locator('#letter dialog[open]').waitFor()
    await p.click('#letter button')
    assert.deepEqual(await p.evaluate(() => world.visited), ['home', 'memo'])
    await p.evaluate(() => { binding.destroy(); world.destroy() })
  }

  // An isolated component may use a shadow root and provide a custom return link.
  await p.evaluate(() => {
    const shadow = document.body.appendChild(document.createElement('div')).attachShadow({ mode: 'open' })
    shadow.innerHTML = '<button data-pr-open="a:b">Shadow</button><button id="fallback">Return</button>' +
      '<pr-dialog id="a:b"><dialog aria-label="Inbox"><button data-pr-close>Done</button></dialog></pr-dialog>'
    window.shadowBinding = Playroom.bindDialogs(shadow, { returnTarget: id =>
      id === 'a:b' ? shadow.querySelector('#fallback') : null })
  })
  await p.getByText('Shadow').click()
  await p.getByText('Shadow').evaluate(el => el.remove())
  await p.getByText('Done').click()
  await p.locator('#fallback:focus').waitFor()
  await p.evaluate(() => shadowBinding.destroy())
  assert.deepEqual(errors, [])
}

const engines = process.argv.includes('--chromium') ? [chromium]
  : process.argv.includes('--engines') ? [firefox, webkit] : [chromium, firefox, webkit]
for (const engine of engines) {
  const browser = await engine.launch()
  try {
    await exercise(browser)
    console.log(engine.name(), 'dialog triggers, delayed registration, scoped focus, Worlds and cleanup passed')
  } finally {
    await browser.close()
  }
}
