import { getFirestore } from 'firebase-admin/firestore'
import { adminApp } from './firebaseAdmin'
import { applyStripeEvent } from './payment/applyStripeEvent'
import { handleWebhook } from './payment/handleWebhook'
import { markOrderPaid } from './payment/markOrderPaid'
import { readStripeEvent } from './payment/stripeEvent'

export function POST(request: Request): Promise<Response> {
  return handleWebhook(request, {
    readEvent: readStripeEvent,
    applyEvent: (event) =>
      applyStripeEvent(event, (payment) =>
        markOrderPaid(getFirestore(adminApp()), payment, new Date()),
      ),
  })
}
