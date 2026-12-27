import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { configDefaults } from 'vitest/config'
import { defineConfig } from 'vite'
import { devApi } from './config/devApi'
import { seoPages } from './scripts/seoPages'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), devApi(), seoPages()],
  // Fixed ports so Obcina never collides with other local Vite apps on 5173.
  server: {
    port: 5180,
    strictPort: true,
    // Generated output (coverage reports, builds); don't reload the browser for it.
    watch: {
      ignored: [
        '**/coverage/**',
        '**/dist/**',
        '**/test-results/**',
        '**/playwright-report/**',
        '**/lighthouse-report/**',
      ],
    },
  },
  preview: { port: 4180, strictPort: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    // Playwright owns e2e/; Vitest would otherwise pick up its *.spec.ts files.
    // firebase/ needs the Firestore emulator; it runs separately with `npm run test:rules`.
    exclude: [...configDefaults.exclude, 'e2e/**', 'firebase/**'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/main.tsx', 'src/test/**', 'src/**/*.d.ts', 'src/**/*.test.{ts,tsx}'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
})
