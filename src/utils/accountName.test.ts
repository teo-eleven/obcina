import { describe, expect, it } from 'vitest'
import { greetingName } from './accountName'

describe('greetingName', () => {
  it.each([
    ['the first name', { name: '  Ana Maria Pop ', email: 'ana@x.ro' }, 'Ana'],
    [
      'the start of the email when there is no name',
      { name: null, email: 'ion.pop@x.ro' },
      'ion.pop',
    ],
    ['the email when the name is blank', { name: '   ', email: 'ion@x.ro' }, 'ion'],
    ['nothing when both are missing', { name: null, email: null }, null],
    [
      'a long name cut with an ellipsis',
      { name: 'Maximilianalexandru', email: null },
      'Maximilianale…',
    ],
    ['an emoji never cut in half', { name: '🐝'.repeat(20), email: null }, `${'🐝'.repeat(13)}…`],
  ])('gives %s', (_label, user, expected) => {
    expect(greetingName(user)).toBe(expected)
  })
})
