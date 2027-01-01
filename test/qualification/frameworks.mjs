// The app compilers cannot resolve packages from Playroom's own dependency tree.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const theme = process.env.PLAYROOM_QA_THEME
const out = process.env.PLAYROOM_QA_OUT
assert.ok(
  theme && out,
  'Use npm run test:qualify to supply the installed package and output folder'
)
mkdirSync(out, { recursive: true })
const report = join(out, 'frameworks.json')
rmSync(report, { force: true })
const dir = mkdtempSync(join(tmpdir(), 'playroom-frameworks-'))
const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' }
const run = (cmd, args) => execFileSync(cmd, args, { cwd: dir, stdio: 'inherit', env })
const build = (name, ...args) => run(join(dir, 'node_modules/.bin', name), args)
const engines = ['chromium', 'firefox', 'webkit']
try {
  for (const file of [
    'angular.ts',
    'playroom.tsx',
    'tsconfig.json',
    'src',
    'package.json',
    'package-lock.json',
  ])
    cpSync(join('test/frameworks', file), join(dir, file), { recursive: true })
  run('npm', ['ci', '--ignore-scripts', '--prefer-offline', '--no-fund', '--no-audit'])
  // Copy the already installed, dependency-free runtime. No local path aliases or symlinks.
  cpSync(theme, join(dir, 'node_modules/playroom-theme'), { recursive: true })
  // Strictly type-check the exact TypeScript and React examples in the package.
  const guide = readFileSync(join(theme, 'COMPOSING.md'), 'utf8')
  const examples = [...guide.matchAll(/^\x60{3}(tsx?)\n([\s\S]*?)^\x60{3}/gm)]
  assert.deepEqual([...new Set(examples.map(m => m[1]))], ['ts', 'tsx'])
  examples.forEach(([, ext, code], i) => writeFileSync(join(dir, 'guide-' + i + '.' + ext), code))
  build('ngc', '-p', 'tsconfig.json')
  build(
    'esbuild',
    'compiled/angular.js',
    'compiled/playroom.js',
    '--bundle',
    '--outdir=dist-app',
    '--format=iife'
  )
  build('astro', 'build')
  for (const engine of engines)
    run(process.execPath, [resolve('test/framework-smoke.mjs'), dir, engine])
  const versions = JSON.parse(readFileSync(join(dir, 'package.json'))).dependencies
  const rows = [
    [
      'React ' + versions.react,
      ['pr-tabs', 'pr-dialog', 'pr-toast', 'pr-button'],
      'Strict Mode cleanup, linked tabs and select, panel visibility, confirmation and Undo.',
    ],
    [
      'Angular ' + versions['@angular/core'],
      ['pr-picker', 'pr-button'],
      'Strict templates, picker and select, signals, silent partner updates and counter reset.',
    ],
    [
      'Astro ' + versions.astro,
      ['pr-favorite'],
      'Server-generated album with scripts disabled, then Sun toggled while Moon stayed unselected.',
    ],
  ].map(([title, components, detail]) => ({ title, components, detail, engines }))
  writeFileSync(report, JSON.stringify(rows, null, 2) + '\n')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
