// Use React from the isolated consumer without adding it to the theme's dependencies.
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { buildSync } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'

const dir = resolve(process.argv[2]),
  base = resolve(process.argv[3] || '.')
const requireApp = createRequire(join(dir, 'package.json'))
const React = requireApp('react'),
  { renderToString } = requireApp('react-dom/server')
const { elements } = JSON.parse(readFileSync(join(base, 'catalog.json')))
const tags = Object.keys(elements)
const html = renderToString(
  React.createElement(
    'main',
    null,
    ...tags.map((tag) => React.createElement(tag, { manual: '', key: tag }, 'Note'))
  )
)
const bundle = buildSync({
  stdin: {
    resolveDir: dir,
    loader: 'jsx',
    contents: `
    import React,{useState,StrictMode} from 'react'
    import {createRoot,hydrateRoot} from 'react-dom/client'
    const tags=${JSON.stringify(tags)}
    function Matrix({round}){
      React.useEffect(()=>{window.hydrated=true},[])
      return <main>{tags.map(tag=>React.createElement(tag,{manual:'',key:tag,options:{change:()=>{}},tone:round?'info':undefined},round?'Edited':'Note'))}</main>
    }
    const root=hydrateRoot(document.querySelector('#ssr'),<Matrix round={0}/>,{onRecoverableError:e=>window.hydrationErrors.push(e.message)})
    window.update=()=>root.render(<Matrix round={1}/>)
    window.release=()=>root.unmount()
    function Tabs(){
      const [count,setCount]=useState(0)
      const [epoch,setEpoch]=useState(0)
      return <section>
        <pr-tabs role="tablist" options={{change:(index)=>{window.seen.push([index,epoch]);setCount(n=>Math.min(n+1,200))}}}>
          <button role="tab" aria-controls="a">One</button>
          <button role="tab" aria-controls="b">Two</button>
        </pr-tabs>
        <p id="a" role="tabpanel">One</p><p id="b" role="tabpanel">Two</p>
        <button id="rerender" onClick={()=>setEpoch(e=>e+1)}>Render</button>
        <output>{count}</output>
      </section>
    }
    window.start=()=>createRoot(document.querySelector('#tabs')).render(<StrictMode><Tabs/></StrictMode>)
  `,
  },
  define: { 'process.env.NODE_ENV': '"development"' },
  bundle: true,
  write: false,
}).outputFiles[0].text
for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const p = await browser.newPage({ offline: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 115))
    })
    p.setDefaultTimeout(8000)
    await p.setContent('<div id="ssr">' + html + '</div><div id="tabs"></div>')
    await p.evaluate(() => {
      window.seen = []
      window.hydrationErrors = []
      window.originals = [...document.querySelector('main').children]
    })
    await p.addScriptTag({ content: bundle })
    await p.waitForFunction(() => window.hydrated)
    const initialOptions = await p.evaluate(
      () => originals.filter((el) => el.options?.change).length
    )
    await p.addScriptTag({ path: join(base, 'dist/elements.js') })
    const mounted = await p.evaluate(
      () => originals.filter((e) => e.isConnected && e.control && !e.controller).length
    )
    await p.evaluate(() => update())
    await p.waitForFunction(() => originals[0].textContent === 'Edited')
    const updated = await p.evaluate(
      () =>
        originals.filter(
          (e) => e.isConnected && e.control?.dataset.tone === 'info' && e.textContent === 'Edited'
        ).length
    )
    const cleared = await p.evaluate(() => {
      release()
      return originals.filter((e) => !e.isConnected && !e.control && !e.controller).length
    })
    await p.evaluate(() => start())
    await p.waitForFunction(() => seen.length > 0)
    await p.waitForTimeout(500)
    const first = await p.evaluate(() => seen.length)
    await p.click('#rerender')
    await p.waitForTimeout(120)
    const second = await p.evaluate(() => seen.length)
    await p.press('[role="tab"] >> nth=0', 'ArrowRight')
    await p.waitForTimeout(100)
    const final = await p.evaluate(() => ({
      count: seen.length,
      last: seen.at(-1),
      selected: document.querySelector('[aria-selected=true]')?.textContent,
      hydrationErrors,
    }))
    const ok =
      mounted === tags.length &&
      updated === tags.length &&
      cleared === tags.length &&
      !errors.length &&
      !final.hydrationErrors.length &&
      first === 1 &&
      second === 1 &&
      final.count === 2 &&
      final.last.join() === '1,1' &&
      final.selected === 'Two'
    console.log(
      JSON.stringify({
        engine: engine.name(),
        react: React.version,
        initialOptions,
        mounted,
        updated,
        cleared,
        first,
        second,
        ...final,
        errors: errors.slice(0, 3),
        ok,
      })
    )
    if (!ok) process.exitCode = 1
  } finally {
    await browser.close()
  }
}
