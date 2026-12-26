import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

// npm pack supplies normalized package metadata. Keep tag and file names safe
// to pass between jobs, and require an exact changelog section for this version.
export function releasePlan(archive, tag, changelog, registry) {
  const { name, version, filename, integrity } = archive
  assert.equal(name, 'playroom-theme')
  assert.match(version, /^\d+\.\d+\.\d+(?:-[\da-zA-Z-]+(?:\.[\da-zA-Z-]+)*)?$/)
  assert.equal(tag, 'v' + version, 'Tag must match the package version')
  assert.equal(filename, name + '-' + version + '.tgz')
  const section = changelog
    .split(/^## +/m)
    .slice(1)
    .find((s) => s.split(/\s/)[0] === version)
  assert.ok(section?.split('\n').slice(1).join('\n').trim(), 'Missing changelog entry for ' + version)
  assert.equal(registry.name, name, 'Unexpected npm registry response')
  assert.ok(registry.versions && registry['dist-tags']?.latest, 'Incomplete npm registry response')
  const existing = registry.versions[version]
  if (existing) {
    assert.equal(existing.dist.integrity, integrity, 'The npm archive differs from this release')
  }
  const channel = version.includes('-') ? 'next' : 'latest'
  if (!existing && channel === 'latest') {
    const current = registry['dist-tags'].latest
    assert.match(current, /^\d+\.\d+\.\d+$/)
    assert.ok(
      version.localeCompare(current, 'en', { numeric: true }) > 0,
      'Refusing to roll back latest'
    )
  }
  return { filename, channel, publish: !existing, notes: '## ' + section.trim() + '\n' }
}

async function prepare() {
  const [file, tag, directory] = process.argv.slice(2)
  const [archive] = JSON.parse(readFileSync(file, 'utf8'))
  const response = await fetch('https://registry.npmjs.org/playroom-theme', {
    signal: AbortSignal.timeout(15000),
  })
  assert.equal(response.status, 200, 'Could not verify the npm package')
  const { filename, channel, publish, notes } = releasePlan(
    archive,
    tag,
    readFileSync('CHANGELOG.md', 'utf8'),
    await response.json()
  )
  const bytes = readFileSync(join(directory, filename))
  const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64')
  assert.equal(integrity, archive.integrity, 'The archive changed after packing')
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  writeFileSync(join(directory, 'notes.md'), notes)
  console.log(
    tag,
    filename,
    channel,
    publish ? 'new version' : 'identical version already on npm',
    integrity
  )
  if (process.env.GITHUB_OUTPUT) {
    for (const [key, value] of Object.entries({ filename, channel, publish, sha256, integrity })) {
      appendFileSync(process.env.GITHUB_OUTPUT, key + '=' + value + '\n')
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await prepare()
}
