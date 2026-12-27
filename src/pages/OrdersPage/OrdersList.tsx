import { Link } from 'react-router'
import { Refreshable } from '../../components'
import { ORDERS_PATH, ORDERS_TEXT } from '../../constants'
import { useRefreshableData } from '../../hooks'
import { fetchMyOrders } from '../../services'
import { formatPrice, orderDate, orderStatusText } from '../../utils'

/** The signed-in shopper's orders, read from Firestore (only theirs, by the rules). */
export function OrdersList() {
  const orders = useRefreshableData('my-orders', fetchMyOrders)
  return (
    <Refreshable source={orders} loading={ORDERS_TEXT.loading} error={ORDERS_TEXT.error}>
      {(list) =>
        list.length === 0 ? (
          <p>{ORDERS_TEXT.none}</p>
        ) : (
          <ul aria-label={ORDERS_TEXT.list} className="divide-in-100 divide-y">
            {list.map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-4">
                <span className="font-semibold">{ORDERS_TEXT.placedOn(orderDate(order))}</span>
                <span>{orderStatusText(order)}</span>
                <span>{ORDERS_TEXT.total(formatPrice(order.totalBani))}</span>
                <Link
                  to={`${ORDERS_PATH}/${order.id}`}
                  aria-label={ORDERS_TEXT.detailsOf(
                    orderDate(order),
                    formatPrice(order.totalBani),
                    orderStatusText(order),
                  )}
                  className="text-brad-700 hover:text-afina-700 inline-flex min-h-11 items-center font-semibold underline"
                >
                  {ORDERS_TEXT.details}
                </Link>
              </li>
            ))}
          </ul>
        )
      }
    </Refreshable>
  )
}
