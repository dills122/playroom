const test = require('node:test')
const assert = require('node:assert/strict')
const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, dirname, resolve } = require('node:path')
const { spawnSync } = require('node:child_process')
const catalog = require('../catalog.json')
const cli = resolve(__dirname, '..', require('../package.json').bin.playroom)

function check(t, files, ...paths) {
  const cwd = mkdtempSync(join(tmpdir(), 'playroom-check-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  for (const [name, source] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, name)), { recursive: true })
    writeFileSync(join(cwd, name), source)
  }
  const result = spawnSync(process.execPath, [cli, 'check', ...paths], { cwd, encoding: 'utf8' })
  assert.ifError(result.error)
  return result
}

function clean(result) {
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout + result.stderr, '')
}

const core =
  '<link href="https://cdn.jsdelivr.net/npm/playroom-theme@0.16.0/playroom.css" rel="stylesheet">'
test('check reports class typos, missing add-ons and absent prebuilt utilities at the source', (t) => {
  const result = check(t, {
    'index.html':
      core +
      '\n<section class="pr-spotlight-title pr-buton mt-4 mt-8 gap-8 text-3xl md:hidden max-w-prose"></section>',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /index\.html:2:\d+.*pr-spotlight-title.*scene\.css/)
  assert.match(result.stderr, /pr-buton .*pr-button/)
  for (const utility of ['mt-8', 'gap-8', 'text-3xl', 'md:hidden', 'max-w-prose']) {
    if (!catalog.utilities.includes(utility))
      assert.ok(result.stderr.includes(utility), result.stderr)
  }
  assert.doesNotMatch(result.stderr, /mt-4\b/)
})
test('check keeps each HTML page’s linked styles separate and follows local CSS imports', (t) => {
  const result = check(t, {
    'css/base.css': '@import url("playroom-theme/playroom.css");',
    'css/full.css': '@import "./base.css"; @import "playroom-theme/scene.css";',
    'wrong.html': '<link rel="stylesheet" href="./css/base.css"><b class="pr-spotlight-title">',
    'right.html':
      '<link rel="stylesheet" href="css/full.css?v=1"><b class="pr-spotlight-title pr-button">',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /wrong\.html:1:.*scene\.css/)
  assert.doesNotMatch(result.stderr, /right\.html/)
})
test('check follows Vite entry imports, JSX literals, CSS and module cycles without executing source', (t) => {
  const files = {
    'index.html': '<script type="module" src="/src/main.tsx"></script>',
    'src/main.tsx': 'import "./site.css"; import { Card } from "./Card"; throw Error("never run")',
    'src/site.css':
      '@import "tailwindcss"; @import "playroom-theme"; @import "playroom-theme/collection.css";',
    'src/Card.tsx':
      'import "./main"; export const Card = () => <article onClick={() => go()} style={{ color }} className={"pr-card pr-ribbon gap-37"}/>',
  }
  clean(check(t, files, 'index.html'))
  files['src/site.css'] =
    '@import "playroom-theme/native.css"; /* @import "playroom-theme/collection.css"; */'
  const result = check(t, files)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /Card\.tsx:1:.*pr-ribbon.*collection\.css/)
  assert.match(result.stderr, /gap-37.*native\.css/)
  assert.doesNotMatch(result.stderr, /pr-card|never run/)
})
test('check ignores dynamic values, app styles, comments, unrelated attributes and dependency folders', (t) => {
  clean(
    check(t, {
      'index.html':
        core +
        `
      <style>.pr-custom, .mt-77 { margin: 1rem } [data-playroom="marina"] { color: blue }</style>
      <!-- <div class="pr-missing"> -->
      <main data-playroom="marina"><b class="pr-custom pr-chip mt-77" data-tone="mint"></b></main>
      <i class="site-title" data-tone="red"></i>`,
      'src/App.tsx':
        'const item = <div className={active ? "pr-" + kind : ""} data-tone={current} />',
      'node_modules/other/index.html': '<b class="pr-typo">',
      'dist/index.html': '<b class="pr-typo">',
    })
  )
})
test('check suggests known values for palette, axis and tone typos', (t) => {
  const result = check(t, {
    'index.html':
      core +
      '<div data-playroom="arcdae" data-density="cmpact"><b class="pr-chip" data-tone="mnit">',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /arcdae.*arcade/)
  assert.match(result.stderr, /cmpact.*compact/)
  assert.match(result.stderr, /mnit.*mint/)
})
test('check recognizes individual component imports, Tailwind padding and material sheets', (t) => {
  clean(
    check(t, {
      'index.html': `<style>
      @import 'playroom-theme/tokens.css';
      @import 'playroom-theme/window.css';
      @import 'playroom-theme/materials/foil.css';
    </style><div data-playroom="shelf" class="pr-window pr-4" data-material="foil"></div>`,
    })
  )
})
test('check reads custom element style requirements from the shipped catalog', (t) => {
  const [tag, meta] = Object.entries(catalog.elements).find(
    ([, e]) => e.style && e.style !== 'playroom.css'
  )
  const result = check(t, { 'card.html': core + '<' + tag + '></' + tag + '>' })
  assert.equal(result.status, 1)
  assert.ok(result.stderr.includes(tag) && result.stderr.includes(meta.style), result.stderr)
})
test('check understands bundled sheets and helpers that share class names with utilities', (t) => {
  clean(
    check(t, {
      'index.html':
        core +
        '<style>@import "playroom-theme/world.css"; @import "playroom-theme/scene.css"; @import "playroom-theme/stage.css";</style>' +
        '<div class="pr-adaptive pr-screen"><span class="pr-stamp"></span><button class="pr-button pr-stamp"></button></div>',
      'led.html':
        core +
        '<link rel="stylesheet" href="world.css"><b class="pr-counter" data-look="led">20</b>',
    })
  )
})
test('check follows Astro frontmatter and style imports and ignores script templates', (t) => {
  clean(
    check(
      t,
      {
        'index.astro':
          '---\nimport "./base.css"\n---\n<div class="pr-card pr-spotlight"></div><script>const snippet = "<b class=\'pr-fake\'>"</script>',
        'base.css': '@import "playroom-theme/native.css"; @import "playroom-theme/scene.css";',
      },
      'index.astro'
    )
  )
})
test('both activities and world style the orb class and element', (t) => {
  const catalog = require('../catalog.json')
  assert.equal(catalog.classes['pr-orb'].style, 'activities.css')
  assert.equal(catalog.elements['pr-orb'].style, 'activities.css')
  const usage = core + '<script src="elements.js"></script><button class="pr-button pr-orb"></button><pr-orb></pr-orb>'
  clean(check(t, {
    'activities.html': '<link href="activities.css">' + usage,
    'world.html': '<link href="world.css">' + usage,
  }))
  const result = check(t, { 'missing.html': usage })
  assert.equal(result.status, 1)
  assert.equal(result.stderr.match(/pr-orb needs activities\.css/g)?.length, 2)
})

test('recognizes called imports in literal loops without sharing unrelated project registrations', (t) => {
  const result = check(t, {
    'react/package.json': '{}',
    'vue/package.json': '{}',
    'react/main.tsx': "import 'playroom-theme/native.css'\n" +
      "import { defineButton as mount, defineCard } from 'playroom-theme/elements'\n" +
      'for (const register of [mount, defineCard]) register()\n' +
      'const app = <pr-card><pr-button/></pr-card>',
    'vue/main.js': "import 'playroom-theme/native.css'\n" +
      "import { defineCard, defineButton } from 'playroom-theme/elements'\n" +
      'for (const bind of [\n  defineCard,\n]) { bind() }\n' +
      'for (const bind of [defineButton]) inspect(bind)\n' +
      'for (const bind of [defineButton]) other()\n' +
      '/* for (const f of [defineButton]) f() */\n' +
      'const sample = "for (const f of [defineButton]) f()"',
    'vue/App.vue': '<template><pr-card><pr-button/></pr-card></template>',
  }, 'react', 'vue')
  assert.equal(result.status, 1)
  assert.equal(result.stderr.trim().split('\n').length, 1)
  assert.match(result.stderr, /App\.vue.*defineButton\(\)/)
})

test('sibling source folders in one app can still share their layout', (t) => {
  clean(check(t, {
    'src/base.js': "import 'playroom-theme/native.css'; defineButton()",
    'pages/index.tsx': 'const app = <pr-button/>',
  }, 'src', 'pages'))
})

test('Astro output uses only linked local bundle evidence and keeps source checks independent', (t) => {
  const head = '<link rel="stylesheet" href="/docs/site/_astro/ui.abcdef12.css">' +
    '<script type="module" src="/docs/site/_astro/main-abcdef12.js"></script>'
  const result = check(t, {
    'site/_astro/ui.abcdef12.css': '.pr-button,.pr-dialog{display:block}pr-picker{color:blue}',
    'site/_astro/unlinked.abcdef12.css': '.pr-card{display:block}',
    'site/_astro/main-abcdef12.js': 'import{p}from"./chunk.abcdef12.js";p()',
    'site/_astro/chunk.abcdef12.js': 'let c=globalThis.customElements;function p(){return f("pr-picker","","",z)}' +
      'f("pr-dialog","wrong","dialog");export{p}',
    'site/room/index.html': head + '<button class="pr-button"></button><pr-picker></pr-picker>',
    'site/oops.html': head + '<pr-dialog></pr-dialog><div class="pr-card pr-buton"></div>',
    'site/unlinked.html': '<button class="pr-button"></button>',
    'site/src/page.astro': '<button class="pr-button"></button>',
  })
  assert.equal(result.status, 1)
  assert.doesNotMatch(result.stderr, /index\.html/)
  assert.match(result.stderr, /oops\.html.*defineDialog\(\)/)
  assert.match(result.stderr, /oops\.html.*pr-card needs playroom\.css/)
  assert.match(result.stderr, /oops\.html.*pr-buton is an unknown/)
  assert.match(result.stderr, /unlinked\.html.*pr-button needs playroom\.css/)
  assert.match(result.stderr, /page\.astro.*pr-button needs playroom\.css/)
})
test('check maps a deployed Astro prefix to the checked folder regardless of its name', (t) => {
  const files = {
    'dist/rooms/one/index.html': '<link rel="stylesheet" href="/docs/playroom/_astro/ui.abcdef12.css?v=2">' +
      '<script type="module" src="/docs/playroom/_astro/main-abcdef12.js"></script>' +
      '<button class="pr-button"></button><pr-picker></pr-picker>',
    'dist/_astro/ui.abcdef12.css': '.pr-button{display:block}pr-picker{color:blue}',
    'dist/_astro/main-abcdef12.js': 'import "/docs/playroom/_astro/chunk.abcdef12.js"',
    'dist/_astro/chunk.abcdef12.js': 'let c=globalThis.customElements;f("pr-picker","","",z)',
  }
  clean(check(t, files, 'dist', '--base', '/docs/playroom/'))
  clean(check(t, files, '--base=/docs/playroom', 'dist'))
  assert.equal(check(t, files, 'dist').status, 1)
  const { ['dist/_astro/ui.abcdef12.css']: css, ...missing } = files
  const result = check(t, { ...missing, 'dist/_astro/other.abcdef12.css': css }, 'dist', '--base=/docs/playroom/')
  assert.equal(result.status, 1)
  assert.match(result.stderr, /pr-button needs playroom\.css/)
  delete files['dist/_astro/chunk.abcdef12.js']
  assert.match(check(t, files, 'dist', '--base=/docs/playroom/').stderr, /pr-picker has no visible registration/)
})

test('an explicit base matches a whole path and never falls back to an inferred mount', (t) => {
  const files = {
    'playroom/index.html': '<link rel="stylesheet" href="/playroom/_astro/ui.abcdef12.css"><div class="pr-card"></div>',
    'playroom/_astro/ui.abcdef12.css': '.pr-card{display:block}',
  }
  clean(check(t, files, 'playroom'))
  clean(check(t, files, 'playroom', '--base=/playroom/'))
  for (const value of ['/', '/play', '/another/playroom/']) {
    const result = check(t, files, 'playroom', '--base', value)
    assert.equal(result.status, 1)
    assert.match(result.stderr, /pr-card needs playroom\.css/)
  }
})

test('a deployment base keeps relative imports and looks for the linked file within the output', (t) => {
  const files = {
    'dist/index.html': '<link href="./styles.css" rel="stylesheet"><div class="pr-card"></div>',
    'dist/styles.css': '@import "/gallery/_astro/theme.abc1234.css";',
    'dist/_astro/theme.abc1234.css': '.pr-card{display:block}',
  }
  clean(check(t, files, 'dist', '--base=/gallery/'))
  files['dist/index.html'] = '<link href="/gallery/playroom.css" rel="stylesheet"><div class="pr-card"></div>'
  const missing = check(t, files, 'dist', '--base=/gallery/')
  assert.equal(missing.status, 1)
  assert.match(missing.stderr, /pr-card needs playroom\.css/)
  files['dist/playroom.css'] = '.pr-card{display:block}'
  clean(check(t, files, 'dist', '--base=/gallery/'))
})

test('invalid or repeated deployment paths are usage errors', (t) => {
  for (const args of [
    ['--base'], ['--base='], ['--base', 'relative'], ['--base=https://example.org/'],
    ['--base=//example.org/'], ['--base=/x/../y/'], ['--base=/docs?site'], ['--base=/a/', '--base=/b/'],
  ]) {
    const result = check(t, { 'index.html': '<p>Home</p>' }, ...args)
    assert.equal(result.status, 2, String(args))
    assert.match(result.stderr, /--base/)
  }
})

test('check reports missing or unsupported inputs as usage errors', (t) => {
  const result = check(t, {}, 'missing.html')
  assert.equal(result.status, 2)
  assert.match(result.stderr, /missing\.html/)
  assert.doesNotMatch(result.stderr, /at Object\./)
})

test('check reads literal strings inside Astro lists, templates and JSX conditions', (t) => {
  const r = check(t, {
    'one.astro': '<section class:list={["pr-spotlight", { "pr-ribbon": show }]}></section>',
    'two.tsx': 'const a=<pr-button tone="mnit" className={active ? "pr-buton" : "pr-button"}/>',
    'three.tsx': 'const b=<div className={`pr-card pr-bad ${other} pr-${dynamic}`}/>',
    'site.css': '@import "playroom-theme"; .x{color:var(--pr-niik); --pr-local-pet: 2px }',
  })
  assert.equal(r.status, 1)
  for (const name of ['pr-spotlight', 'pr-ribbon', 'mnit', 'pr-buton', 'pr-bad', '--pr-niik'])
    assert.ok(r.stderr.includes(name), r.stderr)
  assert.doesNotMatch(r.stderr, /local-pet|dynamic/)
})
test('Vite root paths stay inside the scanned project', (t) => {
  clean(
    check(t, {
      'vite.config.ts':
        'export default defineConfig({ root: "web" }); throw Error("never execute")',
      'web/index.html': '<script type="module" src="/main.ts"></script><div class="pr-card"></div>',
      'web/main.ts': 'import "playroom-theme/native.css"',
    })
  )
})
test('check traces element registrations per page and distinguishes imports from calls', (t) => {
  const markup = core + '<pr-button><button>Hi</button></pr-button>'
  clean(
    check(t, {
      'a.html': markup + '<script src="dist/elements.js"></script>',
      'b.html': markup + '<script type="module" src="./ui.js"></script>',
      'ui.js': "import { defineButton as mount } from 'playroom-theme/elements'; mount()",
      'c.html': markup + '<script>definePlayroom("pr-button")</script>',
      'd.html': markup + '<script>definePlayroom()</script>',
    })
  )
  const result = check(t, {
    'a.html': markup + '<script src="elements.js"></script>',
    'b.html':
      markup +
      '<script type="module">import {defineButton} from "playroom-theme/elements"; defineCard(); /* defineButton() */</script>',
  })
  assert.equal(result.status, 1)
  assert.match(result.stderr, /b.html.*defineButton\(\)/)
  assert.doesNotMatch(result.stderr, /a.html/)
})
test('check reports literal configuration mistakes but leaves runtime expressions alone', (t) => {
  const result = check(t, {
    'a.html':
      core +
      '<script src="elements.js"></script><pr-grid columns="0"></pr-grid><pr-picker active="-1"></pr-picker><pr-toast duration="soon" options="{}"></pr-toast>',
  })
  for (const hint of [
    'positive integer',
    'non-negative index',
    'non-negative duration',
    'JavaScript property',
  ])
    assert.ok(result.stderr.includes(hint), result.stderr)
  clean(
    check(t, {
      'a.tsx':
        "import 'playroom-theme/playroom.css';defineButton();const item=<pr-button options={opts}><button>Hi</button></pr-button>",
    })
  )
})

test('rendered snapshots prove registration only for hosts marked by the runtime', (t) => {
  clean(
    check(t, {
      'snapshot.html': core + '<pr-button data-pr-host="wrap"><button>Go</button></pr-button>',
    })
  )
  const result = check(t, {
    'snapshot.html':
      core + '<pr-button data-pr-host="wrap"><button>Go</button></pr-button><pr-card></pr-card>',
  })
  assert.match(result.stderr, /pr-card has no visible registration/)
})

test('check names the classic linkControls call and only the page missing links.js', (t) => {
  const site = {
    'app/planetarium.js': 'throw Error("never execute")\n  Playroom.linkControls({})',
    'sky.html': '<script defer src="dist/elements.js"></script>\n<script defer src="app/planetarium.js?v=2"></script>',
    'works.html': '<script defer src="https://cdn.example/dist/links.js?v=1"></script><script defer src="app/planetarium.js"></script>',
    'inline.htm': '<script type="text/javascript">\n    window.Playroom.linkControls({})</script>',
  }
  const result = check(t, site)
  assert.equal(result.status, 1)
  assert.match(result.stderr, /planetarium\.js:2:3 .*Playroom\.linkControls.*links\.js.*sky\.html/)
  assert.match(result.stderr, /inline\.htm:2:5 .*Playroom\.linkControls.*links\.js/)
  assert.doesNotMatch(result.stderr, /works\.html|never execute/)
  assert.equal(result.stderr.trim().split('\n').length, 2)
  site['sky.html'] = '<script defer src="dist/links.js"></script>' + site['sky.html']
  site['inline.htm'] = '<script src="./links.js#local"></script>' + site['inline.htm']
  clean(check(t, site))
})

test('check ignores comments, quoted recipes, module entry points and custom helpers', (t) => {
  const call = 'Playroom.linkControls({})'
  clean(check(t, {
    'example.html': `<!-- <script>${call}</script> -->
      <script>const sample = "${call}" // ${call}
       /* ${call} */
       other.Playroom.linkControls({})
      </script>
      <script type="text/plain">${call}</script>`,
    'module.html': `<script type="module">import * as Playroom from "playroom-theme/links";${call}</script>
      <script type="module" src="./module.js"></script>`,
    'module.js': `import * as Playroom from "playroom-theme/links";${call}`,
    'bundle.html': `<script src="dist/custom-bundle.js"></script><script>${call}</script>`,
    'custom.html': `<script src="./custom.js"></script><script>${call}</script>`,
    'custom.js': 'window.Playroom.linkControls = makeLinker()',
    'standalone.js': call,
    'route.vue': `<script>${call}</script>`,
  }))
})

test('check only follows classic scripts inside the selected project', (t) => {
  clean(check(t, {
    'other.js': 'Playroom.linkControls({})',
    'app/index.html': '<script src="../other.js"></script>',
  }, 'app/index.html'))
})

test('check identifies each optional interaction helper per page, including guarded calls', t => {
  const files = {
    'go.js': 'Playroom.coordinateMotion(document, {})\nwindow.Playroom?.safePlacement?.({})\nPlayroom.travel(document)',
    'demo.html': '<script src="dist/connected.js"></script><script src="go.js"></script>',
    'next.html': '<script src="dist/travel.js"></script><script>Playroom.travel(document)</script>',
  }
  const before = check(t, files)
  assert.equal(before.status, 1)
  assert.match(before.stderr, /go\.js:1:1 .*coordinateMotion.*motion\.js.*demo\.html/)
  assert.match(before.stderr, /go\.js:2:1 .*safePlacement.*placement\.js.*demo\.html/)
  assert.match(before.stderr, /go\.js:3:1 .*travel.*travel\.js.*demo\.html/)
  assert.doesNotMatch(before.stderr, /next\.html/)
  files['demo.html'] = ['travel', 'placement', 'motion'].map(name =>
    '<script src="dist/' + name + '.js"></script>').join('') + files['demo.html']
  clean(check(t, files))
})
