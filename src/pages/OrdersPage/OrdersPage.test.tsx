import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ORDER_OUT_OF_STOCK_TEXT, ORDERS_TEXT } from '../../constants'
import { renderWithRouter } from '../../test/renderWithRouter'
import type { Order } from '../../types'
import { OrdersPage } from './OrdersPage'

vi.mock('../../services', () => ({ fetchMyOrders: vi.fn() }))
const { fetchMyOrders } = await import('../../services')

const renderPage = () =>
  renderWithRouter([{ path: '/cont/comenzi', element: <OrdersPage /> }], '/cont/comenzi')

const order: Order = {
  id: 'o1',
  uid: 'ana',
  status: 'paid',
  totalBani: 4598,
  createdAt: '2026-12-01T10:00:00.000Z',
}

describe('OrdersPage', () => {
  beforeEach(() => {
    vi.mocked(fetchMyOrders).mockReset()
  })

  it('shows each order with its date, status and total in lei', async () => {
    vi.mocked(fetchMyOrders).mockResolvedValue([order])
    renderPage()

    const list = await screen.findByRole('list', { name: ORDERS_TEXT.list })
    const [line] = within(list).getAllByRole('listitem')
    expect(line).toHaveTextContent('Comanda din 1 decembrie 2026')
    expect(line).toHaveTextContent('Plătită')
    expect(line).toHaveTextContent(/Total: 45,98\slei/)
    expect(screen.getByRole('heading', { level: 1, name: ORDERS_TEXT.title })).toBeInTheDocument()
  })

  it('marks a paid order whose product ran out, and only that one', async () => {
    vi.mocked(fetchMyOrders).mockResolvedValue([{ ...order, isOutOfStock: true }, order])
    renderPage()

    const [short, filled] = within(
      await screen.findByRole('list', { name: ORDERS_TEXT.list }),
    ).getAllByRole('listitem')
    expect(short).toHaveTextContent(ORDER_OUT_OF_STOCK_TEXT)
    expect(filled).not.toHaveTextContent(ORDER_OUT_OF_STOCK_TEXT)
  })

  it('says when there is no order yet, with the way back to the account', async () => {
    vi.mocked(fetchMyOrders).mockResolvedValue([])
    renderPage()

    expect(await screen.findByText(ORDERS_TEXT.none)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: ORDERS_TEXT.backToAccount })).toHaveAttribute(
      'href',
      '/cont',
    )
  })

  it('explains a failed read and reads again on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(fetchMyOrders).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([])
    const user = userEvent.setup()
    renderPage()

    await user.click(await screen.findByRole('button', { name: 'Încearcă din nou' }))

    expect(await screen.findByText(ORDERS_TEXT.none)).toBeInTheDocument()
  })
})
