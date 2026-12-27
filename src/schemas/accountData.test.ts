import { describe, expect, it } from 'vitest'
import { orderDetailsSchema, orderSchema } from './accountData'

const order = { uid: 'u1', status: 'paid', totalBani: 4598, createdAt: '2026-12-01T10:00:00Z' }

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

describe('an order with its details', () => {
  const details = { ...order, shippingBani: 0, lines: [] }

  it('keeps the address it goes to', () => {
    const address = {
      name: 'Ana Pop',
      phone: '0722123456',
      street: 'Str. Bradului 3',
      city: 'Vama',
      county: 'Suceava',
      postalCode: '727610',
    }

    expect(orderDetailsSchema.parse({ ...details, address }).address).toEqual(address)
  })

  it.each([
    ['none was saved', {}],
    ['it is broken', { address: { name: 'Ana' } }],
  ])('is still shown without its address when %s', (_label, over) => {
    expect(orderDetailsSchema.parse({ ...details, ...over }).address).toBeUndefined()
  })
})
