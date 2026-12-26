import { Link } from 'react-router'
import {
  CHECKOUT_PATH,
  CHECKOUT_TEXT,
  PAYMENT_CANCELLED_TEXT,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  pageTitle,
} from '../../constants'

/** `/comanda/anulata`: the buyer left the Stripe page without paying. Nothing changed. */
export function PaymentCancelledPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(PAYMENT_CANCELLED_TEXT.title)}</title>
      <h1 className="mb-6 text-3xl font-semibold sm:text-4xl">{PAYMENT_CANCELLED_TEXT.title}</h1>
      <p className="mb-8">{PAYMENT_CANCELLED_TEXT.message}</p>
      <div className="flex flex-wrap gap-3">
        <Link to={CHECKOUT_PATH} className={PRIMARY_BUTTON}>
          {PAYMENT_CANCELLED_TEXT.tryAgain}
        </Link>
        <Link to="/cos" className={SECONDARY_BUTTON}>
          {CHECKOUT_TEXT.backToCart}
        </Link>
      </div>
    </div>
  )
}
