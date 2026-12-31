// Exercise what a visitor can install before this version exists on the registry.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function install(archive) {
  const dir = mkdtempSync(join(tmpdir(), 'playroom-after-school-'))
  process.once('exit', () => rmSync(dir, { recursive: true, force: true }))
  const npm = (args, cwd) => execFileSync('npm', args, { cwd, encoding: 'utf8' })
  const spec = archive ? resolve(archive) : './' +
    JSON.parse(npm(['pack', '--json', '--pack-destination', dir], process.cwd()))[0].filename
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ private: true }))
  npm(['install', '--ignore-scripts', '--no-fund', '--no-audit', spec], dir)
  execFileSync(process.execPath, [
    join(dir, 'node_modules/playroom-theme/src/check.cjs'), 'check', resolve('after-school'),
  ], { cwd: dir, stdio: 'inherit' })
  return pathToFileURL(dir + '/')
}
