import Stripe from 'stripe'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { handleWebhook, MAX_EVENT_BYTES } from './handleWebhook'
import { readStripeEvent } from './stripeEvent'

// Made up here: signs the test events the way Stripe signs real ones.
const SECRET = 'whsec_only_for_these_tests'
const eventText = (over: object = {}) =>
  JSON.stringify({
    id: 'evt_1',
    object: 'event',
    type: 'checkout.session.completed',
    livemode: false,
    data: { object: { metadata: { orderId: 'a'.repeat(40) } } },
    ...over,
  })
const sign = (payload: string, over: { secret?: string; timestamp?: number } = {}) =>
  Stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET, ...over })

const applyEvent = vi.fn<(event: Stripe.Event) => Promise<void>>()
function send(
  body: string | ReadableStream<Uint8Array>,
  signature: string | null,
  secret: string | undefined = SECRET,
) {
  const request = new Request('https://obcina.test/api/webhook', {
    method: 'POST',
    body,
    duplex: 'half',
    headers: signature === null ? {} : { 'stripe-signature': signature },
  } as RequestInit)
  return handleWebhook(request, {
    readEvent: (text, header) => readStripeEvent(text, header, secret),
    applyEvent,
  })
}

describe('POST /api/webhook', () => {
  beforeEach(() => {
    applyEvent.mockReset().mockResolvedValue()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('acts on an event signed by Stripe', async () => {
    const body = eventText()
    const response = await send(body, sign(body))

    expect(response.status).toBe(200)
    expect(applyEvent).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id: 'evt_1' }))
  })

  const old = Math.floor(Date.now() / 1000) - 6 * 60
  it.each([
    ['no signature', eventText(), null],
    ['a signature that is not one', eventText(), 'nope'],
    ['a signature made with another secret', eventText(), sign(eventText(), { secret: 'whsec_x' })],
    ['a body changed after signing', eventText({ id: 'evt_2' }), sign(eventText())],
    ['a signed request replayed later', eventText(), sign(eventText(), { timestamp: old })],
  ])('refuses %s with 400 and touches nothing', async (_label, body, signature) => {
    const response = await send(body, signature)

    expect(response.status).toBe(400)
    expect(console.error).toHaveBeenCalledWith('Webhook failed:', 'SignatureError', 'no code')
    expect(applyEvent).not.toHaveBeenCalled()
  })

  it.each([
    ['an event that is not about an order', { type: 'customer.created' }],
    ['a real payment: the shop runs in test mode', { livemode: true }],
  ])('acknowledges and leaves alone %s', async (_label, over) => {
    const body = eventText(over)
    const response = await send(body, sign(body))

    expect(response.status).toBe(200)
    expect(applyEvent).not.toHaveBeenCalled()
  })

  it('answers 500 when the order could not be changed, so Stripe tries again', async () => {
    applyEvent.mockRejectedValue(new Error('ana@exemplu.ro'))
    const body = eventText()
    const response = await send(body, sign(body))

    expect(response.status).toBe(500)
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('ana@')
  })

  it.each(['', 'whsec_', `${SECRET}\n`, 'sk_test_wrong_box'])(
    'answers 500 when our secret is %j',
    async (secret) => {
      const body = eventText()

      expect((await send(body, sign(body), secret)).status).toBe(500)
      expect(applyEvent).not.toHaveBeenCalled()
    },
  )

  it.each([
    'checkout.session.completed',
    'checkout.session.async_payment_succeeded',
    'checkout.session.async_payment_failed',
    'checkout.session.expired',
  ])('acts on %s', async (type) => {
    const body = eventText({ type })
    await send(body, sign(body))

    expect(applyEvent).toHaveBeenCalledOnce()
  })

  it('checks the exact bytes sent: spacing, diacritics, and letters split between chunks', async () => {
    const body = `${JSON.stringify(JSON.parse(eventText({ name: 'Brânză șțăîâ' })), null, 2)}\n`
    const bytes = new TextEncoder().encode(body)
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const byte of bytes) controller.enqueue(Uint8Array.of(byte))
        controller.close()
      },
    })

    expect((await send(stream, sign(body))).status).toBe(200)
    expect(applyEvent).toHaveBeenCalledOnce()
  })

  it('answers 500, not 400, when the check itself breaks', async () => {
    vi.spyOn(Stripe.webhooks, 'constructEventAsync').mockRejectedValue(new Error('crypto'))
    const body = eventText()

    expect((await send(body, sign(body))).status).toBe(500)
  })

  it('does not read a body far larger than any event', async () => {
    const body = 'x'.repeat(MAX_EVENT_BYTES + 1)

    expect((await send(body, sign(body))).status).toBe(413)
  })
})
