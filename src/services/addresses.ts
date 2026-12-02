import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore/lite'
import { ADDRESSES_COLLECTION, ADDRESSES_LIST_LIMIT, USERS_COLLECTION } from '../constants'
import { addressSchema } from '../schemas'
import { isAddressSlot } from '../utils'
import type { AddressInput, AddressSlot, SavedAddress } from '../types'
import { getDb } from './firebase'
import { parseEach, requireAccountId } from './parseDocs'

// The shopper's saved delivery addresses (5.5), users/{uid}/addresses/{slot}. A slot is one of
// ADDRESS_SLOTS, so the rules cap the count; every field is checked by the rules on each write and
// by addressSchema on each read.

const addresses = () =>
  collection(getDb(), USERS_COLLECTION, requireAccountId(), ADDRESSES_COLLECTION)

/** Only the fields the rules accept, whatever else the object carries. */
const fieldsOf = ({ name, phone, street, city, county, postalCode }: AddressInput) => ({
  name,
  phone,
  street,
  city,
  county,
  postalCode,
})

/** The signed-in shopper's saved addresses, in slot order. */
export async function fetchSavedAddresses(): Promise<SavedAddress[]> {
  const snapshot = await getDocs(query(addresses(), limit(ADDRESSES_LIST_LIMIT)))
  return parseEach('address', snapshot.docs, addressSchema)
    .flatMap(({ id, ...address }) => (isAddressSlot(id) ? [{ ...address, id }] : []))
    .toSorted((a, b) => a.id.localeCompare(b.id))
}

/** Saves a new address in `slot`; the creation time is the server's (the rules require it). */
export async function addAddress(slot: AddressSlot, address: AddressInput): Promise<void> {
  await setDoc(doc(addresses(), slot), { ...fieldsOf(address), createdAt: serverTimestamp() })
}

/** Replaces the fields of the address in `slot`; its creation time stays. */
export async function updateAddress(slot: AddressSlot, address: AddressInput): Promise<void> {
  await updateDoc(doc(addresses(), slot), fieldsOf(address))
}

export async function deleteAddress(slot: AddressSlot): Promise<void> {
  await deleteDoc(doc(addresses(), slot))
}
