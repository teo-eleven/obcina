import { Link } from 'react-router'
import { ACCOUNT_PATH, ORDERS_TEXT, pageTitle } from '../../constants'
import { OrdersList } from './OrdersList'

/** `/cont/comenzi`, behind RequireAccount: the shopper's own orders, newest first. */
export function OrdersPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(ORDERS_TEXT.title)}</title>
      <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{ORDERS_TEXT.title}</h1>
      <OrdersList />
      <Link
        to={ACCOUNT_PATH}
        className="text-brad-700 hover:text-afina-700 mt-8 inline-block font-semibold underline"
      >
        {ORDERS_TEXT.backToAccount}
      </Link>
    </div>
  )
}
