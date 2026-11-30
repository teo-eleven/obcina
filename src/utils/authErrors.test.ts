import { describe, expect, it } from 'vitest'
import { AUTH_ERROR_TEXT } from '../constants'
import { authErrorCode, authErrorMessage } from './authErrors'

describe('authErrorMessage', () => {
  it('translates a known Firebase code', () => {
    expect(authErrorMessage({ code: 'auth/email-already-in-use' })).toBe(
      AUTH_ERROR_TEXT['auth/email-already-in-use'],
    )
  })

  it('gives the same answer for a wrong email and a wrong password', () => {
    const wrong = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found']
    expect(new Set(wrong.map((code) => authErrorMessage({ code })))).toHaveProperty('size', 1)
  })

  it.each([
    ['an unknown code', { code: 'auth/quota-exceeded' }],
    ['a code inherited from the prototype', { code: 'toString' }],
    ['a plain Error', new Error('boom')],
    ['null', null],
    ['a numeric code', { code: 42 }],
  ])('falls back to a generic message for %s', (_label, error) => {
    expect(authErrorMessage(error)).toBe(AUTH_ERROR_TEXT.unknown)
  })

  it('reads the code only when it is a string', () => {
    expect(authErrorCode({ code: 'auth/x' })).toBe('auth/x')
    expect(authErrorCode({ code: 1 })).toBeNull()
  })
})
