import { useState } from 'react'
import { CartTotals, FormError, LoadError, OrderLines } from '../../components'
import {
  CART_TEXT,
  CASH_UNSURE_TEXT,
  CHECKOUT_ERROR_TEXT,
  CHECKOUT_TEXT,
  DISABLED_BUTTON,
  PRIMARY_BUTTON,
} from '../../constants'
import { hasUnreadLines, useCartProducts } from '../../hooks'
import type { AddressSlot, Cart, CheckoutFailure, PaymentMethod, Product } from '../../types'
import { cartSubtotal, formatPrice, orderTotal, reconcileCart } from '../../utils'
import { PaymentMethodChoice } from './PaymentMethodChoice'
import { usePayment } from './usePayment'

interface OrderPaymentProps {
  readonly cart: Cart
  /** Where the order goes; null while the buyer has no saved address. */
  readonly addressId: AddressSlot | null
  /** An address form is open: what is in it isn't saved, so it wouldn't be used. */
  readonly isAddressOpen: boolean
}

/** The refusal in Romanian, with the names of the products it is about. */
function failureMessage(
  { code, productIds }: CheckoutFailure,
  products: readonly Product[],
  payment: PaymentMethod,
) {
  if (payment === 'cash' && (code === 'server-error' || code === 'network')) return CASH_UNSURE_TEXT
  const names = products.filter((p) => productIds.includes(p.slug)).map((p) => p.name)
  return names.length > 0
    ? `${CHECKOUT_ERROR_TEXT[code]} ${names.join(', ')}.`
    : CHECKOUT_ERROR_TEXT[code]
}

/** What is bought, what it costs, how it is paid, and the button that orders it. */
export function OrderPayment({ cart, addressId, isAddressOpen }: OrderPaymentProps) {
  const state = useCartProducts(cart)
  const [payment, setPayment] = useState<PaymentMethod>('card')
  const order = addressId !== null && !isAddressOpen ? { addressId, payment, lines: cart } : null
  const { isPaying, failure, pay } = usePayment(order)
  // Said only once the buyer tried to pay, and only while it is still true.
  const [hasTried, setHasTried] = useState(false)

  if (state.status === 'error') {
    return <LoadError message={CART_TEXT.loadError} onRetry={state.retry} />
  }
  if (state.status === 'loading' || hasUnreadLines(cart, state)) {
    return <output className="text-lemn-600 block">{CART_TEXT.loading}</output>
  }
  const products = state.data
  // The cart page knows how to correct itself and says what it changed.
  if (reconcileCart(cart, products).changes.length > 0) return <p>{CHECKOUT_TEXT.cartChanged}</p>

  const priceOf = (slug: string) => products.find((product) => product.slug === slug)?.priceBani
  const lines = cart.flatMap((line) => {
    const product = products.find(({ slug }) => slug === line.productId)
    return product ? [{ ...line, name: product.name, priceBani: product.priceBani }] : []
  })
  const subtotal = cartSubtotal(cart, priceOf)
  const total = formatPrice(orderTotal(subtotal))
  const isCash = payment === 'cash'
  const busyText = isCash ? CHECKOUT_TEXT.placing : CHECKOUT_TEXT.paying
  const orderText = isCash ? CHECKOUT_TEXT.placeCash(total) : CHECKOUT_TEXT.pay(total)

  function handlePay() {
    setHasTried(order === null)
    void pay()
  }

  const addressProblem = isAddressOpen
    ? CHECKOUT_TEXT.addressUnsaved
    : addressId === null && CHECKOUT_TEXT.addressNeeded
  const message =
    (hasTried && addressProblem) || (failure && failureMessage(failure, products, payment)) || null

  return (
    <div className="flex flex-col gap-5">
      <OrderLines lines={lines} />
      <CartTotals subtotal={subtotal} className="border-in-100 rounded-md border p-5" />
      <PaymentMethodChoice chosen={payment} onChoose={setPayment} isBusy={isPaying} />
      <FormError message={message} />
      <button
        type="button"
        aria-disabled={isPaying}
        onClick={handlePay}
        className={`${PRIMARY_BUTTON} ${DISABLED_BUTTON}`}
      >
        {isPaying ? busyText : orderText}
      </button>
      <p className="text-lemn-600 text-sm">
        {isCash ? CHECKOUT_TEXT.testModeCash : CHECKOUT_TEXT.testMode}
      </p>
    </div>
  )
}
