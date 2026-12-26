// Orders: written only by server code (F6, Admin SDK); a shopper reads their own.

/** How many times a buyer tried to pay lately; no rule opens it, so only the server reads it. */
export const ORDER_LIMITS_COLLECTION = 'orderLimits'
export const ORDERS_COLLECTION = 'orders'
/** The orders history reads at most this many (the rules cap any list at 100). */
export const ORDERS_LIST_LIMIT = 50
export const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'expired'] as const
