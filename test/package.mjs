// Exercise the archive from a clean project outside the repository.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import library from '../docs/components/library.js'
import imports from '../editor/vscode/imports.js'

const dir = mkdtempSync(join(tmpdir(), 'playroom-consumer-'))
const manifest = JSON.parse(readFileSync('package.json', 'utf8'))
const npm = (args, cwd = dir) =>
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd, encoding: 'utf8' })
try {
  const requested = process.argv[2]
  const spec =
    (requested?.endsWith('.tgz') ? resolve(requested) : requested) ||
    JSON.parse(npm(['pack', '--json', '--pack-destination', dir], process.cwd()))[0].filename
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'playroom-smoke', private: true }))
  // The release preparation job tests the archive without installing the repository's dev tools.
  const tools = ['tailwindcss', '@tailwindcss/cli', 'typescript'].map(
    (pkg) => pkg + '@' + manifest.devDependencies[pkg]
  )
  npm(['install', '--ignore-scripts', '--no-audit', '--no-fund', spec, ...tools])

  const require = createRequire(join(dir, 'package.json'))
  const installed = join(dir, 'node_modules', manifest.name)
  const pkg = JSON.parse(readFileSync(join(installed, 'package.json'), 'utf8'))
  assert.equal(pkg.version, manifest.version)
  const catalog = require('playroom-theme/catalog.json')
  assert.equal(catalog.version, pkg.version)
  assert.equal(pkg.customElements, './custom-elements.json')
  const manifestTags = require('playroom-theme/custom-elements.json').modules[0].declarations
  assert.deepEqual(manifestTags.map(entry => entry.tagName), Object.keys(catalog.elements))
  // Exercise the installed command and both Node module styles outside this repository.
  writeFileSync(join(dir, 'consumer.html'), '<link rel="stylesheet" href="native.css"><script defer src="elements.js"></script><pr-button><button>Try</button></pr-button>')
  execFileSync(process.execPath, [join(installed, pkg.bin.playroom), 'check', 'consumer.html'], {cwd:dir})
  execFileSync(process.execPath, ['--input-type=module','-e',`
    import { definePlayroom } from 'playroom-theme/elements'
    import { linkControls } from 'playroom-theme/links'
    import { coordinateMotion } from 'playroom-theme/motion'
    import { safePlacement } from 'playroom-theme/placement'
    import { coverEffect, zoomTo } from 'playroom-theme/effects'
    import { bindScene } from 'playroom-theme/scene-links'
    import { sceneAction, sceneActions, sceneInteractions } from 'playroom-theme/scene-actions'
    import { bindDialogs } from 'playroom-theme/dialogs'
    import { discoveries } from 'playroom-theme/discoveries'
    import { sound } from 'playroom-theme/sound'
    import { travel } from 'playroom-theme/travel'
    import { saveSlot } from 'playroom-theme/progress.js'
    import { catalog } from 'playroom-theme/collection'
    import { grid } from 'playroom-theme/playroom.js'
    definePlayroom()
    if ([saveSlot,catalog,grid,linkControls,coordinateMotion,safePlacement,travel,coverEffect,zoomTo,bindScene,bindDialogs,discoveries,sound,sceneAction,sceneActions,sceneInteractions].some(f=>typeof f !== 'function')) throw Error('missing export')
  `], {cwd:dir})
  for (const font of readdirSync(join(installed, 'fonts')).filter(n=>n.endsWith('.woff2'))) {
    assert.equal(readFileSync(require.resolve('playroom-theme/fonts/'+font)).toString('ascii',0,4),'wOF2')
  }
  const example = JSON.parse(readFileSync(join(installed, 'connected-example.json'), 'utf8'))
  assert.equal(require('playroom-theme/connected.js').validateConnected(example), example)
  for (const entry of Object.keys(manifest.exports)) {
    require.resolve(entry.replace(/^\./, manifest.name))
  }
  // Resolve every declaration through the installed public subpaths, outside the source tree.
  const contracts = readdirSync('test').filter((name) => /^types-.*\.mts$/.test(name))
  for (const name of contracts) cpSync(join('test', name), join(dir, name))
  execFileSync(
    process.execPath,
    [require.resolve('typescript/bin/tsc'), '--module', 'nodenext', '--noEmit', '--strict', ...contracts],
    { cwd: dir, stdio: 'inherit' }
  )
  assert.equal(require('playroom-theme/theme.js').presets.length, 7)
  assert.equal(typeof require('playroom-theme/playroom.js').scene, 'function')

  assert.equal(typeof require('playroom-theme/progress.js').pages, 'function')
  assert.equal(typeof require('playroom-theme/collection.js').collection, 'function')
  for (const name of ['sequence', 'guide', 'activity', 'composition', 'viewport']) {
    const file = require.resolve('playroom-theme/' + name)
    assert.equal(typeof (await import(file))[name], 'function')
    assert.equal(typeof require('playroom-theme/showtime.js')[name], 'function')
  }
  for (const [entry, names] of Object.entries({
    connected: ['connected','resolveConnected','validateConnected','screenToScene','findFreeSpace','compareFrames','auditFrames','copyLayerFields','inspectRange','moveLayer'],
    direction: ['direction', 'movable', 'drawer', 'fitScreen'],
    art: ['archedTitle', 'thread', 'sceneDial', 'turnPage'],
    studio: ['splitPane', 'commands', 'tabs', 'toastQueue'],
    atlas: ['atlas'],
    viewer: ['viewer', 'previewCard'],
    activities: ['connect', 'route', 'match'],
    worlds: ['worlds', 'validateDestinations'],
    world: [
      'connect',
      'history',
      'timeline',
      'place',
      'route',
      'motion',
      'match',
      'actions',
      'pattern',
      'storyboard',
      'announce',
    ],
    question: ['question'],
    geometry: ['plot', 'inspect', 'settle', 'fitMode', 'obstacles'],
  })) {
    const api = await import(require.resolve('playroom-theme/' + entry))
    for (const name of names) assert.equal(typeof api[name], 'function', name)
  }
  assert.equal(typeof require('playroom-theme/world.js').connect, 'function')
  assert.equal(typeof require('playroom-theme/travel.js').travel, 'function')
  assert.equal(typeof require('playroom-theme/direction.js').direction, 'function')
  writeFileSync(
    join(dir, 'index.html'),
    '<button data-playroom="garden" class="pr-button bg-pr-primary">Try it</button>'
  )
  writeFileSync(
    join(dir, 'app.css'),
    `
    @import "tailwindcss" source(none);
    @import "playroom-theme";
    @import "playroom-theme/scene.css";
    @import "playroom-theme/art.css";
    @import "playroom-theme/studio.css";
    @import "playroom-theme/world.css";
    @import "playroom-theme/motion.css";
    @import "playroom-theme/elements.css";
    @import "playroom-theme/reactions.css";
    @import "playroom-theme/path.css";
    @import "playroom-theme/collection.css";
    @import "playroom-theme/materials.css";
    @import "playroom-theme/stage.css";
    @import "playroom-theme/composition.css";
    @import "playroom-theme/direction.css";
    @source "./index.html";
  `
  )
  npm(['exec', '--offline', '--', 'tailwindcss', '-i', 'app.css', '-o', 'dist/app.css'])
  const css = readFileSync(join(dir, 'dist/app.css'), 'utf8')
  assert.ok(css.includes('pr-thread') && css.includes(':defined'), 'element fallback styles')
  for (const selector of [
    '.pr-world',
    '.pr-split',
    '.pr-arch',
    '.pr-orb',
    '.pr-preview-card',
    'pr-twinkle',
    '.pr-stage',
    '.pr-composition',
    'data-pr-fit',
    '::picker(select)',
    '.pr-adventure',
    '.pr-frame',
    '.pr-button',
    '.bg-pr-primary',
    '.pr-scene',
    '.pr-path',
    '.pr-collectible',
    '.pr-binder',
    'data-material',
    'pr-bounce',
  ]) {
    assert.ok(css.includes(selector), selector)
  }
  // The plain CLI leaves relative URLs intact. Follow the documented copy step.
  cpSync(join(installed, 'fonts'), join(dir, 'fonts'), { recursive: true })
  const urls = [...css.matchAll(/url\(["']?([^"')]+\.woff2)/g)].map((match) => match[1])
  assert.equal(urls.length, 4)
  for (const url of urls)
    assert.equal(readFileSync(join(dir, 'dist', url)).toString('ascii', 0, 4), 'wOF2')
  // Compile each distinct guide CSS entry against the installed archive.
  // Sharing a build across identical entries keeps the check cheap.
  const groups = new Map()
  for (const [id,entry] of Object.entries(library)) {
    const input = imports.css(catalog.guides[id].css)
    if (!groups.has(input)) groups.set(input,new Set())
    for (const variant of entry.variants || ['']) {
      for (const [,list] of entry.render(variant).matchAll(/class="([^"]+)"/g)) {
        for (const name of list.split(/\s+/)) if(name.startsWith('pr-')) groups.get(input).add(name)
      }
    }
  }
  for (const [input,classes] of groups) {
    writeFileSync(join(dir,'guide.css'),'@import "tailwindcss" source(none);\n'+input)
    npm(['exec','--offline','--','tailwindcss','-i','guide.css','-o','dist/guide.css'])
    const output=readFileSync(join(dir,'dist/guide.css'),'utf8')
    for (const name of classes) assert.match(output,new RegExp('\\.'+name+'(?![\\w-])'),name+' in '+input)
  }
  console.log('Verified',Object.keys(library).length,'guides across',groups.size,'CSS entries')
  console.log('Installed ' + spec + ' and verified exports, CLI output and local fonts')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
