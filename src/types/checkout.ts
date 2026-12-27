import type { ORDER_ERROR_CODES, PAYMENT_METHODS } from '../constants'
import type { AddressSlot } from './accountData'
import type { Cart } from './cart'

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
export type OrderErrorCode = (typeof ORDER_ERROR_CODES)[number]
/** Also what only the browser sees: our server failing, or no answer at all. */
export type CheckoutErrorCode = OrderErrorCode | 'server-error' | 'network'

/** What the checkout page sends: the server looks up everything else. */
export interface OrderRequest {
  /** Made once per checkout, so a retry finds the order already placed. */
  readonly requestId: string
  readonly addressId: AddressSlot
  readonly payment: PaymentMethod
  readonly lines: Cart
}

export interface CheckoutFailure {
  readonly code: CheckoutErrorCode
  /** The cart lines the refusal is about, when it is about some of them. */
  readonly productIds: readonly string[]
}
