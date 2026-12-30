// Run from the repository root with both historical commits available.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path/posix'
import { gzipSync } from 'node:zlib'
import { transformSync } from 'esbuild'

const [, , original = 'b5be7fe', patch = '55321c5'] = process.argv
const office = 'adventures/lady-international'
const rows = []
for (const version of [original, patch, null]) {
  const read = file => version
    ? execFileSync('git', ['show', version + ':' + file], { encoding: 'utf8' })
    : readFileSync(file, 'utf8')
  for (const name of ['moon-mail', 'bubble-bay', 'lady-international']) {
    const lady = name === 'lady-international'
    const page = lady ? office : 'starters/' + name + '/preview'
    const source = lady
      ? ['office.js', 'sound.js'].map(file => read(office + '/' + file))
      : [read('examples/' + name + '/src/pages/index.astro').match(/<script>([\s\S]*?)<\/script>/)[1]]
    const js = source.map(code => transformSync(code, { minify: true, loader: 'js' }).code).join('')
    const shipped = new Map()
    function count(file) {
      if (shipped.has(file)) return
      const body = read(file)
      shipped.set(file, gzipSync(body, { level: 9 }).length)
      for (const [, child] of body.matchAll(/(?:from|import)\s*["'\x60](\.\/[^"'\x60]*\.js)["'\x60]/g))
        count(join(dirname(file), child))
    }
    for (const [, url] of read(page + '/index.html').matchAll(/<script[^>]* src="([^"]+)"/g))
      count(url.startsWith('/playroom/') ? url.slice(10) : join(page, url))
    if (!shipped.size) throw Error('No scripts found in ' + page)
    rows.push({
      ref: version || 'working', name,
      lines: source.join("\n").split('\n').filter(line => line.trim()).length,
      minifiedBytes: Buffer.byteLength(js),
      scripts: shipped.size,
      gzipBytes: [...shipped.values()].reduce((sum, size) => sum + size, 0),
    })
  }
}
console.table(rows)
