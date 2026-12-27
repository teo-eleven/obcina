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
const markExpired = vi.fn<(orderId: string) => Promise<void>>()
const apply = (sent: Stripe.Event) => applyStripeEvent(sent, { markPaid, markExpired })

describe('applyStripeEvent', () => {
  beforeEach(() => {
    markPaid.mockReset().mockResolvedValue('paid')
    markExpired.mockReset().mockResolvedValue()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each(['checkout.session.completed', 'checkout.session.async_payment_succeeded'])(
    'marks the order paid on %s',
    async (type) => {
      await apply(event(type))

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
    ['the event is about something else', 'customer.created', {}],
    ['the page is not for an order', 'checkout.session.completed', { metadata: {} }],
    ['the order id is a path', 'checkout.session.completed', { metadata: { orderId: '../users' } }],
  ])('marks nothing paid when %s', async (_label, type, session) => {
    await apply(event(type, session))

    expect(markPaid).not.toHaveBeenCalled()
    expect(markExpired).not.toHaveBeenCalled()
  })

  it.each(['checkout.session.expired', 'checkout.session.async_payment_failed'])(
    'closes the order on %s, and never as paid',
    async (type) => {
      await apply(event(type, { payment_status: 'unpaid' }))

      expect(markExpired).toHaveBeenCalledExactlyOnceWith(ID)
      expect(markPaid).not.toHaveBeenCalled()
    },
  )

  it('closes nothing for an expired page that is not for an order', async () => {
    await apply(event('checkout.session.expired', { metadata: {} }))

    expect(markExpired).not.toHaveBeenCalled()
  })

  it.each(['paid-out-of-stock', 'unknown-order', 'wrong-amount'] as const)(
    'reports %s by id only',
    async (outcome) => {
      markPaid.mockResolvedValue(outcome)
      await apply(event('checkout.session.completed'))

      const logged = JSON.stringify(vi.mocked(console.error).mock.calls)
      expect(logged).toContain(outcome)
      expect(logged).toContain(ID)
      expect(logged).not.toContain('ana@')
    },
  )

  it('passes on a failed write, so Stripe sends the event again', async () => {
    markPaid.mockRejectedValue(new Error('unavailable'))

    await expect(apply(event('checkout.session.completed'))).rejects.toThrow('unavailable')
  })
})
