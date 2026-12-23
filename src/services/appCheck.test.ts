import { beforeEach, describe, expect, it, vi } from 'vitest'

const initializeAppCheck = vi.hoisted(() => vi.fn())
vi.mock('firebase/app-check', () => ({
  initializeAppCheck,
  ReCaptchaEnterpriseProvider: vi.fn(function ReCaptchaEnterpriseProvider(
    this: { siteKey?: string },
    key: string,
  ) {
    this.siteKey = key
  }),
}))

const { startAppCheck } = await import('./appCheck')

const app = { name: 'fake-app' } as never
const SITE_KEY = '6LcA1b2c3d4e5f6g7h8i9j0kLmNoPqRsTuVwXyZ'

describe('startAppCheck', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts reCAPTCHA Enterprise with token refresh when a site key is set', () => {
    expect(startAppCheck(app, { VITE_RECAPTCHA_ENTERPRISE_SITE_KEY: SITE_KEY })).toBe(true)

    expect(initializeAppCheck).toHaveBeenCalledWith(app, {
      provider: expect.objectContaining({ siteKey: SITE_KEY }),
      isTokenAutoRefreshEnabled: true,
    })
  })

  it.each([
    [
      'on the emulators',
      { VITE_USE_EMULATORS: 'true', VITE_RECAPTCHA_ENTERPRISE_SITE_KEY: SITE_KEY },
    ],
    ['without a site key', {}],
    ['with a malformed site key', { VITE_RECAPTCHA_ENTERPRISE_SITE_KEY: 'not a key <script>' }],
  ])('does not start %s', (_label, env) => {
    expect(startAppCheck(app, env)).toBe(false)
    expect(initializeAppCheck).not.toHaveBeenCalled()
  })

  it('never stops the shop when App Check fails to start', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    initializeAppCheck.mockImplementationOnce(() => {
      throw new Error('already initialized')
    })

    expect(startAppCheck(app, { VITE_RECAPTCHA_ENTERPRISE_SITE_KEY: SITE_KEY })).toBe(false)
    expect(warn).toHaveBeenCalled()
  })
})
