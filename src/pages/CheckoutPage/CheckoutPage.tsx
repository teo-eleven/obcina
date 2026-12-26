import { useState } from 'react'
import { Link } from 'react-router'
import { CHECKOUT_TEXT, pageTitle } from '../../constants'
import { useCart } from '../../hooks'
import type { AddressSlot } from '../../types'
import { OrderPayment } from './OrderPayment'
import { SavedAddresses } from './SavedAddresses'
import { useAddressBook } from './useAddressBook'

/** `/comanda`, behind RequireAccount: where the order goes, what it costs, and the way to pay. */
export function CheckoutPage() {
  const { cart } = useCart()
  const book = useAddressBook()
  const [picked, setPicked] = useState<AddressSlot | null>(null)
  const [isAddressOpen, setIsAddressOpen] = useState(false)
  // The first address until one is picked, and again if the picked one is deleted.
  const chosen = book.addresses?.find(({ id }) => id === picked) ?? book.addresses?.[0]
  const addressId = chosen?.id ?? null

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(CHECKOUT_TEXT.title)}</title>
      <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{CHECKOUT_TEXT.title}</h1>
      <section aria-labelledby="adresa-livrare" className="mb-10">
        <h2 id="adresa-livrare" className="mb-4 text-xl font-semibold">
          {CHECKOUT_TEXT.addressHeading}
        </h2>
        <SavedAddresses
          book={book}
          chosen={addressId}
          onChoose={setPicked}
          onFormToggle={setIsAddressOpen}
        />
      </section>
      <section aria-labelledby="sumar-comanda" className="mb-8">
        <h2 id="sumar-comanda" className="mb-4 text-xl font-semibold">
          {CHECKOUT_TEXT.summaryHeading}
        </h2>
        {cart.length === 0 ? (
          <p>{CHECKOUT_TEXT.emptyCart}</p>
        ) : (
          <OrderPayment cart={cart} addressId={addressId} isAddressOpen={isAddressOpen} />
        )}
      </section>
      <Link to="/cos" className="text-brad-700 hover:text-afina-700 font-semibold underline">
        {CHECKOUT_TEXT.backToCart}
      </Link>
    </div>
  )
}
