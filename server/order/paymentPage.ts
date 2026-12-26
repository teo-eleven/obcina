import type Stripe from 'stripe'
import { CHECKOUT_TEXT } from '../../src/constants'
import type { PlacedOrder } from './placeOrder'

const CURRENCY = 'ron'
const PAGE_LIFE_SECONDS = 60 * 60

/**
 * The Stripe page for an order. It depends only on the saved order, so a retry sends the same
 * request and Stripe answers with the same page (the order id is the idempotency key).
 */
export function paymentPageParams(
  order: PlacedOrder,
  origin: string,
  email: string | undefined,
): Stripe.Checkout.SessionCreateParams {
  return {
    mode: 'payment',
    locale: 'ro',
    ...(email && { customer_email: email }),
    line_items: order.lines.map(({ name, priceBani, quantity }) => ({
      quantity,
      price_data: { currency: CURRENCY, unit_amount: priceBani, product_data: { name } },
    })),
    shipping_options: [
      {
        shipping_rate_data: {
          type: 'fixed_amount',
          display_name: CHECKOUT_TEXT.delivery,
          fixed_amount: { amount: order.shippingBani, currency: CURRENCY },
        },
      },
    ],
    // The webhook finds the order by this id (PLAN 7.2).
    metadata: { orderId: order.id },
    expires_at: Math.floor(Date.parse(order.createdAt) / 1000) + PAGE_LIFE_SECONDS,
    success_url: `${origin}/comanda/succes?comanda=${order.id}`,
    cancel_url: `${origin}/comanda/anulata`,
  }
}
