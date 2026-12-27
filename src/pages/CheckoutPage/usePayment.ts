import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { goToPayment, placeCashOrder, startCheckout } from '../../services'
import type { CheckoutErrorCode, CheckoutFailure, OrderRequest } from '../../types'
import { orderPlacedPath, toCheckoutFailure } from '../../utils'
import { cashAttemptId, forgetCashAttempt } from './cashAttempt'

// After these a retry needs a new order: Stripe repeats a failed answer for the same request, and a
// closed order can't be reopened. After a lost connection the same id finds the order already placed.
const NEEDS_NEW_REQUEST: ReadonlySet<CheckoutErrorCode> = new Set(['server-error', 'order-closed'])

type OrderContents = Omit<OrderRequest, 'requestId'>

/**
 * Sends `order`, one request at a time, and says why when it couldn't. By card, an answer that comes
 * after the order changed or the page was left is dropped: the browser must never jump to a payment
 * the buyer no longer asked for. A cash order is placed for good once sent, so a change to the page
 * neither drops its answer nor lets a second one go out.
 */
export function usePayment(order: OrderContents | null) {
  const [isPaying, setIsPaying] = useState(false)
  const [failure, setFailure] = useState<CheckoutFailure | null>(null)
  // The request on its way, if any. A ref: the second press of a double click already sees it.
  const current = useRef<symbol | null>(null)
  const requestId = useRef<string | null>(null)
  const isPlacing = useRef(false)
  const navigate = useNavigate()

  function settle(next: CheckoutFailure | null) {
    current.current = null
    isPlacing.current = false
    setIsPaying(false)
    setFailure(next)
  }

  // "Back" from Stripe can bring this page back exactly as it was left: waiting.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted && !isPlacing.current) settle(null)
    }
    window.addEventListener('pageshow', handlePageShow)
    return () => window.removeEventListener('pageshow', handlePageShow)
  }, [])

  const contents = JSON.stringify(order)
  useEffect(
    () => () => {
      if (!isPlacing.current) settle(null)
    },
    [contents],
  )
  useEffect(
    () => () => {
      current.current = null
    },
    [],
  )

  async function pay(): Promise<void> {
    if (current.current || !order) return
    const attempt = Symbol('payment')
    current.current = attempt
    setIsPaying(true)
    setFailure(null)
    isPlacing.current = order.payment === 'cash'
    try {
      // Stays busy on success: the page is about to be left.
      if (order.payment === 'cash') {
        const id = await placeCashOrder({ ...order, requestId: cashAttemptId() })
        if (current.current !== attempt) return
        forgetCashAttempt()
        await navigate(orderPlacedPath(id))
        return
      }
      requestId.current ??= crypto.randomUUID()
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
