import type { OrderErrorCode } from '../../src/types'

const STATUS: Record<OrderErrorCode, number> = {
  'invalid-request': 400,
  'too-large': 413,
  'signed-out': 401,
  'forbidden-origin': 403,
  // The request is well formed; the shop has changed since the page was opened.
  'unknown-address': 409,
  'unknown-product': 409,
  'insufficient-stock': 409,
  'order-closed': 409,
  'already-paid': 409,
  'too-many-orders': 429,
}

/**
 * An order refused because of what was asked, not because the server failed. The ids are
 * for the answer to the buyer only: they come from the request, so logs get the code alone (which is
 * all the message holds).
 */
export class OrderError extends Error {
  readonly code: OrderErrorCode
  readonly status: number
  readonly productIds: readonly string[]

  constructor(code: OrderErrorCode, productIds: readonly string[] = []) {
    super(`Order refused: ${code}`)
    this.name = 'OrderError'
    this.code = code
    this.status = STATUS[code]
    this.productIds = productIds
  }
}
