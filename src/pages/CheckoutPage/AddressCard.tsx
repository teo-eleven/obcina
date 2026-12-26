import { ADDRESS_TEXT, CHECKOUT_TEXT, SECONDARY_BUTTON } from '../../constants'
import type { SavedAddress } from '../../types'

interface AddressCardProps {
  readonly address: SavedAddress
  /** The order goes here. */
  readonly isChosen: boolean
  readonly onChoose: () => void
  /** While true (a delete on its way, or a form open), its buttons wait. */
  readonly isBusy: boolean
  readonly onEdit: () => void
  readonly onRemove: () => void
}

/** One saved address, as the courier would read it, with the ways to choose, change or remove it. */
export function AddressCard({
  address,
  isChosen,
  onChoose,
  isBusy,
  onEdit,
  onRemove,
}: AddressCardProps) {
  return (
    <div className="border-in-100 flex flex-col gap-3 rounded-md border p-4 [overflow-wrap:anywhere]">
      <div>
        <p className="font-semibold">{address.name}</p>
        <p>{address.street}</p>
        <p>{`${address.city}, ${address.county}, ${address.postalCode}`}</p>
        <p>{ADDRESS_TEXT.phoneLine(address.phone)}</p>
      </div>
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="radio"
          name="adresa"
          checked={isChosen}
          onChange={onChoose}
          className="accent-brad-700 size-5"
        />
        <span>
          {CHECKOUT_TEXT.deliverHere}
          <span className="sr-only">: {`${address.name}, ${address.street}`}</span>
        </span>
      </label>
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
