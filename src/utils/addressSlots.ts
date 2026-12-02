import { ADDRESS_SLOTS } from '../constants'
import type { AddressSlot, SavedAddress } from '../types'

/** Whether a Firestore id is one of the address slots the rules allow. */
export const isAddressSlot = (id: string): id is AddressSlot =>
  (ADDRESS_SLOTS as readonly string[]).includes(id)

/** The first slot none of `saved` uses, or null when all are taken. */
export function freeAddressSlot(saved: readonly SavedAddress[]): AddressSlot | null {
  const used = new Set(saved.map((address) => address.id))
  return ADDRESS_SLOTS.find((slot) => !used.has(slot)) ?? null
}
