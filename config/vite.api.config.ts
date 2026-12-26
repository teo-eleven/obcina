import { readdirSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { defineConfig } from 'vite'

const ROOT = resolve(import.meta.dirname, '..')

// Bundles the server functions (ADR 0011): one file per entry in api/, with everything it uses from
// server/ and src/ inside it. Packages stay imports, and Vercel copies them from node_modules.
const entries = Object.fromEntries(
  readdirSync(join(ROOT, 'api'))
    .filter((file) => file.endsWith('.js'))
    .map((file) => {
      const name = basename(file, '.js')
      return [name, join(ROOT, 'server', `${name}.ts`)]
    }),
)

export default defineConfig({
  root: ROOT,
  publicDir: false,
  // Nothing from the environment is baked in: a function reads process.env, at run time. envDir skips
  // the .env files; the prefix, which no variable has, keeps the shell's VITE_ ones out too.
  envDir: false,
  envPrefix: 'NEVER_INLINED_',
  build: {
    ssr: true,
    target: 'node24',
    outDir: 'dist-api',
    emptyOutDir: true,
    minify: false,
    rollupOptions: { input: entries, output: { format: 'es', entryFileNames: '[name].js' } },
  },
})
