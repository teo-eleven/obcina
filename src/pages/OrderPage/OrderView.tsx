import { AddressText, OrderSummary } from '../../components'
import { ORDER_TEXT, PAYMENT_METHOD_TEXT } from '../../constants'
import type { OrderDetails } from '../../types'
import { orderDate, orderStatusText } from '../../utils'

/** An order's date, status, products and address. */
export function OrderView({ order }: { readonly order: OrderDetails }) {
  return (
    <>
      <dl className="mb-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
        <dt className="text-lemn-600">{ORDER_TEXT.placedOn}</dt>
        <dd>{orderDate(order)}</dd>
        <dt className="text-lemn-600">{ORDER_TEXT.status}</dt>
        <dd className="font-semibold">{orderStatusText(order)}</dd>
        {order.payment && (
          <>
            <dt className="text-lemn-600">{ORDER_TEXT.payment}</dt>
            <dd>{PAYMENT_METHOD_TEXT[order.payment]}</dd>
          </>
        )}
      </dl>
      <h2 className="mb-2 text-xl font-semibold">{ORDER_TEXT.products}</h2>
      <OrderSummary order={order} />
      {order.address && (
        <>
          <h2 className="mt-8 mb-2 text-xl font-semibold">{ORDER_TEXT.address}</h2>
          <AddressText address={order.address} />
        </>
      )}
    </>
  )
}
