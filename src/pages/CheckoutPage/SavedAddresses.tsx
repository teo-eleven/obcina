import { useRef, useState } from 'react'
import { FormError, LoadError } from '../../components'
import { ADDRESS_SLOTS, ADDRESS_TEXT, CHECKOUT_TEXT, PRIMARY_BUTTON } from '../../constants'
import type { AddressInput, AddressSlot } from '../../types'
import { AddressCard } from './AddressCard'
import { AddressForm } from './AddressForm'
import type { AddressBook } from './useAddressBook'

type Mode =
  | { readonly kind: 'list' }
  | { readonly kind: 'add' }
  | { readonly kind: 'edit'; readonly slot: AddressSlot }

interface SavedAddressesProps {
  readonly book: AddressBook
  readonly chosen: AddressSlot | null
  readonly onChoose: (slot: AddressSlot) => void
  /** Told when an address form opens or closes. */
  readonly onFormToggle: (isOpen: boolean) => void
}

const LIST: Mode = { kind: 'list' }

/**
 * The signed-in shopper's saved addresses (only theirs, by the rules): choose, add, change,
 * remove. After
 * each action focus returns to the top of this section and a status line says what happened.
 */
export function SavedAddresses({ book, chosen, onChoose, onFormToggle }: SavedAddressesProps) {
  const { remote, addresses, add, update, remove } = book
  const [mode, setMode] = useState<Mode>(LIST)
  const [status, setStatus] = useState('')
  const [removeError, setRemoveError] = useState<string | null>(null)
  const [busySlot, setBusySlot] = useState<AddressSlot | null>(null)
  const region = useRef<HTMLDivElement>(null)

  function show(next: Mode) {
    setMode(next)
    onFormToggle(next.kind !== 'list')
  }

  function done(message: string) {
    show(LIST)
    setStatus(message)
    region.current?.focus()
  }

  function open(next: Mode) {
    setStatus('')
    setRemoveError(null)
    show(next)
  }

  async function removeAt(slot: AddressSlot) {
    open(LIST)
    setBusySlot(slot)
    try {
      await remove(slot)
      // The page falls back to the first address left: said, not only shown.
      const next = slot === chosen && addresses?.find(({ id }) => id !== slot)
      done(next ? ADDRESS_TEXT.removedChosen(`${next.name}, ${next.street}`) : ADDRESS_TEXT.removed)
    } catch {
      setRemoveError(ADDRESS_TEXT.removeError)
    } finally {
      setBusySlot(null)
    }
  }

  if (remote.status === 'loading') {
    return <output className="text-lemn-600 block">{CHECKOUT_TEXT.addressesLoading}</output>
  }
  if (remote.status === 'error' || !addresses) {
    const retry = remote.status === 'error' ? remote.retry : () => undefined
    return (
      <div ref={region} tabIndex={-1} className="outline-none">
        <LoadError
          message={CHECKOUT_TEXT.addressesError}
          onRetry={() => {
            retry()
            region.current?.focus()
          }}
        />
      </div>
    )
  }

  const save = async (address: AddressInput) => {
    if (mode.kind === 'edit') await update(mode.slot, address)
    else onChoose(await add(address))
    done(ADDRESS_TEXT.saved)
  }
  const hasRoom = addresses.length < ADDRESS_SLOTS.length

  return (
    <div ref={region} tabIndex={-1} className="flex flex-col gap-4 outline-none">
      {addresses.length === 0 && mode.kind !== 'add' && <p>{CHECKOUT_TEXT.noAddresses}</p>}
      {addresses.length > 0 && (
        <div role="radiogroup" aria-label={CHECKOUT_TEXT.addressHeading}>
          <ul aria-label={CHECKOUT_TEXT.addressesList} className="flex flex-col gap-3">
            {addresses.map((address) => (
              <li key={address.id}>
                {mode.kind === 'edit' && mode.slot === address.id ? (
                  <AddressForm
                    heading={ADDRESS_TEXT.editHeading}
                    initial={address}
                    onSave={save}
                    onCancel={() => done('')}
                  />
                ) : (
                  <AddressCard
                    address={address}
                    isChosen={chosen === address.id}
                    onChoose={() => onChoose(address.id)}
                    isBusy={busySlot === address.id || mode.kind !== 'list'}
                    onEdit={() => open({ kind: 'edit', slot: address.id })}
                    onRemove={() => void removeAt(address.id)}
                  />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <FormError message={removeError} />
      {mode.kind === 'add' && (
        <AddressForm heading={ADDRESS_TEXT.addHeading} onSave={save} onCancel={() => done('')} />
      )}
      {mode.kind !== 'add' && hasRoom && (
        <button
          type="button"
          onClick={() => open({ kind: 'add' })}
          className={`${PRIMARY_BUTTON} self-start`}
        >
          {ADDRESS_TEXT.add}
        </button>
      )}
      {!hasRoom && <p>{ADDRESS_TEXT.full}</p>}
      <output className="block empty:hidden">{status}</output>
    </div>
  )
}
