import { CHECKOUT_TEXT } from '../../constants'
import type { Cart, Product } from '../../types'
import { formatPrice } from '../../utils'

interface OrderLinesProps {
  readonly cart: Cart
  readonly products: readonly Product[]
}

/** The products being bought, read-only: name, quantity and what each line costs. */
export function OrderLines({ cart, products }: OrderLinesProps) {
  return (
    <ul aria-label={CHECKOUT_TEXT.linesList} className="divide-in-100 divide-y">
      {cart.flatMap(({ productId, quantity }) => {
        const product = products.find(({ slug }) => slug === productId)
        if (!product) return []
        return [
          <li key={productId} className="flex justify-between gap-4 py-3">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              {product.name}{' '}
              <span className="text-lemn-600 whitespace-nowrap">
                {CHECKOUT_TEXT.quantity(quantity)}
              </span>
            </span>
            <span className="whitespace-nowrap">{formatPrice(product.priceBani * quantity)}</span>
          </li>,
        ]
      })}
    </ul>
  )
}
