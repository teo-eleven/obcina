import { LoadError, OrderLines } from '../../components'
import { CART_TEXT, ORDER_PLACED_TEXT } from '../../constants'
import { formatPrice } from '../../utils'
import { OrderStatusMessage } from './OrderStatusMessage'
import type { usePlacedOrder } from './usePlacedOrder'

/** The order the buyer came back for: whether it is paid, what is in it and what it cost. */
export function PlacedOrder({
  state,
  order,
  isLate,
  checkAgain,
}: ReturnType<typeof usePlacedOrder>) {
  if (!order) {
    if (state.status === 'loading') {
      return <output className="text-lemn-600 block">{ORDER_PLACED_TEXT.loading}</output>
    }
    if (state.status === 'error') {
      return <LoadError message={ORDER_PLACED_TEXT.error} onRetry={state.retry} />
    }
    return <p>{ORDER_PLACED_TEXT.notFound}</p>
  }
  return (
    <>
      <OrderStatusMessage status={order.status} isLate={isLate} onCheckAgain={checkAgain} />
      <OrderLines lines={order.lines} />
      <dl className="mt-4 space-y-2">
        <div className="flex justify-between gap-4">
          <dt>{CART_TEXT.shipping}</dt>
          <dd>
            {order.shippingBani === 0 ? CART_TEXT.freeShipping : formatPrice(order.shippingBani)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 text-lg font-semibold">
          <dt>{CART_TEXT.total}</dt>
          <dd>{formatPrice(order.totalBani)}</dd>
        </div>
      </dl>
    </>
  )
}
