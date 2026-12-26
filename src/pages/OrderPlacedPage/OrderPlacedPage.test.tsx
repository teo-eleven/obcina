import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ORDER_PLACED_TEXT, PAYMENT_CHECK_DELAY_MS, PAYMENT_CHECKS } from '../../constants'
import { cartStore } from '../../stores'
import { renderWithRouter } from '../../test/renderWithRouter'
import type { OrderDetails } from '../../types'
import { OrderPlacedPage } from './OrderPlacedPage'

vi.mock('../../services', () => ({ fetchMyOrder: vi.fn() }))
const { fetchMyOrder } = await import('../../services')

const ID = 'a'.repeat(40)
const lines = [
  { productId: 'miere', name: 'Miere', priceBani: 4200, quantity: 2 },
  { productId: 'gem', name: 'Gem', priceBani: 2900, quantity: 1 },
]
const order = (over: Partial<OrderDetails> = {}): OrderDetails => ({
  id: ID,
  uid: 'ana',
  status: 'pending',
  lines,
  shippingBani: 1999,
  totalBani: 13299,
  createdAt: new Date().toISOString(),
  ...over,
})
const answers = (...orders: (OrderDetails | null)[]) => {
  for (const next of orders) vi.mocked(fetchMyOrder).mockResolvedValueOnce(next)
}
async function open() {
  renderWithRouter(
    [{ path: '/comanda/succes', element: <OrderPlacedPage /> }],
    `/comanda/succes?comanda=${ID}`,
  )
  await act(() => vi.advanceTimersByTimeAsync(0))
}
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const cartOf = (...quantities: number[]) =>
  lines
    .map(({ productId }, i) => ({ productId, quantity: quantities[i] ?? 0 }))
    .filter(({ quantity }) => quantity > 0)

describe('OrderPlacedPage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.mocked(fetchMyOrder).mockReset()
    cartStore.replace(cartOf(2, 1).toReversed())
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('never says paid for an order that is only pending, and keeps the cart', async () => {
    answers(order())
    await open()

    expect(fetchMyOrder).toHaveBeenCalledWith(ID)
    expect(screen.getByText(ORDER_PLACED_TEXT.waiting)).toBeInTheDocument()
    expect(screen.queryByText(ORDER_PLACED_TEXT.thanks)).not.toBeInTheDocument()
    expect(screen.getByText(/132,99/)).toBeInTheDocument()
    expect(cartStore.getSnapshot()).toHaveLength(2)
  })

  it('notices the confirmation by itself, then empties the cart that was bought', async () => {
    answers(order(), order({ status: 'paid' }))
    await open()
    await wait(PAYMENT_CHECK_DELAY_MS)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(ORDER_PLACED_TEXT.thanks)
    expect(screen.getByText(ORDER_PLACED_TEXT.paid)).toBeInTheDocument()
    expect(cartStore.getSnapshot()).toEqual([])
    await wait(PAYMENT_CHECK_DELAY_MS * 3)
    expect(fetchMyOrder).toHaveBeenCalledTimes(2)
  })

  it.each([
    ['a cart changed since', cartOf(2, 2), {}],
    [
      'the same cart, when an old order is opened again',
      cartOf(2, 1),
      { createdAt: '2026-01-01T10:00:00Z' },
    ],
  ])('leaves alone %s', async (_label, cart, over) => {
    cartStore.replace(cart)
    answers(order({ status: 'paid', ...over }))
    await open()

    expect(cartStore.getSnapshot()).toEqual(cart)
  })

  it('stops asking after a while, says not to pay again, and checks on request', async () => {
    vi.mocked(fetchMyOrder).mockResolvedValue(order())
    await open()
    for (let i = 0; i < PAYMENT_CHECKS + 3; i += 1) await wait(PAYMENT_CHECK_DELAY_MS)
    expect(fetchMyOrder).toHaveBeenCalledTimes(PAYMENT_CHECKS)
    expect(screen.getByText(ORDER_PLACED_TEXT.late)).toBeInTheDocument()

    vi.mocked(fetchMyOrder).mockResolvedValue(order({ status: 'paid' }))
    screen.getByRole('button', { name: ORDER_PLACED_TEXT.checkAgain }).click()
    await wait(0)
    expect(screen.getByText(ORDER_PLACED_TEXT.paid)).toBeInTheDocument()
  })

  it('says so when the order is not in this account', async () => {
    answers(null)
    await open()

    expect(screen.getByText(ORDER_PLACED_TEXT.notFound)).toBeInTheDocument()
  })
})
