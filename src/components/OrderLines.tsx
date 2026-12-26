import { CHECKOUT_TEXT } from '../constants'
import type { OrderLine } from '../types'
import { formatPrice } from '../utils'

/** The products of an order, read-only: name, quantity and what each line costs. */
export function OrderLines({ lines }: { readonly lines: readonly OrderLine[] }) {
  return (
    <ul aria-label={CHECKOUT_TEXT.linesList} className="divide-in-100 divide-y">
      {lines.map(({ productId, name, priceBani, quantity }) => (
        <li key={productId} className="flex justify-between gap-4 py-3">
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {name}{' '}
            <span className="text-lemn-600 whitespace-nowrap">
              {CHECKOUT_TEXT.quantity(quantity)}
            </span>
          </span>
          <span className="whitespace-nowrap">{formatPrice(priceBani * quantity)}</span>
        </li>
      ))}
    </ul>
  )
}
