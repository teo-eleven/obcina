import { useRef } from 'react'
import { LoadError, OrderLines } from '../../components'
import { CART_TEXT, ORDER_PLACED_TEXT } from '../../constants'
import { formatPrice } from '../../utils'
import { OrderStatusMessage } from './OrderStatusMessage'
import type { usePlacedOrder } from './usePlacedOrder'

/** The order the buyer came back for: whether it is paid, what is in it and what it cost. */
export function PlacedOrderDetails({
  state,
  order,
  isLate,
  checkAgain,
}: ReturnType<typeof usePlacedOrder>) {
  const region = useRef<HTMLDivElement>(null)
  // The button pressed goes away with the answer: focus stays here instead of being lost.
  const andKeepFocus = (action: () => void) => () => {
    action()
    region.current?.focus()
  }
  if (!order) {
    if (state.status === 'loading') {
      return (
        <div ref={region} tabIndex={-1} className="outline-none">
          <output className="text-lemn-600 block">{ORDER_PLACED_TEXT.loading}</output>
        </div>
      )
    }
    if (state.status === 'error') {
      return (
        <div ref={region} tabIndex={-1} className="outline-none">
          <LoadError message={ORDER_PLACED_TEXT.error} onRetry={andKeepFocus(state.retry)} />
        </div>
      )
    }
    return <p>{ORDER_PLACED_TEXT.notFound}</p>
  }
  return (
    <div ref={region} tabIndex={-1} className="outline-none">
      <OrderStatusMessage
        status={order.status}
        isOutOfStock={order.isOutOfStock ?? false}
        isLate={isLate}
        onCheckAgain={andKeepFocus(checkAgain)}
      />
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
    </div>
  )
}
