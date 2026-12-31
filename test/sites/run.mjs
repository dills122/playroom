// Build six complete sites against this checkout's package, then use them like a visitor.
//   npm run test:sites                 every site
//   npm run test:sites -- rindbook     one or more by name
//   npm run test:sites -- --locked     use the public package from each site's lockfile
//   npm run test:sites -- --publish    also copy each site that passes to sites/, which Pages serves
import { execFile } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '../..')
const all = readdirSync(here).filter((name) => existsSync(join(here, name, 'package.json')))
const publish = process.argv.includes('--publish')
const locked = process.argv.includes('--locked')
const names = process.argv.slice(2).filter((name) => !['--publish', '--locked'].includes(name))
const unknown = names.filter((name) => !all.includes(name))
if (unknown.length) throw new Error(`Unknown site ${unknown.join(', ')}. Choose from ${all.join(', ')}`)

const temp = mkdtempSync(join(tmpdir(), 'playroom-sites-'))
const started = Date.now()
const queue = names.length ? [...names] : [...all]
const failed = []
const readPackage = dir => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
const version = locked
  ? readPackage(join(here, '../after-school-consumer')).dependencies['playroom-theme']
  : readPackage(root).version

async function test(name) {
  const cwd = join(here, name), installed = join(cwd, 'node_modules/playroom-theme')
  if (locked && readPackage(cwd).dependencies['playroom-theme'] !== version)
    throw Error(name + ' must pin the shared public version ' + version)
  const step = (file, args, timeout = 240000) => run(file, args, { cwd, timeout, maxBuffer: 2 ** 26 })
  await step('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'])
  // Candidate checks cover the next release. Locked checks cover the public download.
  if (!locked) {
    rmSync(installed, { recursive: true, force: true })
    cpSync(join(temp, 'package'), installed, { recursive: true })
  }
  const actual = readPackage(installed)
  if (actual.name !== 'playroom-theme' || actual.version !== version)
    throw Error(name + ' installed ' + actual.name + '@' + actual.version + ', expected playroom-theme@' + version)
  await step('npm', ['run', 'build'])
  const { stdout } = await step(process.execPath, ['check.cjs'])
  if (publish) {
    const live = join(root, 'sites', name)
    rmSync(live, { recursive: true, force: true })
    cpSync(join(cwd, 'site'), live, { recursive: true })
  }
  return stdout.trim().split('\n').at(-1)
}

async function worker() {
  for (let name = queue.shift(); name; name = queue.shift()) {
    const start = Date.now()
    try {
      const result = await test(name)
      console.log(`ok    ${name}: ${result} (${Math.round((Date.now() - start) / 1000)} s)`)
    } catch (error) {
      failed.push(name)
      const output = [error.stdout, error.stderr].join('\n').trim() || error.message
      // Name the failed checks first. Passing ones can fill the end of the output.
      const lines = output.split('\n')
      const reasons = lines.filter((line) => /\bfail|error|expected/i.test(line)).slice(0, 25)
      console.log([`FAIL  ${name}: ${error.cmd ?? ''}`, ...reasons, '  Last lines:', ...lines.slice(-12)].join('\n'))
    }
  }
}

try {
  if (!locked) {
    const { stdout } = await run('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', temp], { cwd: root, maxBuffer: 2 ** 26 })
    await run('tar', ['-xzf', join(temp, JSON.parse(stdout)[0].filename), '-C', temp])
  }
  console.log(`Testing playroom-theme ${version} from ${locked ? 'the npm lockfiles' : 'this checkout'}`)
  await Promise.all([worker(), worker(), worker()])
} finally {
  rmSync(temp, { recursive: true, force: true })
}
console.log(`${failed.length ? 'Failed: ' + failed.join(', ') : 'Every site passed'} in ${Math.round((Date.now() - started) / 1000)} s`)
if (failed.length) process.exitCode = 1
