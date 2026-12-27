import { act, cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ADDRESS_TEXT,
  CASH_UNSURE_TEXT,
  CHECKOUT_ERROR_TEXT,
  CHECKOUT_TEXT,
  PAYMENT_METHOD_TEXT,
} from '../../constants'
import { cartStore } from '../../stores'
import { renderWithRouter } from '../../test/renderWithRouter'
import type { CheckoutErrorCode, SavedAddress, SingleProduct } from '../../types'
import { CheckoutError } from '../../utils'
import { forgetCashAttempt } from './cashAttempt'
import { CheckoutPage } from './CheckoutPage'

vi.mock('../../services', () => ({
  fetchSavedAddresses: vi.fn(),
  addAddress: vi.fn(async () => undefined),
  updateAddress: vi.fn(async () => undefined),
  deleteAddress: vi.fn(async () => undefined),
  fetchProductsBySlugs: vi.fn(),
  startCheckout: vi.fn(),
  placeCashOrder: vi.fn(),
  goToPayment: vi.fn(),
}))
const services = await import('../../services')

const ana: SavedAddress = {
  id: '1',
  name: 'Ana Pop',
  phone: '0722123456',
  street: 'Str. Bradului 3',
  city: 'Vama',
  county: 'Suceava',
  postalCode: '727610',
}
const ion: SavedAddress = { ...ana, id: '3', name: 'Ion Rusu' }
const honey: SingleProduct = {
  slug: 'miere-de-tei',
  name: 'Miere de tei',
  description: 'Un borcan de test, destul de lung.',
  priceBani: 4200,
  createdAt: '2026-11-01',
  image: { src: '/images/products/miere-de-tei.webp', alt: 'Un borcan' },
  kind: 'product',
  category: 'miere',
  weightGrams: 500,
  ingredients: ['miere'],
  stock: 5,
}
const STRIPE = 'https://checkout.stripe.com/c/pay/x'
const refusal = (code: CheckoutErrorCode, productIds: string[] = []) =>
  new CheckoutError(code, productIds)
const sent = () => vi.mocked(services.startCheckout).mock.calls.map(([request]) => request)

async function renderPage(saved: readonly SavedAddress[] = [ana, ion]) {
  vi.mocked(services.fetchSavedAddresses).mockResolvedValue([...saved])
  const user = userEvent.setup()
  renderWithRouter(
    [
      { path: '/comanda', element: <CheckoutPage /> },
      { path: '/cos', element: <p>pagina de coș</p> },
      { path: '/comanda/succes', element: <p>comanda primită</p> },
    ],
    '/comanda',
  )
  const pay = await screen.findByRole('button', { name: /^Plătește/ })
  await screen.findByRole('button', { name: ADDRESS_TEXT.add })
  return { user, pay }
}

