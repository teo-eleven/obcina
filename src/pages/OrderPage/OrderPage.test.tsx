import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ORDER_STATUS_TEXT, ORDER_TEXT, REFRESH_TEXT } from '../../constants'
import { renderWithRouter } from '../../test/renderWithRouter'
import type { OrderDetails } from '../../types'
import { OrderPage } from './OrderPage'

vi.mock('../../services', () => ({ fetchMyOrder: vi.fn() }))
const { fetchMyOrder } = await import('../../services')

const ID = 'a'.repeat(40)
const order: OrderDetails = {
  id: ID,
  uid: 'ana',
  status: 'pending',
  createdAt: '2026-12-01T10:00:00.000Z',
  lines: [{ productId: 'miere', name: 'Miere', priceBani: 4200, quantity: 2 }],
  shippingBani: 1999,
  totalBani: 10399,
  address: {
    name: 'Ana Pop',
    phone: '0722123456',
    street: 'Str. Bradului 3',
    city: 'Vama',
    county: 'Suceava',
    postalCode: '727610',
  },
}
const open = () =>
  renderWithRouter(
    [{ path: '/cont/comenzi/:orderId', element: <OrderPage /> }],
    `/cont/comenzi/${ID}`,
  )

describe('OrderPage', () => {
  beforeEach(() => {
    vi.mocked(fetchMyOrder).mockReset().mockResolvedValue(order)
  })

  it('shows the date, status, products, costs and address of the order', async () => {
    open()

    expect(await screen.findByText('1 decembrie 2026')).toBeInTheDocument()
    expect(fetchMyOrder).toHaveBeenCalledWith(ID)
    expect(screen.getByText(ORDER_STATUS_TEXT.pending)).toBeInTheDocument()
    expect(screen.getByText('84,00 lei')).toBeInTheDocument()
    expect(screen.getByText('19,99 lei')).toBeInTheDocument()
    expect(screen.getByText('103,99 lei')).toBeInTheDocument()
    expect(screen.getByText('Str. Bradului 3')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: ORDER_TEXT.backToOrders })).toHaveAttribute(
      'href',
      '/cont/comenzi',
    )
  })

  it('shows the new status after "Reîmprospătează"', async () => {
    const user = userEvent.setup()
    open()
    await screen.findByText(ORDER_STATUS_TEXT.pending)

    vi.mocked(fetchMyOrder).mockResolvedValue({ ...order, status: 'paid' })
    await user.click(screen.getByRole('button', { name: REFRESH_TEXT.refresh }))

    expect(await screen.findByText(ORDER_STATUS_TEXT.paid)).toBeInTheDocument()
    expect(screen.queryByText(ORDER_STATUS_TEXT.pending)).not.toBeInTheDocument()
  })

  it('says so when the order is not in this account', async () => {
    vi.mocked(fetchMyOrder).mockResolvedValue(null)
    open()

    expect(await screen.findByText(ORDER_TEXT.notFound)).toBeInTheDocument()
  })

  it('offers a retry when the read fails, keeping the focus on the page', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(fetchMyOrder).mockRejectedValueOnce(new Error('offline'))
    const user = userEvent.setup()
    open()

    await user.click(await screen.findByRole('button', { name: 'Încearcă din nou' }))
    expect(await screen.findByText('Miere')).toBeInTheDocument()
    expect(document.body).not.toHaveFocus()
  })

  it('forgets the previous order when the address names another', async () => {
    const { router } = open()
    await screen.findByText('Miere')
    vi.mocked(fetchMyOrder).mockResolvedValue(null)
    await act(() => router.navigate(`/cont/comenzi/${'b'.repeat(40)}`))

    expect(await screen.findByText(ORDER_TEXT.notFound)).toBeInTheDocument()
    expect(screen.queryByText('Miere')).not.toBeInTheDocument()
  })
})
