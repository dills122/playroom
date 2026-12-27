const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
;(async () => {
  const b = await chromium.launch()
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 880 },
      offline: true,
      reducedMotion: 'reduce',
    })
    const source = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
    await p.addInitScript({ content: source })
    await p.goto(pathToFileURL('docs/components/index.html').href)
    const results = await p.evaluate(async () => {
      const f = document.getElementById('example')
      let bad = []
      for (let [id, e] of Object.entries(library))
        for (let style of e.variants || ['']) {
          const hash = '#' + id + '?palette=midnight&style=' + encodeURIComponent(style)
          const load = new Promise((r) => f.addEventListener('load', r, { once: true }))
          location.hash = hash
          await load
          const d = f.contentDocument
          await d.fonts.ready
          const w = f.contentWindow
          const result = await w.axe.run(d, {
            iframes: false,
            runOnly: ['color-contrast'],
            resultTypes: ['violations'],
          })
          for (const v of result.violations)
            for (const n of v.nodes)
              bad.push([id + style, n.html.slice(0, 95), n.failureSummary.slice(0, 138)])
          const walker = d.createTreeWalker(d.querySelector('main'), NodeFilter.SHOW_TEXT)
          while (walker.nextNode()) {
            const node = walker.currentNode
            if (node.parentElement.closest('script,style,svg,option')) continue
            for (const m of node.data.matchAll(/[A-Za-z]{4,}/g)) {
              const r = d.createRange()
              r.setStart(node, m.index)
              r.setEnd(node, m.index + m[0].length)
              const rects = [...r.getClientRects()]
              if (rects.length > 1 && rects.at(-1).y > rects[0].y + 4) bad.push([id, 'word', m[0]])
            }
          }
        }
      return bad
    })
    require('node:assert/strict').deepEqual(results, [])
    console.log('Midnight guide contrasts and word wrapping passed at 390px')
  } finally {
    await b.close()
  }
})()
