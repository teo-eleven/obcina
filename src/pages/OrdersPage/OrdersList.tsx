import { useRef } from 'react'
import { LoadError } from '../../components'
import { ORDER_OUT_OF_STOCK_TEXT, ORDER_STATUS_TEXT, ORDERS_TEXT } from '../../constants'
import { useRemoteData } from '../../hooks'
import { fetchMyOrders } from '../../services'
import { formatPrice } from '../../utils'

const ORDER_DATE = new Intl.DateTimeFormat('ro-RO', { dateStyle: 'long' })

/** The signed-in shopper's orders, read from Firestore (only theirs, by the rules). */
export function OrdersList() {
  const state = useRemoteData('my-orders', fetchMyOrders)
  const region = useRef<HTMLDivElement>(null)

  if (state.status === 'loading') {
    return <output className="text-lemn-600 block">{ORDERS_TEXT.loading}</output>
  }
  if (state.status === 'error') {
    return (
      <div ref={region} tabIndex={-1} className="outline-none">
        <LoadError
          message={ORDERS_TEXT.error}
          onRetry={() => {
            state.retry()
            region.current?.focus()
          }}
        />
      </div>
    )
  }
  if (state.data.length === 0) return <p>{ORDERS_TEXT.none}</p>

  return (
    <ul aria-label={ORDERS_TEXT.list} className="divide-in-100 divide-y">
      {state.data.map((order) => (
        <li key={order.id} className="flex flex-wrap items-baseline justify-between gap-2 py-4">
          <span className="font-semibold">
            {ORDERS_TEXT.placedOn(ORDER_DATE.format(new Date(order.createdAt)))}
          </span>
          <span>
            {order.status === 'paid' && order.isOutOfStock
              ? ORDER_OUT_OF_STOCK_TEXT
              : ORDER_STATUS_TEXT[order.status]}
          </span>
          <span>{ORDERS_TEXT.total(formatPrice(order.totalBani))}</span>
        </li>
      ))}
    </ul>
  )
}
