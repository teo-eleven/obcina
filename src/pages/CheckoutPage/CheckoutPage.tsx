import { Link } from 'react-router'
import { CHECKOUT_TEXT, pageTitle } from '../../constants'
import { SavedAddresses } from './SavedAddresses'

/**
 * `/comanda`, behind RequireAccount: the start of checkout. For now it shows where the order would
 * go (the shopper's saved addresses); the address form comes in 5.5 and payment in F6.
 */
export function CheckoutPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(CHECKOUT_TEXT.title)}</title>
      <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{CHECKOUT_TEXT.title}</h1>
      <section aria-labelledby="adresa-livrare" className="mb-8">
        <h2 id="adresa-livrare" className="mb-4 text-xl font-semibold">
          {CHECKOUT_TEXT.addressHeading}
        </h2>
        <SavedAddresses />
      </section>
      <p className="mb-8">{CHECKOUT_TEXT.paymentSoon}</p>
      <Link to="/cos" className="text-brad-700 hover:text-afina-700 font-semibold underline">
        {CHECKOUT_TEXT.backToCart}
      </Link>
    </div>
  )
}
