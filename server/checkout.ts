import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { adminApp } from './firebaseAdmin'
import { handleCheckout } from './order/handleCheckout'
import { paymentPageParams } from './order/paymentPage'
import { placeOrder } from './order/placeOrder'
import { stripeClient } from './stripe'

export function POST(request: Request): Promise<Response> {
  return handleCheckout(request, {
    env: process.env,
    verifyToken: async (token) => getAuth(adminApp()).verifyIdToken(token),
    place: async (uid, order) => {
      stripeClient() // Without a usable key, fail before an order is saved.
      return placeOrder(getFirestore(adminApp()), uid, order, new Date())
    },
    paymentUrl: async (order, origin, email) => {
      const { url } = await stripeClient().checkout.sessions.create(
        paymentPageParams(order, origin, email),
        { idempotencyKey: order.id },
      )
      if (!url) throw new Error('Stripe gave no payment page')
      return url
    },
  })
}
