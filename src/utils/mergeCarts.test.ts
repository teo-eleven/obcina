import { describe, expect, it } from 'vitest'
import { MAX_LINE_QUANTITY } from '../constants'
import { mergeCarts } from './mergeCarts'

describe('mergeCarts', () => {
  it('adds up the same product and keeps the account’s order, new products after', () => {
    const account = [
      { productId: 'miere-de-tei', quantity: 1 },
      { productId: 'dulceata-de-afine', quantity: 2 },
    ]
    const anonymous = [
      { productId: 'zacusca', quantity: 1 },
      { productId: 'miere-de-tei', quantity: 3 },
    ]

    expect(mergeCarts(account, anonymous)).toEqual([
      { productId: 'miere-de-tei', quantity: 4 },
      { productId: 'dulceata-de-afine', quantity: 2 },
      { productId: 'zacusca', quantity: 1 },
    ])
  })

  it('never goes past the per-line cap', () => {
    const line = { productId: 'miere-de-tei', quantity: MAX_LINE_QUANTITY }

    expect(mergeCarts([line], [line])).toEqual([line])
  })

  it('returns either cart when the other is empty, without changing the inputs', () => {
    const cart = Object.freeze([Object.freeze({ productId: 'zacusca', quantity: 2 })])

    expect(mergeCarts([], cart)).toEqual(cart)
    expect(mergeCarts(cart, [])).toEqual(cart)
  })
})
