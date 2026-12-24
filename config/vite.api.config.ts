import { readdirSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { defineConfig } from 'vite'

const ROOT = resolve(import.meta.dirname, '..')

// Bundles the server functions (ADR 0011): one file per entry in api/, with everything it uses from
// server/ and src/ inside it. Packages stay imports, and Vercel copies them from node_modules.
const entries = Object.fromEntries(
  readdirSync(join(ROOT, 'api')).map((file) => {
    const name = basename(file, '.js')
    return [name, join(ROOT, 'server', `${name}.ts`)]
  }),
)

export default defineConfig({
  root: ROOT,
  publicDir: false,
  // Never read .env files here: a function gets its secrets from process.env, at run time.
  envDir: false,
  build: {
    ssr: true,
    target: 'node24',
    outDir: 'dist-api',
    emptyOutDir: true,
    minify: false,
    rollupOptions: { input: entries, output: { format: 'es', entryFileNames: '[name].js' } },
  },
})
