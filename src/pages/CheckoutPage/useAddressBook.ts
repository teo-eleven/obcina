import { useState } from 'react'
import { useRemoteData } from '../../hooks'
import { addAddress, deleteAddress, fetchSavedAddresses, updateAddress } from '../../services'
import type { AddressInput, AddressSlot, SavedAddress } from '../../types'
import { freeAddressSlot } from '../../utils'

const bySlot = (list: readonly SavedAddress[]) => list.toSorted((a, b) => a.id.localeCompare(b.id))

/**
 * The shopper's saved addresses: read once, then kept in step with each change that succeeds
 * (no re-read, so the list never flickers back to "loading"). Each action rejects on failure and
 * leaves the list as it was.
 */
export function useAddressBook() {
  const remote = useRemoteData('saved-addresses', fetchSavedAddresses)
  const [changed, setChanged] = useState<readonly SavedAddress[] | null>(null)
  const loaded = remote.status === 'ready' ? remote.data : null
  const addresses = changed ?? loaded

  const apply = (change: (list: readonly SavedAddress[]) => readonly SavedAddress[]) =>
    setChanged((previous) => bySlot(change(previous ?? loaded ?? [])))

  async function addIn(list: readonly SavedAddress[], address: AddressInput): Promise<AddressSlot> {
    const slot = freeAddressSlot(list)
    if (!slot) throw new Error('Every address slot is taken.')
    await addAddress(slot, address)
    apply((current) => [...current, { ...address, id: slot }])
    return slot
  }

  /**
   * Adds in the first free slot. If another tab took that slot meanwhile, the rules refuse the
   * write: the list is read again and the next free slot is tried once.
   * Gives the slot the address went into.
   */
  async function add(address: AddressInput): Promise<AddressSlot> {
    try {
      return await addIn(addresses ?? [], address)
    } catch {
      const fresh = await fetchSavedAddresses()
      setChanged(fresh)
      return addIn(fresh, address)
    }
  }

  async function update(slot: AddressSlot, address: AddressInput): Promise<void> {
    await updateAddress(slot, address)
    apply((list) => list.map((saved) => (saved.id === slot ? { ...address, id: slot } : saved)))
  }

  async function remove(slot: AddressSlot): Promise<void> {
    await deleteAddress(slot)
    apply((list) => list.filter((saved) => saved.id !== slot))
  }

  return { remote, addresses, add, update, remove }
}

export type AddressBook = ReturnType<typeof useAddressBook>
