// Run after npm run build. Use the same npm package in the tutorials and the editor's Astro export.
import { execFileSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../', import.meta.url))
const tmp = mkdtempSync(join(tmpdir(), 'playroom-starters-'))
try {
  const [archive] = JSON.parse(execFileSync('npm', [
    'pack', '--ignore-scripts', '--json', '--pack-destination', tmp
  ], { cwd: repo, encoding: 'utf8' }))
  cpSync(join(tmp, archive.filename), join(repo, 'starters/playroom-theme.tgz'))
  // Pinecone FM has its own builder but ships the very same offline package.
  execFileSync(process.execPath, ['scripts/build-astro.mjs', join(tmp, archive.filename)], {
    cwd: repo, stdio: 'inherit'
  })
  for (const name of ['moon-mail', 'bubble-bay']) {
    const cwd = join(repo, 'examples', name)
    const lock = join(cwd, 'package-lock.json')
    const data = JSON.parse(readFileSync(lock, 'utf8'))
    // npm may otherwise reuse the previous integrity for a file with the same name.
    delete data.packages['node_modules/playroom-theme']
    writeFileSync(lock, JSON.stringify(data, null, 2) + '\n')
    execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--prefer-offline',
      '--no-fund', '--no-audit'], { cwd, stdio: 'inherit' })
    const installed = JSON.parse(readFileSync(lock, 'utf8')).packages['node_modules/playroom-theme']
    if (installed.integrity !== archive.integrity) throw Error('Stale local package in ' + name)
    execFileSync(process.execPath, ['scripts/build-' + name + '.mjs'], { cwd: repo, stdio: 'inherit' })
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
