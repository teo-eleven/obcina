// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { handleCheckout, type CheckoutDeps } from './handleCheckout'
import { ConfigError } from '../ConfigError'
import { OrderError } from './OrderError'

const ORIGIN = 'http://localhost:5180'
const body = {
  requestId: '3f0c1f5e-6a53-4c0e-9d5b-0a1c2d3e4f50',
  addressId: '1',
  payment: 'card',
  lines: [{ productId: 'miere', quantity: 1 }],
}
const request = (headers: Record<string, string> = {}, content: unknown = body) =>
  new Request('http://localhost:5180/api/checkout', {
    method: 'POST',
    headers: { origin: ORIGIN, authorization: 'Bearer token-secret', ...headers },
    body: JSON.stringify(content),
  })
const buyer = { uid: 'ana', email: 'ana@example.com', origin: ORIGIN }
const order = { ...buyer, id: 'o1', createdAt: '', lines: [], shippingBani: 0, totalBani: 0 }
const deps = (over: Partial<CheckoutDeps> = {}): CheckoutDeps => ({
  env: {},
  verifyToken: vi.fn(async () => ({ uid: 'ana', email: 'ana@example.com' })),
  place: vi.fn(async () => order),
  paymentUrl: vi.fn(async () => 'https://checkout.stripe.com/c/pay/x'),
  close: vi.fn(async () => undefined),
  ...over,
})

describe('handleCheckout', () => {
  it('places the order for the signed-in buyer and answers with the Stripe page', async () => {
    const d = deps()
    const response = await handleCheckout(request(), d)

    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.has('access-control-allow-origin')).toBe(false)
    await expect(response.json()).resolves.toEqual({ url: 'https://checkout.stripe.com/c/pay/x' })
    expect(d.verifyToken).toHaveBeenCalledWith('token-secret')
    expect(d.place).toHaveBeenCalledWith(buyer, body)
    expect(d.paymentUrl).toHaveBeenCalledWith(order)
    expect(d.close).not.toHaveBeenCalled()
  })

  it('answers a cash order with its id, without Stripe', async () => {
    const d = deps()
    const response = await handleCheckout(request({}, { ...body, payment: 'cash' }), d)

    await expect(response.json()).resolves.toEqual({ orderId: 'o1' })
    expect(d.paymentUrl).not.toHaveBeenCalled()
    expect(d.close).not.toHaveBeenCalled()
  })

  it.each([
    ['closes', () => Promise.resolve()],
    ['answers the same when it fails to close', () => Promise.reject(new Error('offline'))],
  ])('%s an order whose payment page did not open', async (_label, closing) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const close = vi.fn(closing)
    const paymentUrl = () => Promise.reject(new Error('Stripe is down'))
    const response = await handleCheckout(request(), deps({ paymentUrl, close }))

    expect(response.status).toBe(500)
    expect(close).toHaveBeenCalledExactlyOnceWith('o1')
  })

  it('refuses another site before doing anything', async () => {
    const d = deps()

    expect((await handleCheckout(request({ origin: 'https://evil.test' }), d)).status).toBe(403)
    expect(d.verifyToken).not.toHaveBeenCalled()
  })

  it.each([
    ['no token', { authorization: '' }, deps()],
    ['a token Firebase refuses', {}, deps({ verifyToken: () => Promise.reject(new Error('x')) })],
  ])('refuses %s', async (_label, headers, d) => {
    const response = await handleCheckout(request(headers), d)

    expect(response.status).toBe(401)
    expect(d.place).not.toHaveBeenCalled()
  })

  it("doesn't call a broken server setting an expired session", async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const verifyToken = () => Promise.reject(new ConfigError('FIREBASE_SERVICE_ACCOUNT is not set'))

    expect((await handleCheckout(request(), deps({ verifyToken }))).status).toBe(500)
  })

  it('tells the buyer which products are the problem', async () => {
    const place = () => Promise.reject(new OrderError('insufficient-stock', ['miere']))
    const response = await handleCheckout(request(), deps({ place }))

    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toEqual({
      error: 'insufficient-stock',
      productIds: ['miere'],
    })
  })

  it('names a missing setting in the log, not in the answer', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const place = () => Promise.reject(new ConfigError('STRIPE_SECRET_KEY must be a test key'))
    const response = await handleCheckout(request(), deps({ place }))

    await expect(response.text()).resolves.not.toContain('STRIPE')
    expect(log).toHaveBeenCalledWith('Checkout failed:', 'STRIPE_SECRET_KEY must be a test key')
  })

  it('answers 500 without details, and logs neither the token nor the order', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const paymentUrl = () => Promise.reject(new Error('ana@example.com token-secret'))
    const response = await handleCheckout(request(), deps({ paymentUrl }))

    expect(response.status).toBe(500)
    await expect(response.json()).resolves.toEqual({ error: 'server-error', productIds: [] })
    expect(log).toHaveBeenCalledOnce()
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/ana@|secret|miere/)
  })
})
