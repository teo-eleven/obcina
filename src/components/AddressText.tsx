import { ADDRESS_TEXT } from '../constants'
import type { AddressInput } from '../types'

/** An address as the courier would read it. */
export function AddressText({ address }: { readonly address: AddressInput }) {
  return (
    <div className="[overflow-wrap:anywhere]">
      <p className="font-semibold">{address.name}</p>
      <p>{address.street}</p>
      <p>{`${address.city}, ${address.county}, ${address.postalCode}`}</p>
      <p>{ADDRESS_TEXT.phoneLine(address.phone)}</p>
    </div>
  )
}
