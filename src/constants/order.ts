// Orders: written only by server code (F6, Admin SDK); a shopper reads their own.

/** How many times a buyer tried to pay lately; no rule opens it, so only the server reads it. */
export const ORDER_LIMITS_COLLECTION = 'orderLimits'
/** Every order is paid in lei, as Stripe writes it. */
export const CURRENCY = 'ron'
export const ORDERS_COLLECTION = 'orders'
/** The orders history reads at most this many (the rules cap any list at 100). */
export const ORDERS_LIST_LIMIT = 50
/** By card, on Stripe's page, or in cash to the courier. */
export const PAYMENT_METHODS = ['card', 'cash'] as const
/** `placed`: to be paid in cash on delivery, so it waits for no payment and is never `paid`. */
export const ORDER_STATUSES = [
  'pending',
  'placed',
  'paid',
  'shipped',
  'delivered',
  'expired',
] as const
/** Why the server refuses an order; the page has a Romanian message for each (CHECKOUT_ERROR_TEXT). */
export const ORDER_ERROR_CODES = [
  'invalid-request',
  'too-large',
  'signed-out',
  'forbidden-origin',
  'unknown-address',
  'unknown-product',
  'insufficient-stock',
  'order-closed',
  'already-paid',
  'too-many-orders',
] as const
/** An order's id, as the server makes it (server/order/placeOrder.ts). */
export const ORDER_ID_PATTERN = /^[0-9a-f]{40}$/
/** After paying, Stripe tells our server first: the page asks again this often, this many times. */
export const PAYMENT_CHECK_DELAY_MS = 3000
export const PAYMENT_CHECKS = 10
/** The cash order being placed in this tab, until its answer is shown. */
export const CASH_ATTEMPT_STORAGE_KEY = 'obcina.cash-attempt.v1'
/** The orders whose cart was already emptied on this device, newest first. */
export const EMPTIED_ORDERS_STORAGE_KEY = 'obcina.emptied-orders.v1'
export const EMPTIED_ORDERS_KEPT = 20
/** An order older than this never empties the cart: its page was only opened again. */
export const EMPTY_CART_WITHIN_MS = 2 * 60 * 60 * 1000
