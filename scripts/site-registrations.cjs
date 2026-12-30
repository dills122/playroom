// One cacheable classic script per site, including all routes. The source
// module beside it is what a developer would put through their own bundler.
const { execFileSync } = require('node:child_process')
const { readFileSync, mkdirSync, writeFileSync } = require('node:fs')
const { buildSync } = require('esbuild')
const { resolve } = require('node:path')
const assert = require('node:assert/strict')
const consumer = process.argv[2]
const root = resolve(consumer || '.')
const cli = consumer ? resolve(root, 'node_modules/playroom-theme/src/check.cjs') : 'src/check.cjs'
const folder = 'after-school/registrations'
if (!consumer) mkdirSync(folder, { recursive: true })
for (const site of ['barbie', 'fffbi', 'kids-wb', 'nick', 'playhouse', 'sector-v']) {
  const dynamic = site === 'nick' ? ['--include=pr-favorite'] : []
  const entry = execFileSync(process.execPath, [cli, 'registrations', 'after-school/' + site, ...dynamic], {encoding:'utf8'})
  const file = folder + '/' + site
  const code = "import { whenReady } from 'playroom-theme/elements'\n" +
    entry.replace('\n\n', '\n\nObject.assign(globalThis.Playroom ||= {}, { whenReady })\n')
  const result = buildSync({
    stdin: { contents: code, resolveDir: root }, bundle: true, format: 'iife', minify: true,
    target: 'es2020', write: false,
    banner: { js: '// playroom-source: ./' + site + '.mjs' },
  })
  for (const [name, data] of [['.mjs', code], ['.js', result.outputFiles[0].text]]) {
    if (consumer) assert.ok(readFileSync(file + name, 'utf8') === data,
      file + name + ' does not match the installed package. Run npm run build.')
    else writeFileSync(file + name, data)
  }
}
