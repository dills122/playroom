import { defineConfig } from 'astro/config'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, relative, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

// Astro writes root-absolute asset URLs. Rewrite them so the folder runs from any path.
const portable = {
  name: 'relative-assets',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const root = fileURLToPath(dir)
      for (const name of await readdir(root, { recursive: true })) {
        if (!/\.(html|css)$/.test(name)) continue
        const file = join(root, name)
        const up = (relative(dirname(file), root) || '.') + '/'
        const text = await readFile(file, 'utf8')
        const next = text.replace(/(["'(=])\/_astro\//g, `$1${up}_astro/`)
        if (next !== text) await writeFile(file, next)
      }
    },
  },
}
export default defineConfig({
  outDir: './site',
  build: { format: 'file', inlineStylesheets: 'never' },
  devToolbar: { enabled: false },
  integrations: [portable],
})
