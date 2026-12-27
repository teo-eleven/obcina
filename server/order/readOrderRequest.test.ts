// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { MAX_CART_LINES, MAX_LINE_QUANTITY, SLUG_MAX_LENGTH } from '../../src/constants'
import { MAX_ORDER_BODY_BYTES, readOrderRequest } from './readOrderRequest'

const post = (body: BodyInit) => new Request('https://obcina.test/api/x', { method: 'POST', body })
const REQUEST_ID = '3f0c1f5e-6a53-4c0e-9d5b-0a1c2d3e4f50'
const ids = { requestId: REQUEST_ID, addressId: '1', payment: 'card' }
const send = (body: unknown) => readOrderRequest(post(JSON.stringify(body)))
const line = (productId = 'miere-de-tei', quantity: unknown = 1) => ({ productId, quantity })

describe('readOrderRequest', () => {
  it('reads the lines, the address and the request id', async () => {
    const order = { ...ids, lines: [line('miere-de-tei', 2), line('zacusca')] }

    await expect(send(order)).resolves.toEqual(order)
  })

  it('reads the largest order the shop can send', async () => {
    const lines = Array.from({ length: MAX_CART_LINES }, (_, i) =>
      line(`${i + 10}`.padEnd(SLUG_MAX_LENGTH, 'a'), MAX_LINE_QUANTITY),
    )

    await expect(send({ ...ids, lines })).resolves.toEqual({ ...ids, lines })
  })

  it('reads a body of exactly the limit and refuses one byte more', async () => {
    const body = JSON.stringify({ ...ids, lines: [line()] })

    await expect(readOrderRequest(post(body.padEnd(MAX_ORDER_BODY_BYTES)))).resolves.toMatchObject(
      ids,
    )
    await expect(
      readOrderRequest(post(body.padEnd(MAX_ORDER_BODY_BYTES + 1))),
    ).rejects.toMatchObject({ status: 413 })
  })

  it('treats a request cut off midway as a bad request', async () => {
    const cut = new ReadableStream({
      pull(controller) {
        controller.error(new Error('aborted'))
      },
    })
    const request = new Request('https://obcina.test/api/x', {
      method: 'POST',
      body: cut,
      duplex: 'half',
    } as RequestInit)

    await expect(readOrderRequest(request)).rejects.toMatchObject({ code: 'invalid-request' })
  })

  it.each([
    ['an empty order', { ...ids, lines: [] }],
    ['no lines at all', ids],
    ['no address', { requestId: REQUEST_ID, lines: [line()] }],
    ['an unknown way to pay', { ...ids, payment: 'free', lines: [line()] }],
    ['no way to pay', { requestId: REQUEST_ID, addressId: '1', lines: [line()] }],
    ['an address id that is a path', { ...ids, addressId: '../x', lines: [line()] }],
    ['a request id that is not a UUID', { ...ids, requestId: 'abc', lines: [line()] }],
    ['a price sent by the client', { ...ids, lines: [{ ...line(), priceBani: 1 }] }],
    ['a total sent by the client', { ...ids, lines: [line()], totalBani: 1 }],
    ['a quantity of 0', { ...ids, lines: [line('miere-de-tei', 0)] }],
    ['a negative quantity', { ...ids, lines: [line('miere-de-tei', -1)] }],
    ['a quantity of 100', { ...ids, lines: [line('miere-de-tei', 100)] }],
    ['half a jar', { ...ids, lines: [line('miere-de-tei', 1.5)] }],
    ['a quantity as text', { ...ids, lines: [line('miere-de-tei', '1')] }],
    ['an id that is a path', { ...ids, lines: [line('../orders/x')] }],
    ['the same product twice', { ...ids, lines: [line(), line()] }],
    [
      'more lines than a cart holds',
      { ...ids, lines: Array.from({ length: MAX_CART_LINES + 1 }, (_, i) => line(`produs-${i}`)) },
    ],
    ['null', null],
  ])('refuses %s', async (_label, body) => {
    await expect(send(body)).rejects.toMatchObject({ code: 'invalid-request', status: 400 })
  })

  it('refuses text that is not JSON', async () => {
    await expect(readOrderRequest(post('{lines'))).rejects.toMatchObject({ status: 400 })
  })

  it('stops reading a body that is too large, whatever length it claims', async () => {
    let sent = 0
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        sent += 1024
        controller.enqueue(new Uint8Array(1024).fill(32))
      },
    })
    const request = new Request('https://obcina.test/api/x', {
      method: 'POST',
      body: endless,
      duplex: 'half',
    } as RequestInit)

    await expect(readOrderRequest(request)).rejects.toMatchObject({ status: 413 })
    expect(sent).toBeLessThan(MAX_ORDER_BODY_BYTES * 2)
  })

  it('never logs the body nor repeats it in the error', async () => {
    const logs = (['log', 'warn', 'error'] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => undefined),
    )
    const error = await send({ ...ids, lines: [line('Strada-Secreta-12')] }).catch(
      (e: unknown) => e,
    )

    expect(String((error as Error).message)).not.toContain('Secreta')
    for (const log of logs) expect(log).not.toHaveBeenCalled()
  })
})
