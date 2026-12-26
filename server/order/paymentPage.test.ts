// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import type { PlacedOrder } from './placeOrder'
import { openPaymentPage, paymentPageParams } from './paymentPage'

const order: PlacedOrder = {
  id: 'abc123',
  createdAt: '2026-12-26T10:00:00.000Z',
  email: 'ana@example.com',
  origin: 'https://obcina.vercel.app',
  lines: [
    { productId: 'miere', name: 'Miere', priceBani: 4200, quantity: 2 },
    { productId: 'gem', name: 'Gem', priceBani: 2900, quantity: 1 },
  ],
  shippingBani: 1999,
  totalBani: 13299,
}
const params = paymentPageParams(order)

describe('paymentPageParams', () => {
  it('asks Stripe for exactly the total of the order, in lei', () => {
    const lines = (params.line_items ?? []).reduce(
      (sum, item) => sum + (item.price_data?.unit_amount ?? 0) * (item.quantity ?? 0),
      0,
    )
    const shipping = params.shipping_options?.[0]?.shipping_rate_data?.fixed_amount

    expect(lines + (shipping?.amount ?? 0)).toBe(order.totalBani)
    expect(shipping?.currency).toBe('ron')
    expect(params.line_items?.every((item) => item.price_data?.currency === 'ron')).toBe(true)
  })

  it('carries the order id for the webhook and comes back to our own pages', () => {
    expect(params).toMatchObject({
      mode: 'payment',
      customer_email: 'ana@example.com',
      metadata: { orderId: 'abc123' },
      success_url: 'https://obcina.vercel.app/comanda/succes?comanda=abc123',
      cancel_url: 'https://obcina.vercel.app/comanda/anulata',
    })
  })

  it('is the same for a retry, so the idempotency key holds', () => {
    expect(paymentPageParams(order)).toEqual(params)
    expect(params.expires_at).toBe(Date.parse('2026-12-26T11:00:00.000Z') / 1000)
  })
})

describe('openPaymentPage', () => {
  const stripe = (url: string | null) => {
    const create = vi.fn().mockResolvedValue({ url })
    return { create, client: { checkout: { sessions: { create } } } }
  }

  it('uses the order id as the idempotency key', async () => {
    const { create, client } = stripe('https://checkout.stripe.com/x')

    await expect(openPaymentPage(client, order)).resolves.toBe('https://checkout.stripe.com/x')
    expect(create).toHaveBeenCalledWith(params, { idempotencyKey: 'abc123' })
  })

  it('fails when Stripe gives no page', async () => {
    await expect(openPaymentPage(stripe(null).client, order)).rejects.toThrow('no payment page')
  })
})
