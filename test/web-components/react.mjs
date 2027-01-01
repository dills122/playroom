// Use React from the isolated consumer without adding it to the theme's dependencies.
import { createFixtures } from './fixtures.mjs'
import assert from 'node:assert/strict'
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
const guide = readFileSync(join(base, 'COMPOSING.md'), 'utf8')
const example = guide.match(/^\x60{3}tsx\n([\s\S]*?)^\x60{3}/m)[1]
const counter = buildSync({
  stdin: {
    resolveDir: base, loader: 'tsx',
    contents: example + '\nimport { createRoot } from "react-dom/client"\ncreateRoot(document.body).render(<Counter />)',
  },
  nodePaths: [join(dir, 'node_modules')], jsx: 'automatic',
  loader: { '.woff2': 'dataurl' }, outdir: 'out', bundle: true, write: false,
}).outputFiles.find(file => file.path.endsWith('.js')).text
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
      const [all,setAll]=useState(true)
      return <section>
        <button id="filter" onClick={()=>setAll(!all)}>Filter</button>
        <pr-data><table><thead><tr><th data-sort>Bird</th></tr></thead>
          <tbody>{(all ? ['Robin','Owl'] : ['Robin','Owl','Crane']).map(name=>
            <tr key={name}><td>{name}</td></tr>)}</tbody>
        </table></pr-data>
        <pr-tabs role="tablist" options={{change:(index)=>{window.seen.push([index,epoch]);setCount(n=>Math.min(n+1,200))}}}>
          <button role="tab" aria-controls="a">One</button>
          <button role="tab" aria-controls="b">Two</button>
        </pr-tabs>
        <p id="a" role="tabpanel">One</p><p id="b" role="tabpanel">Two</p>
        <button id="rerender" onClick={()=>setEpoch(e=>e+1)}>Render</button>
        <output>{count}</output>
      </section>
    }
    // Everything is written inline, as in a first draft. Stop at 100 renders to bound a loop.
    const birds=[{id:1,name:'Owl',night:true},{id:2,name:'Robin'},{id:3,name:'Nightjar',night:true}]
    function Birds({fresh}){
      const [found,setFound]=useState([])
      const [mark,setMark]=useState('')
      window.birdRenders++
      if(window.birdRenders>100) return null
      return <section>
        <button id="mark" onClick={()=>setMark(m=>m+'!')}>Mark</button>
        <pr-catalog options={{
          items: fresh ? birds.filter(bird=>bird.night) : birds,
          render: bird=>{
            const li=document.createElement('li'), button=document.createElement('button')
            button.textContent=bird.name+mark
            button.onclick=()=>setMark(m=>m+'?')
            li.append(button)
            return li
          },
          change: list=>setFound(list)
        }}><ul className="pr-catalog"></ul></pr-catalog>
        <output>{found.length}</output>
      </section>
    }
    window.startBirds=(fresh)=>{
      window.birdRenders=0
      const host=document.querySelector('#birds')
      window.birdRoot?.unmount()
      window.birdRoot=createRoot(host)
      birdRoot.render(<StrictMode><Birds fresh={fresh}/></StrictMode>)
    }
    // Transfer the fixture nodes through refs to preserve references in helper options.
    // React owns each live host and writes a fresh options object on every render.
    window.mountBindings=()=>{
      const sources=window.sources
      const root=createRoot(document.querySelector('main'))
      const refs=sources.map(source=>node=>{if(node)node.append(...source.childNodes)})
      window.renderBindings=epoch=>root.render(sources.map((s,i)=>React.createElement(s.localName,{
        key:s.localName,ref:refs[i],options:{...s.options, change:()=>{ window.epoch=epoch }},
        'data-epoch':epoch
      })))
      window.clearBindings=()=>root.unmount()
      renderBindings(0)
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
    const guidePage = await browser.newPage({ offline: true })
    await guidePage.addScriptTag({ content: counter })
    await guidePage.waitForFunction(() => document.querySelector('output')?.value === 'mint')
    await guidePage.getByRole('button', { name: 'Berry' }).click()
    await guidePage.getByText('Changes · 1').waitFor()
    assert.equal(await guidePage.inputValue('select'), 'berry')
    await guidePage.selectOption('select', 'mint')
    await guidePage.getByText('Changes · 2').waitFor()
    assert.equal(await guidePage.textContent('output'), 'mint')
    await guidePage.close()
    const p = await browser.newPage({ offline: true })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 115))
    })
    p.setDefaultTimeout(8000)
    await p.setContent('<div id="ssr">' + html + '</div><div id="tabs"></div><div id="birds"></div>')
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
    await p.click('pr-data th button')
    await p.click('#filter')
    await p.waitForFunction(() => document.querySelector('tbody').textContent === 'CraneOwlRobin')
    await p.click('#filter')
    await p.waitForFunction(() => document.querySelector('tbody').textContent === 'OwlRobin')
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
    for (const fresh of [false, true]) {
      await p.evaluate((fresh) => startBirds(fresh), fresh)
      await p.waitForTimeout(250)
      const text = () => p.locator('#birds').innerText().then((s) => s.split(/\s+/).join(' ').trim())
      const mounted = { renders: await p.evaluate(() => birdRenders), text: await text() }
      // A new closure must reach the tiles, and redrawing them must keep the keyboard's place.
      await p.click('#mark')
      await p.waitForTimeout(80)
      // Safari does not focus a clicked button, so look at focus after a key press only.
      if (!fresh) {
        await p.focus('#birds li:nth-child(2) button')
        await p.keyboard.press('Enter')
        await p.waitForTimeout(80)
      }
      const after = { renders: await p.evaluate(() => birdRenders), text: await text(), focus: fresh ? '' : await p.evaluate(() => document.activeElement.textContent) }
      console.log(engine.name(), fresh ? 'inline items' : 'inline functions', mounted, after)
      const want = fresh
        ? ['Mark Owl Nightjar 2', 'Mark Owl! Nightjar! 2', '']
        : ['Mark Owl Robin Nightjar 3', 'Mark Owl!? Robin!? Nightjar!? 3', 'Robin!?']
      if (mounted.renders > 8 || after.renders > 20 || [mounted.text, after.text, after.focus].join('|') !== want.join('|'))
        process.exitCode = 1
    }
    await p.evaluate(() => birdRoot.unmount())
    await p.evaluate(
      ({ factory, elements }) => {
        const active = Object.fromEntries(Object.entries(elements).filter(([, s]) => s.binding))
        // Construct in a detached document so preparation does not itself mount helpers.
        const build = Function(
          'document',
          'return (' + factory + ')'
        )(document.implementation.createHTMLDocument())
        window.sources = build({ elements: active, preset: 'midnight', kind: 'valid' })
        document.body.innerHTML = '<div id="first"></div><div id="second"></div><main></main>'
        window.setupErrors = []
        document.addEventListener('pr-error', (e) => setupErrors.push(e.detail.error.message))
        mountBindings()
      },
      { factory: String(createFixtures), elements }
    )
    await p.waitForSelector('[data-epoch="0"]', { state: 'attached' })
    await p.evaluate(() => {
      window.live = [...document.querySelector('main').children].map((el) => [el, el.controller])
      renderBindings(1)
    })
    await p.waitForSelector('[data-epoch="1"]', { state: 'attached' })
    const result = await p.evaluate(() => {
      const changed = live
        .filter(([el, c]) => !c || el.controller !== c)
        .map(([el]) => el.localName)
      document.querySelector('pr-favorite button').click()
      clearBindings()
      return {
        changed,
        setupErrors,
        epoch,
        count: live.length,
        retained: live.filter(([el]) => el.controller || el.control).length,
      }
    })
    console.log(engine.name(), result)
    if (
      result.changed.length ||
      result.setupErrors.length ||
      result.retained ||
      result.count !== 40 ||
      result.epoch !== 1 ||
      errors.length
    )
      process.exitCode = 1
  } finally {
    await browser.close()
  }
}
