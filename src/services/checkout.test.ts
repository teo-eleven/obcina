import { beforeEach, describe, expect, it, vi } from 'vitest'
import { placeCashOrder, startCheckout } from './checkout'

vi.mock('./auth', () => ({ currentIdToken: vi.fn(async () => 'token') }))

const URL_OK = 'https://checkout.stripe.com/c/pay/cs_test_1'
const request = {
  requestId: '3f0c1f5e-6a53-4c0e-9d5b-0a1c2d3e4f50',
  addressId: '1' as const,
  payment: 'card' as const,
  lines: [{ productId: 'miere', quantity: 2, priceBani: 1 }],
}
const fetchMock = vi.fn<typeof fetch>()
const answer = (body: unknown, status = 200) =>
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }))

describe('startCheckout', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  it('sends only ids and quantities, signed with the buyer token', async () => {
    answer({ url: URL_OK })

    await expect(startCheckout(request)).resolves.toBe(URL_OK)
    const [path, init] = fetchMock.mock.calls[0] ?? []
    expect(path).toBe('/api/checkout')
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer token')
    expect(JSON.parse(String(init?.body))).toEqual({
      ...request,
      lines: [{ productId: 'miere', quantity: 2 }],
    })
  })

  it('passes on why the order was refused, and for which products', async () => {
    answer({ error: 'insufficient-stock', productIds: ['miere'] }, 409)

    await expect(startCheckout(request)).rejects.toMatchObject({
      code: 'insufficient-stock',
      productIds: ['miere'],
    })
  })

  it.each([
    ['a page that is not Stripe', { url: 'https://evil.test/' }, 200],
    ['a Stripe look-alike', { url: 'https://checkout.stripe.com.evil.test/' }, 200],
    ['an unknown error', { error: 'altceva' }, 500],
  ])('treats %s as a server error', async (_label, body, status) => {
    answer(body, status)

    await expect(startCheckout(request)).rejects.toMatchObject({ code: 'server-error' })
  })

  it('gives the id of a cash order, and only a real one', async () => {
    const cash = { ...request, payment: 'cash' as const }
    const id = 'a'.repeat(40)
    answer({ orderId: id })
    await expect(placeCashOrder(cash)).resolves.toBe(id)
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      payment: 'cash',
    })

    answer({ orderId: '../cont' })
    await expect(placeCashOrder(cash)).rejects.toMatchObject({ code: 'server-error' })
  })

  it('treats an answer that is not JSON as a server error', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<!doctype html>', { status: 500 }))

    await expect(startCheckout(request)).rejects.toMatchObject({ code: 'server-error' })
  })

  it('tells a lost connection apart: the order may have been placed', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await expect(startCheckout(request)).rejects.toMatchObject({ code: 'network' })
  })
})
