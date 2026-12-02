import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CHECKOUT_TEXT } from '../../constants'
import { renderWithRouter } from '../../test/renderWithRouter'
import { CheckoutPage } from './CheckoutPage'

vi.mock('../../services', () => ({ fetchSavedAddresses: vi.fn() }))
const { fetchSavedAddresses } = await import('../../services')

const renderPage = () =>
  renderWithRouter([{ path: '/comanda', element: <CheckoutPage /> }], '/comanda')

describe('CheckoutPage', () => {
  beforeEach(() => {
    vi.mocked(fetchSavedAddresses).mockReset()
  })

  it('lists the shopper’s saved addresses under one page heading', async () => {
    vi.mocked(fetchSavedAddresses).mockResolvedValue([
      { id: 'a1', name: 'Ana Pop', street: 'Str. Bradului 3', city: 'Vama', county: 'Suceava' },
    ])
    renderPage()

    const list = await screen.findByRole('list', { name: CHECKOUT_TEXT.addressesList })
    expect(list).toHaveTextContent('Ana Pop')
    expect(list).toHaveTextContent('Str. Bradului 3, Vama, Suceava')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('link', { name: CHECKOUT_TEXT.backToCart })).toHaveAttribute(
      'href',
      '/cos',
    )
  })

  it('says when there is no saved address yet', async () => {
    vi.mocked(fetchSavedAddresses).mockResolvedValue([])
    renderPage()

    expect(await screen.findByText(CHECKOUT_TEXT.noAddresses)).toBeInTheDocument()
  })

  it('explains a failed read and reads again on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(fetchSavedAddresses)
      .mockRejectedValueOnce(Object.assign(new Error('denied'), { code: 'permission-denied' }))
      .mockResolvedValueOnce([])
    const user = userEvent.setup()
    renderPage()

    expect(await screen.findByText(CHECKOUT_TEXT.addressesError)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Încearcă din nou' }))

    expect(await screen.findByText(CHECKOUT_TEXT.noAddresses)).toBeInTheDocument()
  })
})
