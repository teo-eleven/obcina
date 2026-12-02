import type { z } from 'zod/mini'
import type { orderSchema, savedAddressSchema } from '../schemas'

// From the schemas, so the types and the runtime checks can never drift apart. Each record keeps
// its Firestore id, which the list uses as its key.
export type SavedAddress = z.infer<typeof savedAddressSchema> & { readonly id: string }
export type Order = z.infer<typeof orderSchema> & { readonly id: string }
export type OrderStatus = Order['status']
