import { defineConfig } from 'astro/config'

export default defineConfig({
  base: process.env.SITE_BASE || '/',
  trailingSlash: 'always',
  vite: { build: { rollupOptions: { output: { assetFileNames: '_astro/asset-[hash][extname]' } } } },
  devToolbar: { enabled: false },
})
