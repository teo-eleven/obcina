import { Link, useParams } from 'react-router'
import { ORDER_TEXT, ORDERS_PATH, pageTitle } from '../../constants'
import { OrderLoader } from './OrderLoader'

/** `/cont/comenzi/<id>`, behind RequireAccount: one of the shopper's own orders. */
export function OrderPage() {
  const { orderId = '' } = useParams()
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(ORDER_TEXT.title)}</title>
      <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{ORDER_TEXT.title}</h1>
      {/* Keyed: another order in the address starts from nothing. */}
      <OrderLoader key={orderId} id={orderId} />
      <Link
        to={ORDERS_PATH}
        className="text-brad-700 hover:text-afina-700 mt-8 inline-block font-semibold underline"
      >
        {ORDER_TEXT.backToOrders}
      </Link>
    </div>
  )
}
