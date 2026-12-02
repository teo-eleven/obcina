import { describe, expect, it } from 'vitest'
import { orderSchema, savedAddressSchema } from './accountData'

const address = { name: 'Ana Pop', street: 'Str. Bradului 3', city: 'Vama', county: 'Suceava' }
const order = { uid: 'u1', status: 'paid', totalBani: 4598, createdAt: '2026-12-01T10:00:00Z' }

describe('savedAddressSchema', () => {
  it('accepts an address and trims its fields', () => {
    expect(savedAddressSchema.parse({ ...address, city: '  Vama ' }).city).toBe('Vama')
  })

  it.each([
    ['an empty street', { ...address, street: '  ' }],
    ['a missing county', { name: 'Ana', street: 'x', city: 'y' }],
    ['a line break', { ...address, name: 'Ana\nPop' }],
    ['a right-to-left override', { ...address, city: 'Va‮ma' }],
    ['a field too long', { ...address, street: 'a'.repeat(201) }],
  ])('refuses %s', (_label, data) => {
    expect(savedAddressSchema.safeParse(data).success).toBe(false)
  })
})

describe('orderSchema', () => {
  it('accepts an order the server wrote', () => {
    expect(orderSchema.parse(order)).toEqual(order)
  })

  it.each([
    ['an unknown status', { ...order, status: 'refunded' }],
    ['a total in lei', { ...order, totalBani: 45.98 }],
    ['a negative total', { ...order, totalBani: -1 }],
    ['a date that is not a timestamp', { ...order, createdAt: 'ieri' }],
    ['no owner', { ...order, uid: '' }],
  ])('refuses %s', (_label, data) => {
    expect(orderSchema.safeParse(data).success).toBe(false)
  })
})
