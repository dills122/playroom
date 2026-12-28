import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  base: './',
  build: { outDir: 'site', emptyOutDir: true },
  plugins: [vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('pr-') } } })],
})