describe('CheckoutPage payment', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    forgetCashAttempt()
    vi.mocked(services.fetchProductsBySlugs).mockResolvedValue([honey])
    vi.mocked(services.startCheckout).mockResolvedValue(STRIPE)
    cartStore.clear()
    cartStore.replace([{ productId: 'miere-de-tei', quantity: 2 }])
  })

  it('shows what is bought and the total on the button', async () => {
    const { pay } = await renderPage()

    expect(screen.getByRole('list', { name: CHECKOUT_TEXT.linesList })).toHaveTextContent(
      /Miere de tei.*2 buc.*84,00/,
    )
    expect(pay).toHaveTextContent(/103,99/)
  })

  it('sends the cart to the first address, then opens the Stripe page', async () => {
    const { user, pay } = await renderPage()
    await user.click(pay)

    expect(sent()).toEqual([
      {
        requestId: expect.stringMatching(/^[0-9a-f-]{36}$/) as string,
        addressId: '1',
        payment: 'card',
        lines: [{ productId: 'miere-de-tei', quantity: 2 }],
      },
    ])
    expect(services.goToPayment).toHaveBeenCalledWith(STRIPE)
  })

  it('delivers to the address chosen', async () => {
    const { user, pay } = await renderPage()
    await user.click(screen.getByRole('radio', { name: /Ion Rusu/ }))
    await user.click(pay)

    expect(sent()[0]?.addressId).toBe('3')
  })

  it('sends one request however fast the button is pressed, keeping its focus', async () => {
    vi.mocked(services.startCheckout).mockReturnValue(new Promise(() => undefined))
    const { user, pay } = await renderPage()
    await user.dblClick(pay)

    expect(sent()).toHaveLength(1)
    expect(pay).toHaveAttribute('aria-disabled', 'true')
    expect(pay).toHaveFocus()
    expect(pay).toHaveTextContent(CHECKOUT_TEXT.paying)
  })

  it('can be pressed again when the browser brings the page back from Stripe', async () => {
    const { user, pay } = await renderPage()
    await user.click(pay)
    expect(pay).toHaveAttribute('aria-disabled', 'true')

    act(() => {
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
    })

    expect(pay).not.toHaveAttribute('aria-disabled', 'true')
  })

  describe('in cash', () => {
    const cashSent = () =>
      vi.mocked(services.placeCashOrder).mock.calls.map(([sentOrder]) => sentOrder)
    const orderButton = () => screen.getByRole('button', { name: /la livrare$/ })
    async function chooseCash() {
      const page = await renderPage()
      await page.user.click(screen.getByRole('radio', { name: PAYMENT_METHOD_TEXT.cash }))
      return page
    }

    it('places the order without Stripe and shows it', async () => {
      vi.mocked(services.placeCashOrder).mockResolvedValue('a'.repeat(40))
      const { user } = await chooseCash()
      expect(orderButton()).toHaveTextContent(/103,99/)
      expect(screen.getByText(CHECKOUT_TEXT.testModeCash)).toBeInTheDocument()
      await user.click(orderButton())

      expect(await screen.findByText('comanda primită')).toBeInTheDocument()
      expect(cashSent()).toMatchObject([{ addressId: '1', payment: 'cash' }])
      expect(services.startCheckout).not.toHaveBeenCalled()
    })

    it('sends no second order when the page changes while the first is on its way', async () => {
      let answer: (id: string) => void = () => undefined
      vi.mocked(services.placeCashOrder).mockReturnValue(
        new Promise((resolve) => {
          answer = resolve
        }),
      )
      const { user } = await chooseCash()
      const button = orderButton()
      await user.click(button)
      expect(screen.getByRole('radio', { name: PAYMENT_METHOD_TEXT.card })).toBeDisabled()
      await user.click(screen.getByRole('radio', { name: /Ion Rusu/ }))
      await user.click(button)
      expect(cashSent()).toHaveLength(1)

      await act(async () => answer('a'.repeat(40)))
      expect(await screen.findByText('comanda primită')).toBeInTheDocument()
    })

    it.each(['server-error', 'network'] as const)(
      'retries with the same id after %s, even for another address',
      async (code) => {
        vi.mocked(services.placeCashOrder).mockRejectedValue(refusal(code))
        const { user } = await chooseCash()
        await user.click(orderButton())
        expect(await screen.findByText(CASH_UNSURE_TEXT)).toBeInTheDocument()
        await user.click(screen.getByRole('radio', { name: /Ion Rusu/ }))
        await user.click(orderButton())

        await waitFor(() => expect(cashSent()).toHaveLength(2))
        expect(cashSent()[1]?.requestId).toBe(cashSent()[0]?.requestId)
      },
    )

    it('uses the same id when the buyer leaves before the answer and orders again', async () => {
      vi.mocked(services.placeCashOrder).mockReturnValueOnce(new Promise(() => undefined))
      const { user } = await chooseCash()
      await user.click(orderButton())
      await user.click(screen.getByRole('link', { name: CHECKOUT_TEXT.backToCart }))
      cleanup()

      vi.mocked(services.placeCashOrder).mockResolvedValue('a'.repeat(40))
      const again = await chooseCash()
      await again.user.click(orderButton())
      await screen.findByText('comanda primită')
      expect(cashSent()[1]?.requestId).toBe(cashSent()[0]?.requestId)
    })

    it('uses a new id for the next order, once this one was shown', async () => {
      vi.mocked(services.placeCashOrder).mockResolvedValue('a'.repeat(40))
      for (let i = 0; i < 2; i += 1) {
        const { user } = await chooseCash()
        await user.click(orderButton())
        await screen.findByText('comanda primită')
        cleanup()
      }
      expect(cashSent()[1]?.requestId).not.toBe(cashSent()[0]?.requestId)
    })
  })

  describe('while the server is still answering', () => {
    let answer: (url: string) => void = () => undefined
    beforeEach(() => {
      vi.mocked(services.startCheckout).mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve
        }),
      )
    })

    it('forgets the payment when the buyer leaves the page', async () => {
      const { user, pay } = await renderPage()
      await user.click(pay)
      await user.click(screen.getByRole('link', { name: CHECKOUT_TEXT.backToCart }))
      await screen.findByText('pagina de coș')
      await act(async () => answer(STRIPE))

      expect(services.goToPayment).not.toHaveBeenCalled()
    })

    it('forgets it when another address is chosen, and pays for the new choice', async () => {
      const { user, pay } = await renderPage()
      await user.click(pay)
      await user.click(screen.getByRole('radio', { name: /Ion Rusu/ }))
      await act(async () => answer(STRIPE))
      expect(services.goToPayment).not.toHaveBeenCalled()

      await user.click(pay)
      expect(sent().map(({ addressId }) => addressId)).toEqual(['1', '3'])
      expect(services.goToPayment).toHaveBeenCalledOnce()
    })

    it('forgets it when an address form is opened, so nothing typed is lost', async () => {
      const { user, pay } = await renderPage()
      await user.click(pay)
      await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.add }))
      await act(async () => answer(STRIPE))

      expect(services.goToPayment).not.toHaveBeenCalled()
    })

    it('forgets it when the cart changes in another tab', async () => {
      const { user, pay } = await renderPage()
      await user.click(pay)
      act(() => cartStore.replace([{ productId: 'miere-de-tei', quantity: 1 }]))
      await act(async () => answer(STRIPE))

      expect(services.goToPayment).not.toHaveBeenCalled()
      expect(pay).not.toHaveAttribute('aria-disabled', 'true')
    })
  })

  it('names the group of addresses, and tells two of the same person apart', async () => {
    await renderPage([ana, { ...ana, id: '2', street: 'Str. Lungă 9' }])

    expect(
      screen.getByRole('radiogroup', { name: CHECKOUT_TEXT.addressHeading }),
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Ana Pop, Str. Lungă 9/ })).toBeInTheDocument()
  })

  it('says where the order goes once the chosen address is deleted', async () => {
    const { user } = await renderPage()
    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.removeLabel('Ana Pop') }))

    expect(
      await screen.findByText(ADDRESS_TEXT.removedChosen('Ion Rusu, Str. Bradului 3')),
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: /Ion Rusu/ })).toBeChecked()
  })

  it('asks for an address before paying', async () => {
    const { user, pay } = await renderPage([])
    await user.click(pay)

    expect(screen.getByText(CHECKOUT_TEXT.addressNeeded)).toHaveAttribute('role', 'alert')
    expect(sent()).toHaveLength(0)

    // The message follows what is on the page: a form is open now.
    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.add }))
    expect(screen.queryByText(CHECKOUT_TEXT.addressNeeded)).not.toBeInTheDocument()
  })

  it("doesn't pay with the old address while one is being written", async () => {
    const { user, pay } = await renderPage()
    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.add }))
    await user.click(pay)

    expect(await screen.findByText(CHECKOUT_TEXT.addressUnsaved)).toBeInTheDocument()
    expect(sent()).toHaveLength(0)
  })

  it('names the product that ran out and leads to the cart', async () => {
    vi.mocked(services.startCheckout).mockRejectedValue(
      refusal('insufficient-stock', ['miere-de-tei']),
    )
    const { user, pay } = await renderPage()
    await user.click(pay)

    expect(await screen.findByText(/Miere de tei\./)).toHaveAttribute('role', 'alert')
    expect(pay).not.toHaveAttribute('aria-disabled', 'true')
  })

  it.each([
    ['network', true],
    ['server-error', false],
    ['order-closed', false],
    ['already-paid', true],
  ] as const)('after %s, a retry keeps the same request id: %s', async (code, isSame) => {
    vi.mocked(services.startCheckout).mockRejectedValueOnce(refusal(code))
    const { user, pay } = await renderPage()
    await user.click(pay)
    expect(await screen.findByText(CHECKOUT_ERROR_TEXT[code])).toBeInTheDocument()
    await user.click(pay)

    await waitFor(() => expect(sent()).toHaveLength(2))
    expect(sent()[0]?.requestId === sent()[1]?.requestId).toBe(isSame)
  })

  it('sends the buyer to the cart instead when it no longer matches the stock', async () => {
    vi.mocked(services.fetchProductsBySlugs).mockResolvedValue([{ ...honey, stock: 1 }])
    vi.mocked(services.fetchSavedAddresses).mockResolvedValue([ana])
    renderWithRouter([{ path: '/comanda', element: <CheckoutPage /> }], '/comanda')

    expect(await screen.findByText(CHECKOUT_TEXT.cartChanged)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Plătește/ })).not.toBeInTheDocument()
  })

  it('has nothing to pay for an empty cart', async () => {
    cartStore.clear()
    vi.mocked(services.fetchSavedAddresses).mockResolvedValue([ana])
    renderWithRouter([{ path: '/comanda', element: <CheckoutPage /> }], '/comanda')

    expect(await screen.findByText(CHECKOUT_TEXT.emptyCart)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Plătește/ })).not.toBeInTheDocument()
  })
})
