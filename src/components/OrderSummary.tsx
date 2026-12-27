import { CART_TEXT } from '../constants'
import type { OrderDetails } from '../types'
import { formatPrice } from '../utils'
import { OrderLines } from './OrderLines'

/** What a placed order holds and what it cost, as it was priced then. */
export function OrderSummary({ order }: { readonly order: OrderDetails }) {
  return (
    <>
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
