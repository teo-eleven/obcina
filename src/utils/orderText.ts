import { ORDER_OUT_OF_STOCK_TEXT, ORDER_STATUS_TEXT } from '../constants'
import type { Order } from '../types'

const ORDER_DATE = new Intl.DateTimeFormat('ro-RO', { dateStyle: 'long' })

/** `1 decembrie 2026`, in the reader's own time zone. */
export const orderDate = (order: Pick<Order, 'createdAt'>): string =>
  ORDER_DATE.format(new Date(order.createdAt))

/** The page that shows an order just placed or paid. */
export const orderPlacedPath = (id: string): string => `/comanda/succes?comanda=${id}`

export function orderStatusText({
  status,
  isOutOfStock,
}: Pick<Order, 'status' | 'isOutOfStock'>): string {
  return status === 'paid' && isOutOfStock ? ORDER_OUT_OF_STOCK_TEXT : ORDER_STATUS_TEXT[status]
}
