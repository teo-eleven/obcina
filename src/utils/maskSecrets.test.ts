import { describe, expect, it } from 'vitest'
import { maskEmails, maskSecrets } from './maskSecrets'

const PASSWORD = 'S3cret-parola!'

describe('maskSecrets', () => {
  it('masks passwords and tokens at any depth, and shortens emails', () => {
    const masked = maskSecrets({
      email: 'ana.pop@exemplu.ro',
      password: PASSWORD,
      form: { passwordConfirm: PASSWORD, parola: PASSWORD },
      customData: { _tokenResponse: { idToken: 'eyJ', refreshToken: 'r1' } },
      list: [{ apiKey: 'AIza' }],
    })

    const json = JSON.stringify(masked)
    expect(json).not.toContain(PASSWORD)
    expect(json).not.toContain('eyJ')
    expect(json).not.toContain('AIza')
    expect(json).not.toContain('ana.pop@')
    expect(masked).toMatchObject({ email: 'an***@exemplu.ro', password: '***' })
  })

  it('keeps an Error readable without its stack, emails shortened', () => {
    expect(maskSecrets(new Error('no user ana@x.ro'))).toEqual({
      name: 'Error',
      message: 'no user an***@x.ro',
    })
  })

  it('stops at a depth limit instead of walking a cycle forever', () => {
    const loop: Record<string, unknown> = {}
    loop.self = loop
    expect(() => JSON.stringify(maskSecrets(loop))).not.toThrow()
  })

  it('leaves numbers, booleans and plain text alone', () => {
    expect(maskSecrets(3)).toBe(3)
    expect(maskSecrets(true)).toBe(true)
    expect(maskEmails('Could not sign in')).toBe('Could not sign in')
  })
})
