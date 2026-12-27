// Build the optional VSIX separately. The npm library has no VS Code dependency.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')
const metadata = require('../editor/vscode/package.json')
const out = resolve(process.argv[2] || metadata.name + '-' + metadata.version + '.vsix')
const cwd = fs.mkdtempSync(join(tmpdir(), 'playroom-vsce-'))
try {
  for (const name of ['extension.js', 'imports.js', 'context.js', 'package.json', 'README.md'])
    fs.copyFileSync('editor/vscode/' + name, join(cwd, name))
  for (const name of ['LICENSE', 'catalog.json']) fs.copyFileSync(name, join(cwd, name))
  const tool = process.env.VSCE_PATH || 'vsce'
  execFileSync(tool, ['package', '--no-dependencies', '--out', out], { cwd, stdio: 'inherit' })
} finally {
  fs.rmSync(cwd, { recursive: true, force: true })
}
