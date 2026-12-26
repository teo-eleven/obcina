import type { z } from 'zod/mini'
import type { ADDRESS_SLOTS } from '../constants'
import type { addressSchema, orderDetailsSchema, orderSchema } from '../schemas'

// From the schemas, so the types and the runtime checks can never drift apart. Each record keeps
// its Firestore id, which the list uses as its key.
/** What the address form produces (the phone already normalised). */
export type AddressInput = z.output<typeof addressSchema>
/** What the address form holds while it is being filled in (no county chosen yet is ''). */
export type AddressFormValues = z.input<typeof addressSchema>
export type AddressSlot = (typeof ADDRESS_SLOTS)[number]
export type SavedAddress = AddressInput & { readonly id: AddressSlot }
export type Order = z.infer<typeof orderSchema> & { readonly id: string }
export type OrderDetails = z.infer<typeof orderDetailsSchema> & { readonly id: string }
export type OrderLine = OrderDetails['lines'][number]
export type OrderStatus = Order['status']
