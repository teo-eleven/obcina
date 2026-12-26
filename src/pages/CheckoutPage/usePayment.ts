import { useEffect, useRef, useState } from 'react'
import { goToPayment, startCheckout } from '../../services'
import type { CheckoutErrorCode, CheckoutFailure, OrderRequest } from '../../types'
import { toCheckoutFailure } from '../../utils'

// After these a retry needs a new order: Stripe repeats a failed answer for the same request, and a
// closed order can't be reopened. After a lost connection the same id finds the order already placed.
const NEEDS_NEW_REQUEST: ReadonlySet<CheckoutErrorCode> = new Set(['server-error', 'order-closed'])

type OrderContents = Omit<OrderRequest, 'requestId'>

/**
 * Starts the payment of `order`, one request at a time, and says why when it couldn't. An answer
 * that comes after the order changed or the page was left is dropped: the browser must never jump
 * to a payment the buyer no longer asked for.
 */
export function usePayment(order: OrderContents | null) {
  const [isPaying, setIsPaying] = useState(false)
  const [failure, setFailure] = useState<CheckoutFailure | null>(null)
  // The request on its way, if any. A ref: the second press of a double click already sees it.
  const current = useRef<symbol | null>(null)
  const requestId = useRef<string | null>(null)

  function settle(next: CheckoutFailure | null) {
    current.current = null
    setIsPaying(false)
    setFailure(next)
  }

  // "Back" from Stripe can bring this page back exactly as it was left: waiting.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) settle(null)
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [])

  const contents = JSON.stringify(order)
  useEffect(() => () => settle(null), [contents])

  async function pay(): Promise<void> {
    if (current.current || !order) return
    const attempt = Symbol('payment')
    current.current = attempt
    setIsPaying(true)
    setFailure(null)
    requestId.current ??= crypto.randomUUID()
    try {
      // Stays busy on success: the browser is on its way to Stripe.
      const url = await startCheckout({ ...order, requestId: requestId.current })
      if (current.current === attempt) goToPayment(url)
    } catch (error) {
      if (current.current !== attempt) return
      const next = toCheckoutFailure(error)
      if (NEEDS_NEW_REQUEST.has(next.code)) requestId.current = null
      settle(next)
    }
  }

  return { isPaying, failure, pay }
}
