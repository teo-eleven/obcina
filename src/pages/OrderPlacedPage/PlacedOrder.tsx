import { Link } from 'react-router'
import { ORDER_PLACED_TEXT, pageTitle } from '../../constants'
import { PlacedOrderDetails } from './PlacedOrderDetails'
import { useEmptyPaidCart } from './useEmptyPaidCart'
import { usePlacedOrder } from './usePlacedOrder'

/** The whole page of one order: thanks once it is paid, or placed to be paid in cash. */
export function PlacedOrder({ id }: { readonly id: string }) {
  const placed = usePlacedOrder(id)
  useEmptyPaidCart(placed.order)
  const isConfirmed = placed.order !== null && !['pending', 'expired'].includes(placed.order.status)
  const title = isConfirmed ? ORDER_PLACED_TEXT.thanks : ORDER_PLACED_TEXT.title

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <title>{pageTitle(title)}</title>
      <h1 className="mb-8 text-3xl font-semibold sm:text-4xl">{title}</h1>
      <PlacedOrderDetails {...placed} />
      <Link
        to="/cont/comenzi"
        className="text-brad-700 hover:text-afina-700 mt-8 inline-block font-semibold underline"
      >
        {ORDER_PLACED_TEXT.myOrders}
      </Link>
    </div>
  )
}
