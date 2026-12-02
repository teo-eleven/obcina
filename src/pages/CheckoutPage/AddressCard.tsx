import { ADDRESS_TEXT, SECONDARY_BUTTON } from '../../constants'
import type { SavedAddress } from '../../types'

interface AddressCardProps {
  readonly address: SavedAddress
  /** While true (a delete on its way, or a form open), its buttons wait. */
  readonly isBusy: boolean
  readonly onEdit: () => void
  readonly onRemove: () => void
}

/** One saved address, as the courier would read it, with the ways to change or remove it. */
export function AddressCard({ address, isBusy, onEdit, onRemove }: AddressCardProps) {
  return (
    <div className="border-in-100 flex flex-col gap-3 rounded-md border p-4 [overflow-wrap:anywhere]">
      <div>
        <p className="font-semibold">{address.name}</p>
        <p>{address.street}</p>
        <p>{`${address.city}, ${address.county}, ${address.postalCode}`}</p>
        <p>{ADDRESS_TEXT.phoneLine(address.phone)}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isBusy}
          onClick={onEdit}
          aria-label={ADDRESS_TEXT.editLabel(address.name)}
          className={SECONDARY_BUTTON}
        >
          {ADDRESS_TEXT.edit}
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={onRemove}
          aria-label={ADDRESS_TEXT.removeLabel(address.name)}
          className={SECONDARY_BUTTON}
        >
          {ADDRESS_TEXT.remove}
        </button>
      </div>
    </div>
  )
}
