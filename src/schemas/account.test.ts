import { describe, expect, it } from 'vitest'
import { ACCOUNT_FIELD_ERRORS } from '../constants'
import { signInSchema, signUpSchema } from './account'

const validSignUp = {
  name: 'Ana Popescu',
  email: 'ana@exemplu.ro',
  password: 'munte-2026',
  passwordConfirm: 'munte-2026',
}

const messages = (result: { error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  result.error?.issues.map((issue) => [issue.path.join('.'), issue.message]) ?? []

describe('signUpSchema', () => {
  it('accepts a valid form and trims the name and email, never the password', () => {
    const result = signUpSchema.parse({
      ...validSignUp,
      name: '  Ana Popescu ',
      email: ' ana@exemplu.ro ',
      password: ' munte-2026 ',
      passwordConfirm: ' munte-2026 ',
    })

    expect(result).toEqual({
      name: 'Ana Popescu',
      email: 'ana@exemplu.ro',
      password: ' munte-2026 ',
      passwordConfirm: ' munte-2026 ',
    })
  })

  it.each([
    ['a one-letter name', { name: 'A' }, 'name', ACCOUNT_FIELD_ERRORS.nameLength],
    ['a 61-letter name', { name: 'A'.repeat(61) }, 'name', ACCOUNT_FIELD_ERRORS.nameLength],
    [
      'a right-to-left override in the name',
      { name: 'Ana‮' },
      'name',
      ACCOUNT_FIELD_ERRORS.nameCharacters,
    ],
    ['an email without @', { email: 'ana.exemplu.ro' }, 'email', ACCOUNT_FIELD_ERRORS.email],
    [
      'an email over 254 characters',
      { email: `${'a'.repeat(250)}@x.ro` },
      'email',
      ACCOUNT_FIELD_ERRORS.email,
    ],
    [
      'a 7-character password',
      { password: '1234567', passwordConfirm: '1234567' },
      'password',
      ACCOUNT_FIELD_ERRORS.passwordLength,
    ],
    [
      'a 129-character password',
      { password: 'p'.repeat(129), passwordConfirm: 'p'.repeat(129) },
      'password',
      ACCOUNT_FIELD_ERRORS.passwordLength,
    ],
    [
      'a confirmation that differs',
      { passwordConfirm: 'munte-2025' },
      'passwordConfirm',
      ACCOUNT_FIELD_ERRORS.passwordMismatch,
    ],
  ])('rejects %s, with a Romanian message on that field', (_label, override, path, message) => {
    expect(messages(signUpSchema.safeParse({ ...validSignUp, ...override }))).toContainEqual([
      path,
      message,
    ])
  })

  it('keeps diacritics and emoji in a name', () => {
    expect(signUpSchema.parse({ ...validSignUp, name: 'Ștefan Țurcanu 🐝' }).name).toBe(
      'Ștefan Țurcanu 🐝',
    )
  })
})

describe('signInSchema', () => {
  it('asks for the password without judging its length (old accounts may be shorter)', () => {
    expect(signInSchema.safeParse({ email: 'ana@exemplu.ro', password: '123456' }).success).toBe(
      true,
    )
    expect(messages(signInSchema.safeParse({ email: 'ana@exemplu.ro', password: '' }))).toEqual([
      ['password', ACCOUNT_FIELD_ERRORS.passwordRequired],
    ])
  })
})
