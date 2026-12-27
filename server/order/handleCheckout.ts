import { ConfigError } from '../ConfigError'
import { answer } from '../http/answer'
import { logFailure } from '../http/logFailure'
import { siteOrigin } from '../http/siteOrigin'
import { OrderError } from './OrderError'
import type { Buyer, PlacedOrder } from './placeOrder'
import type { OrderRequest } from '../../src/types'
import { readOrderRequest } from './readOrderRequest'

interface Account {
  readonly uid: string
  readonly email?: string | undefined
}

/** The outside world: Firebase and Stripe in production, fakes in tests. */
export interface CheckoutDeps {
  readonly env: Readonly<Record<string, string | undefined>>
  readonly verifyToken: (token: string) => Promise<Account>
  readonly place: (buyer: Buyer, request: OrderRequest) => Promise<PlacedOrder>
  readonly paymentUrl: (order: PlacedOrder) => Promise<string>
  /** Closes an order whose payment page couldn't be opened. */
  readonly close: (orderId: string) => Promise<void>
}

async function accountOf(request: Request, verify: CheckoutDeps['verifyToken']): Promise<Account> {
  const token = /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1]
  if (!token) throw new OrderError('signed-out')
  try {
    return await verify(token)
  } catch (error) {
    // Our own broken setting must not look like the buyer's expired session.
    if (error instanceof ConfigError) throw error
    throw new OrderError('signed-out')
  }
}

/**
 * The order's Stripe page. Without one nobody can pay the order and Stripe will never report it
 * expired, so it is closed here. If Stripe did open the page and only its answer was lost, a payment
 * still counts: markOrderPaid takes closed orders too.
 */
async function openOrClose(order: PlacedOrder, deps: CheckoutDeps): Promise<string> {
  try {
    return await deps.paymentUrl(order)
  } catch (error) {
    await deps.close(order.id).catch((failure: unknown) => logFailure('Closing an order', failure))
    throw error
  }
}

/**
 * `POST /api/checkout`: saves the signed-in buyer's order and answers with its Stripe page, or with
 * its id when it is paid in cash on delivery.
 */
export async function handleCheckout(request: Request, deps: CheckoutDeps): Promise<Response> {
  try {
    const origin = siteOrigin(request, deps.env)
    const { uid, email } = await accountOf(request, deps.verifyToken)
    const buyer = { uid, email: email ?? null, origin }
    const asked = await readOrderRequest(request)
    const order = await deps.place(buyer, asked)
    if (asked.payment === 'cash') return answer({ orderId: order.id }, 200)
    return answer({ url: await openOrClose(order, deps) }, 200)
  } catch (error) {
    if (error instanceof OrderError) {
      return answer({ error: error.code, productIds: error.productIds }, error.status)
    }
    logFailure('Checkout', error)
    return answer({ error: 'server-error', productIds: [] }, 500)
  }
}
