import { Link, useSearchParams } from 'react-router'
import { ORDER_PLACED_TEXT, pageTitle } from '../../constants'
import { PlacedOrder } from './PlacedOrder'
import { useEmptyPaidCart } from './useEmptyPaidCart'
import { usePlacedOrder } from './usePlacedOrder'

/**
 * `/comanda/succes?comanda=<id>`, where Stripe sends the buyer after paying. Anyone can open this
 * address, so it proves nothing: the page shows what the order itself says, and changes nothing in
 * it. Only the Stripe webhook marks an order paid.
 */
export function OrderPlacedPage() {
  const [params] = useSearchParams()
  const placed = usePlacedOrder(params.get('comanda') ?? '')
  useEmptyPaidCart(placed.order)
  const isPaid = placed.order !== null && !['pending', 'expired'].includes(placed.order.status)
  const title = isPaid ? ORDER_PLACED_TEXT.thanks : ORDER_PLACED_TEXT.title

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(title)}</title>
      <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{title}</h1>
      <PlacedOrder {...placed} />
      <Link
        to="/cont/comenzi"
        className="text-brad-700 hover:text-afina-700 mt-8 inline-block font-semibold underline"
      >
        {ORDER_PLACED_TEXT.myOrders}
      </Link>
    </div>
  )
}
