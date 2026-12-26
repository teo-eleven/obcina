// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { adminApp } from './firebaseAdmin'
import { stripeClient } from './stripe'

describe('server settings', () => {
  it.each(['', 'sk_live_abc', 'pk_test_abc'])('refuses the Stripe key %s', (key) => {
    expect(() => stripeClient(key)).toThrow('must be a test key')
  })

  it('never trusts the auth emulator on Vercel, where it would accept unsigned tokens', () => {
    const env = { VERCEL: '1', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099' }

    expect(() => adminApp(env)).toThrow('not allowed on Vercel')
  })

  it('names the missing or broken service account without repeating it', () => {
    expect(() => adminApp({})).toThrow('FIREBASE_SERVICE_ACCOUNT is not set')
    expect(() => adminApp({ FIREBASE_SERVICE_ACCOUNT: '{private' })).toThrow(
      /^FIREBASE_SERVICE_ACCOUNT is not valid JSON$/,
    )
  })
})
