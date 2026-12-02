import { describe, expect, it } from 'vitest'
import { AUTH_ERROR_TEXT } from '../constants'
import { authErrorCode, authErrorMessage, isCancelledSignIn } from './authErrors'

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

  it('says sign-in is not set up yet when the project has no Auth configuration', () => {
    // A project where Authentication was never started answers CONFIGURATION_NOT_FOUND.
    expect(authErrorMessage({ code: 'auth/configuration-not-found' })).toBe(
      AUTH_ERROR_TEXT['auth/operation-not-allowed'],
    )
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

  it('tells a closed Google window from a real failure', () => {
    expect(isCancelledSignIn({ code: 'auth/popup-closed-by-user' })).toBe(true)
    expect(isCancelledSignIn({ code: 'auth/cancelled-popup-request' })).toBe(true)
    expect(isCancelledSignIn({ code: 'auth/popup-blocked' })).toBe(false)
    expect(isCancelledSignIn(null)).toBe(false)
  })

  it('reads the code only when it is a string', () => {
    expect(authErrorCode({ code: 'auth/x' })).toBe('auth/x')
    expect(authErrorCode({ code: 1 })).toBeNull()
  })
})
