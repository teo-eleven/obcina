import { useEffect, useRef, useState } from 'react'
import { goToPayment, startCheckout } from '../../services'
import type { CheckoutErrorCode, CheckoutFailure, OrderRequest } from '../../types'
import { toCheckoutFailure } from '../../utils'

// After these a retry needs a new order: Stripe repeats a failed answer for the same request, and a
// closed order can't be reopened. After a lost connection the same id finds the order already placed.
const NEEDS_NEW_REQUEST: ReadonlySet<CheckoutErrorCode> = new Set(['server-error', 'order-closed'])

/** Starts the payment, one request at a time, and says why when it couldn't. */
export function usePayment() {
  const [isPaying, setIsPaying] = useState(false)
  const [failure, setFailure] = useState<CheckoutFailure | null>(null)
  // Ahead of the state, so the second press of a double click already sees it.
  const isBusy = useRef(false)
  const requestId = useRef<string | null>(null)

  function settle(next: CheckoutFailure | null) {
    isBusy.current = false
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

  async function pay(order: Omit<OrderRequest, 'requestId'>): Promise<void> {
    if (isBusy.current) return
    isBusy.current = true
    setIsPaying(true)
    setFailure(null)
    requestId.current ??= crypto.randomUUID()
    try {
      // Stays busy on success: the browser is on its way to Stripe.
      goToPayment(await startCheckout({ ...order, requestId: requestId.current }))
    } catch (error) {
      const next = toCheckoutFailure(error)
      if (NEEDS_NEW_REQUEST.has(next.code)) requestId.current = null
      settle(next)
    }
  }

  return { isPaying, failure, pay }
}
