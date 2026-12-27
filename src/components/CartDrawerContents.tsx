import { CART_TEXT } from '../constants'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { hasUnreadLines, useCart, useCartProducts } from '../hooks'
import type { Cart, Product } from '../types'
import { cartSubtotal, reconcileCart } from '../utils'
import { CartDrawerLine } from './CartDrawerLine'
import { CartTotals } from './CartTotals'
import { FreeShippingProgress } from './FreeShippingProgress'
import { LoadError } from './LoadError'

interface CartDrawerContentsProps {
  readonly cart: Cart
  readonly onRemoved: (name: string) => void
  readonly onNavigate: () => void
}

const UNAVAILABLE = CART_TEXT.unavailableProduct

/**
 * The lines of a non-empty cart with their prices. The catalogue is read for the products in the
 * cart, and read again only when a product appears that wasn't read yet: removing a line updates
 * the list at once, without a new request.
 */
export function CartDrawerContents({ cart, onRemoved, onNavigate }: CartDrawerContentsProps) {
  const { removeItem } = useCart()
  const state = useCartProducts(cart)
  const region = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  // The line whose "Scoate" gets focus once a removal re-renders the list (its button is gone).
  const focusNext = useRef<string | null>(null)

  useEffect(() => {
    const target = focusNext.current
    focusNext.current = null
    if (target) list.current?.querySelector<HTMLElement>(`[data-remove-for="${target}"]`)?.focus()
  }, [cart])

  function remove(productId: string, name: string) {
    const index = cart.findIndex((line) => line.productId === productId)
    focusNext.current = (cart[index + 1] ?? cart[index - 1])?.productId ?? null
    removeItem(productId)
    onRemoved(name)
  }

  if (state.status === 'loading') {
    return <output className="text-lemn-600 mt-8 block">{CART_TEXT.loading}</output>
  }
  if (state.status === 'error') {
    return (
      <div ref={region} tabIndex={-1} className="mt-8 outline-none">
        <LoadError
          message={CART_TEXT.loadError}
          onRetry={() => {
            state.retry()
            region.current?.focus()
          }}
        />
      </div>
    )
  }

  const bySlug = new Map<string, Product>(state.data.map((product) => [product.slug, product]))
  // A product added elsewhere is still being read: its price isn't known, so neither is the total.
  const isUpdating = hasUnreadLines(cart, state)
  // Lines whose product left the catalogue are shown, and count 0 here (the /cos page removes them).
  const subtotal = cartSubtotal(cart, (productId) => bySlug.get(productId)?.priceBani ?? 0)
  // Never promise free delivery for more than the stock: /cos corrects the cart, this list doesn't.
  const isPayable = reconcileCart(cart, state.data).changes.length === 0

  return (
    <div className="mt-6 flex flex-1 flex-col">
      <ul
        ref={list}
        aria-label={CART_TEXT.linesList}
        aria-busy={isUpdating || undefined}
        className="divide-in-100 divide-y"
      >
        {cart.flatMap((line) => {
          const product = bySlug.get(line.productId)
          // Not read yet (a product just added elsewhere): it appears once read, never as missing.
          if (!product && state.isRefreshing) return []
          return [
            <li key={line.productId} className="py-4">
              <CartDrawerLine
                productId={line.productId}
                product={product}
                quantity={line.quantity}
                onRemove={() => remove(line.productId, product?.name ?? UNAVAILABLE)}
                onNavigate={onNavigate}
              />
            </li>,
          ]
        })}
      </ul>
      {isUpdating ? (
        <output className="border-in-100 text-lemn-600 mt-6 block border-t pt-4">
          {CART_TEXT.updatingTotals}
        </output>
      ) : (
        <>
          {isPayable && <FreeShippingProgress subtotal={subtotal} className="mt-6" />}
          <CartTotals subtotal={subtotal} className="border-in-100 mt-6 border-t pt-4" />
        </>
      )}
      <Link
        to="/cos"
        onClick={onNavigate}
        className="bg-brad-700 text-crema-50 hover:bg-afina-700 mt-6 rounded-full px-6 py-3 text-center font-semibold transition"
      >
        {CART_TEXT.seeCart}
      </Link>
    </div>
  )
}
