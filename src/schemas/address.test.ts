import { describe, expect, it } from 'vitest'
import { ADDRESS_FIELD_ERRORS, COUNTIES } from '../constants'
import { addressSchema, normalisePhone } from './address'

const address = {
  name: 'Ana Pop',
  phone: '0722123456',
  street: 'Str. Bradului 3, bl. A2, ap. 5',
  city: 'Vama',
  county: 'Suceava',
  postalCode: '727610',
}

const errorFor = (data: unknown) =>
  addressSchema.safeParse(data).error?.issues.map((issue) => issue.message)

describe('normalisePhone', () => {
  it.each([
    ['0722 123 456', '0722123456'],
    ['0722-123-456', '0722123456'],
    ['0722.123.456', '0722123456'],
    ['+40 722 123 456', '0722123456'],
    ['0040722123456', '0722123456'],
    ['(0230) 123 456', '0230123456'],
  ])('reads %s as %s', (raw, expected) => {
    expect(normalisePhone(raw)).toBe(expected)
  })
})

describe('addressSchema', () => {
  it('accepts an address, trimmed and with the phone written the one way the rules accept', () => {
    expect(addressSchema.parse({ ...address, city: ' Vama ', phone: '+40 722 123 456' })).toEqual(
      address,
    )
  })

  it('accepts every county in the list', () => {
    for (const county of COUNTIES) {
      expect(addressSchema.safeParse({ ...address, county }).success).toBe(true)
    }
  })

  it.each([
    ['a one-letter name', { name: 'A' }, ADDRESS_FIELD_ERRORS.name],
    ['a name too long', { name: 'A'.repeat(61) }, ADDRESS_FIELD_ERRORS.name],
    ['a foreign phone', { phone: '+44 20 7946 0958' }, ADDRESS_FIELD_ERRORS.phone],
    ['a phone of 9 digits', { phone: '072212345' }, ADDRESS_FIELD_ERRORS.phone],
    ['letters in the phone', { phone: '0722 ABC 456' }, ADDRESS_FIELD_ERRORS.phone],
    ['an empty street', { street: '  ' }, ADDRESS_FIELD_ERRORS.street],
    ['a street too long', { street: 'S'.repeat(121) }, ADDRESS_FIELD_ERRORS.street],
    ['a one-letter city', { city: 'V' }, ADDRESS_FIELD_ERRORS.city],
    ['no county chosen', { county: '' }, ADDRESS_FIELD_ERRORS.county],
    ['a county not in the list', { county: 'Atlantida' }, ADDRESS_FIELD_ERRORS.county],
    ['a 5-digit postal code', { postalCode: '72761' }, ADDRESS_FIELD_ERRORS.postalCode],
    ['letters in the postal code', { postalCode: '72761A' }, ADDRESS_FIELD_ERRORS.postalCode],
    ['a line break', { street: 'Str. Bradului\n3' }, ADDRESS_FIELD_ERRORS.characters],
    ['a right-to-left override', { name: 'Ana‮Pop' }, ADDRESS_FIELD_ERRORS.characters],
  ])('refuses %s, in Romanian', (_label, change, message) => {
    expect(errorFor({ ...address, ...change })).toContain(message)
  })
})
