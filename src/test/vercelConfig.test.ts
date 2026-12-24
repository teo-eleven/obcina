import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// vercel.json (PLAN 6.1): what the host must send with every page. Its real effect is checked on the
// preview link; this keeps the file from drifting (e.g. a COOP that breaks the Google popup).

interface Header {
  readonly key: string
  readonly value: string
}
interface VercelConfig {
  readonly installCommand?: string
  readonly rewrites: readonly { readonly source: string; readonly destination: string }[]
  readonly headers: readonly { readonly source: string; readonly headers: readonly Header[] }[]
}

const config = JSON.parse(
  // Vitest runs from the repository root (jsdom gives import.meta.url no file: scheme).
  readFileSync(join(process.cwd(), 'vercel.json'), 'utf8'),
) as VercelConfig
const everyPage = config.headers.find((rule) => rule.source === '/(.*)')?.headers ?? []
const header = (key: string) => everyPage.find((entry) => entry.key === key)?.value

describe('vercel.json', () => {
  it.each([
    ['Strict-Transport-Security', /max-age=\d{8,}/],
    ['X-Content-Type-Options', /^nosniff$/],
    ['Referrer-Policy', /^strict-origin-when-cross-origin$/],
    ['Permissions-Policy', /camera=\(\).*microphone=\(\).*geolocation=\(\)/],
    ['X-Frame-Options', /^DENY$/],
    // Enforced on its own: browsers ignore frame-ancestors in a Report-Only policy.
    ['Content-Security-Policy', /^frame-ancestors 'none'$/],
  ])('sends %s on every page', (key, expected) => {
    expect(header(key)).toMatch(expected)
  })

  it('keeps the Google sign-in popup working (COOP same-origin would cut it off)', () => {
    expect(header('Cross-Origin-Opener-Policy')).toBe('same-origin-allow-popups')
  })

  it('reports, without blocking yet, anything outside the origins the shop uses', () => {
    const policy = header('Content-Security-Policy-Report-Only') ?? ''
    for (const directive of [
      "default-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ]) {
      expect(policy).toContain(directive)
    }
    for (const origin of [
      'https://firestore.googleapis.com',
      'https://identitytoolkit.googleapis.com',
      'https://securetoken.googleapis.com',
      'https://apis.google.com',
      'https://obcina-4f2a1.firebaseapp.com',
    ]) {
      expect(policy).toContain(origin)
    }
    expect(policy).not.toMatch(/'unsafe-eval'|script-src[^;]*'unsafe-inline'/)
  })

  it('serves the app for any deep link, but lets a missing file be a real 404', () => {
    const [rewrite] = config.rewrites
    const matches = (path: string) => new RegExp(`^${rewrite?.source}$`).test(path)

    expect(rewrite?.destination).toBe('/index.html')
    for (const path of ['/produs/miere-de-tei', '/cont/comenzi', '/', '/apicultura', '/%E0%A4%A']) {
      expect(matches(path), path).toBe(true)
    }
    for (const path of [
      '/api/health',
      '/api/nu-exista',
      '/assets/index-abc.js',
      '/images/miere.webp',
      '/icons/google.svg',
    ]) {
      expect(matches(path), path).toBe(false)
    }
  })

  // Vercel compiles each file in api/ on its own, without bundling, so an extensionless import from
  // src/ builds fine and then fails at run time. The real code lives in server/, bundled into
  // dist-api/ by the install command (it runs before Vercel looks at api/).
  it('bundles the server code before the functions are built, and api/ only points at it', () => {
    expect(config.installCommand).toBe('npm ci && npm run build:api')
    const files = readdirSync(join(process.cwd(), 'api')).filter((file) => file.endsWith('.js'))
    expect(files).toContain('health.js')
    for (const file of files) {
      const code = readFileSync(join(process.cwd(), 'api', file), 'utf8')
      expect(code, file).toMatch(new RegExp(`from '\\.\\./dist-api/${file.replace('.', '\\.')}'`))
    }
  })

  it('runs the functions on Node 24 (ADR 0005): an open range would take the newest major', () => {
    const { engines } = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
      engines: { node: string }
    }
    expect(engines.node).toMatch(/^\^24\./)
  })

  it('bakes nothing from the environment into the server code', async () => {
    const { default: apiConfig } = await import('../../config/vite.api.config')

    expect(apiConfig).toMatchObject({ envDir: false, envPrefix: 'NEVER_INLINED_' })
  })
})
