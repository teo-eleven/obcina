import type Stripe from 'stripe'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyStripeEvent } from './applyStripeEvent'
import type { PaidOutcome } from './markOrderPaid'
import type { Payment } from './readPayment'

const ID = 'a'.repeat(40)
const event = (type: string, session: object = {}) =>
  ({
    id: 'evt_1',
    type,
    data: {
      object: {
        payment_status: 'paid',
        amount_total: 6199,
        currency: 'ron',
        payment_intent: 'pi_1',
        metadata: { orderId: ID },
        customer_details: { email: 'ana@exemplu.ro' },
        ...session,
      },
    },
  }) as unknown as Stripe.Event
const markPaid = vi.fn<(payment: Payment) => Promise<PaidOutcome>>()

describe('applyStripeEvent', () => {
  beforeEach(() => {
    markPaid.mockReset().mockResolvedValue('paid')
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(['checkout.session.completed', 'checkout.session.async_payment_succeeded'])(
    'marks the order paid on %s',
    async (type) => {
      await applyStripeEvent(event(type), markPaid)

      expect(markPaid).toHaveBeenCalledExactlyOnceWith({
        orderId: ID,
        amountBani: 6199,
        currency: 'ron',
        paymentId: 'pi_1',
      })
    },
  )

  it.each([
    ['the money has not arrived yet', 'checkout.session.completed', { payment_status: 'unpaid' }],
    ['the payment failed', 'checkout.session.async_payment_failed', {}],
    ['the page expired', 'checkout.session.expired', { payment_status: 'unpaid' }],
    ['the page is not for an order', 'checkout.session.completed', { metadata: {} }],
    ['the order id is a path', 'checkout.session.completed', { metadata: { orderId: '../users' } }],
  ])('marks nothing paid when %s', async (_label, type, session) => {
    await applyStripeEvent(event(type, session), markPaid)

    expect(markPaid).not.toHaveBeenCalled()
  })

  it.each(['paid-out-of-stock', 'unknown-order', 'wrong-amount'] as const)(
    'reports %s by id only',
    async (outcome) => {
      markPaid.mockResolvedValue(outcome)
      await applyStripeEvent(event('checkout.session.completed'), markPaid)

      const logged = JSON.stringify(vi.mocked(console.error).mock.calls)
      expect(logged).toContain(outcome)
      expect(logged).toContain(ID)
      expect(logged).not.toContain('ana@')
    },
  )

  it('passes on a failed write, so Stripe sends the event again', async () => {
    markPaid.mockRejectedValue(new Error('unavailable'))

    await expect(applyStripeEvent(event('checkout.session.completed'), markPaid)).rejects.toThrow(
      'unavailable',
    )
  })
})
