import { useRef } from 'react'
import { LoadError } from '../../components'
import { CHECKOUT_TEXT } from '../../constants'
import { useRemoteData } from '../../hooks'
import { fetchSavedAddresses } from '../../services'

/** The signed-in shopper's saved addresses, read from Firestore (only theirs, by the rules). */
export function SavedAddresses() {
  const state = useRemoteData('saved-addresses', fetchSavedAddresses)
  const region = useRef<HTMLDivElement>(null)

  if (state.status === 'loading') {
    return <output className="text-lemn-600 block">{CHECKOUT_TEXT.addressesLoading}</output>
  }
  if (state.status === 'error') {
    return (
      <div ref={region} tabIndex={-1} className="outline-none">
        <LoadError
          message={CHECKOUT_TEXT.addressesError}
          onRetry={() => {
            state.retry()
            region.current?.focus()
          }}
        />
      </div>
    )
  }
  if (state.data.length === 0) return <p>{CHECKOUT_TEXT.noAddresses}</p>

  return (
    <ul aria-label={CHECKOUT_TEXT.addressesList} className="flex flex-col gap-3">
      {state.data.map((address) => (
        <li
          key={address.id}
          className="border-in-100 rounded-md border p-4 [overflow-wrap:anywhere]"
        >
          <p className="font-semibold">{address.name}</p>
          <p>{`${address.street}, ${address.city}, ${address.county}`}</p>
        </li>
      ))}
    </ul>
  )
}
