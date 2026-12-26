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

/** `POST /api/checkout`: saves the signed-in buyer's order and answers with its Stripe page. */
export async function handleCheckout(request: Request, deps: CheckoutDeps): Promise<Response> {
  try {
    const origin = siteOrigin(request, deps.env)
    const { uid, email } = await accountOf(request, deps.verifyToken)
    const buyer = { uid, email: email ?? null, origin }
    const order = await deps.place(buyer, await readOrderRequest(request))
    return answer({ url: await deps.paymentUrl(order) }, 200)
  } catch (error) {
    if (error instanceof OrderError) {
      return answer({ error: error.code, productIds: error.productIds }, error.status)
    }
    logFailure('Checkout', error)
    return answer({ error: 'server-error', productIds: [] }, 500)
  }
}
