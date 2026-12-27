import { act, cleanup, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ORDER_PLACED_TEXT, PAYMENT_CHECK_DELAY_MS, PAYMENT_CHECKS } from '../../constants'
import { cartStore, cartSync } from '../../stores'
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
  const { router } = renderWithRouter(
    [{ path: '/comanda/succes', element: <OrderPlacedPage /> }],
    `/comanda/succes?comanda=${ID}`,
  )
  await act(() => vi.advanceTimersByTimeAsync(0))
  return router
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
    localStorage.clear()
    vi.spyOn(cartSync, 'isSyncedFor').mockImplementation((uid) => uid === 'ana')
    cartStore.replace(cartOf(2, 1).toReversed())
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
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

  it('empties a cart the sync lowered to the stock left after paying', async () => {
    cartStore.replace(cartOf(1, 1))
    answers(order({ status: 'paid' }))
    await open()

    expect(cartStore.getSnapshot()).toEqual([])
  })

  it('leaves alone the same things put in the cart again, when the page is reopened', async () => {
    vi.mocked(fetchMyOrder).mockResolvedValue(order({ status: 'paid' }))
    await open()
    expect(cartStore.getSnapshot()).toEqual([])

    cartStore.replace(cartOf(2, 1))
    cleanup()
    await open()
    expect(cartStore.getSnapshot()).toEqual(cartOf(2, 1))
  })

  it('waits for the account cart, and empties nothing while that failed or is another account', async () => {
    let arrive: () => void = () => undefined
    vi.spyOn(cartSync, 'flush').mockReturnValueOnce(
      new Promise((resolve) => {
        arrive = resolve
      }),
    )
    vi.mocked(cartSync.isSyncedFor).mockReturnValue(false)
    vi.mocked(fetchMyOrder).mockResolvedValue(order({ status: 'paid' }))
    await open()
    expect(cartSync.isSyncedFor).not.toHaveBeenCalled()
    arrive()
    await wait(0)
    expect(cartStore.getSnapshot()).toHaveLength(2)

    // Not noted as done: the next visit, with the sync working, empties it.
    vi.mocked(cartSync.isSyncedFor).mockReturnValue(true)
    cleanup()
    await open()
    expect(cartStore.getSnapshot()).toEqual([])
  })

  it('keeps the order on screen when one check fails, and goes on asking', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    answers(order())
    vi.mocked(fetchMyOrder).mockRejectedValueOnce(new Error('offline'))
    answers(order({ status: 'paid' }))
    await open()
    await wait(PAYMENT_CHECK_DELAY_MS)
    expect(screen.getByText(ORDER_PLACED_TEXT.waiting)).toBeInTheDocument()
    await wait(PAYMENT_CHECK_DELAY_MS)
    expect(screen.getByText(ORDER_PLACED_TEXT.paid)).toBeInTheDocument()
  })

  it('offers a retry when the first read fails, keeping the focus on the page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(fetchMyOrder).mockRejectedValueOnce(new Error('offline'))
    answers(order())
    await open()
    expect(screen.getByText(ORDER_PLACED_TEXT.error)).toBeInTheDocument()
    act(() => screen.getByRole('button', { name: 'Încearcă din nou' }).click())
    await wait(0)

    expect(screen.getByText(ORDER_PLACED_TEXT.waiting)).toBeInTheDocument()
    expect(document.body).not.toHaveFocus()
  })

  it('forgets the previous order when the address names another', async () => {
    answers(order({ status: 'paid' }), null)
    const router = await open()
    await act(() => router.navigate(`/comanda/succes?comanda=${'c'.repeat(40)}`))
    await wait(0)

    expect(screen.getByText(ORDER_PLACED_TEXT.notFound)).toBeInTheDocument()
    expect(screen.queryByText(ORDER_PLACED_TEXT.paid)).not.toBeInTheDocument()
  })

  it('thanks for a cash order at once, says when it is paid, and empties the cart', async () => {
    answers(order({ status: 'placed', payment: 'cash' }))
    await open()
    await wait(PAYMENT_CHECK_DELAY_MS * 3)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(ORDER_PLACED_TEXT.thanks)
    expect(screen.getByText(ORDER_PLACED_TEXT.placed)).toBeInTheDocument()
    expect(screen.queryByText(ORDER_PLACED_TEXT.paid)).not.toBeInTheDocument()
    expect(fetchMyOrder).toHaveBeenCalledOnce()
    expect(cartStore.getSnapshot()).toEqual([])
  })

  it('says an expired order took no money, and keeps the cart to try again', async () => {
    answers(order({ status: 'expired' }))
    await open()

    expect(screen.getByText(ORDER_PLACED_TEXT.expired)).toBeInTheDocument()
    expect(screen.queryByText(ORDER_PLACED_TEXT.thanks)).not.toBeInTheDocument()
    expect(cartStore.getSnapshot()).toHaveLength(2)
  })

  it('says a paid order has a product that ran out', async () => {
    answers(order({ status: 'paid', isOutOfStock: true }))
    await open()

    expect(screen.getByText(ORDER_PLACED_TEXT.outOfStock)).toBeInTheDocument()
    expect(screen.queryByText(ORDER_PLACED_TEXT.paid)).not.toBeInTheDocument()
  })

  it('stops asking after a while, says not to pay again, and checks on request', async () => {
    vi.mocked(fetchMyOrder).mockResolvedValue(order())
    await open()
    for (let i = 0; i < PAYMENT_CHECKS + 3; i += 1) await wait(PAYMENT_CHECK_DELAY_MS)
    expect(fetchMyOrder).toHaveBeenCalledTimes(PAYMENT_CHECKS)
    expect(screen.getByText(ORDER_PLACED_TEXT.late)).toBeInTheDocument()

    vi.mocked(fetchMyOrder).mockResolvedValue(order({ status: 'paid' }))
    act(() => screen.getByRole('button', { name: ORDER_PLACED_TEXT.checkAgain }).click())
    await wait(0)
    expect(screen.getByText(ORDER_PLACED_TEXT.paid)).toBeInTheDocument()
    expect(document.body).not.toHaveFocus()
  })

  it('says so when the order is not in this account', async () => {
    answers(null)
    await open()

    expect(screen.getByText(ORDER_PLACED_TEXT.notFound)).toBeInTheDocument()
  })
})
