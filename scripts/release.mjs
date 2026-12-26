// A first release may already have been published by a maintainer to establish
// ownership. Only treat a repeat as successful when the archive is identical.
import assert from 'node:assert/strict'
import { appendFileSync, readFileSync } from 'node:fs'

const [file, tag] = process.argv.slice(2)
const [archive] = JSON.parse(readFileSync(file, 'utf8'))
assert.equal(archive.name, 'playroom-theme')
assert.match(archive.version, /^\d+\.\d+\.\d+$/)
assert.equal(tag, 'v' + archive.version, 'The release tag must match package.json')
assert.equal(archive.filename, 'playroom-theme-' + archive.version + '.tgz')
assert.ok(archive.integrity?.startsWith('sha512-'))

const response = await fetch('https://registry.npmjs.org/playroom-theme/' + archive.version, {
  signal: AbortSignal.timeout(15000),
})
const stage = response.status === 404
if (!stage) {
  assert.equal(response.status, 200, 'Could not verify this version on npm')
  const published = await response.json()
  assert.equal(published.dist.integrity, archive.integrity, 'The npm archive differs from this release')
  console.log('This exact archive is already on npm.')
} else {
  console.log('Ready to stage', archive.filename, archive.integrity)
}
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, 'stage=' + stage + '\narchive=' + archive.filename + '\n')
}
