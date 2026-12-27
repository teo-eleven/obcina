import { ORDER_PLACED_TEXT, SECONDARY_BUTTON } from '../../constants'
import type { OrderStatus } from '../../types'

interface OrderStatusMessageProps {
  readonly status: OrderStatus
  readonly isOutOfStock: boolean
  /** The confirmation is taking long; the page stopped asking by itself. */
  readonly isLate: boolean
  readonly onCheckAgain: () => void
}

type Situation = Omit<OrderStatusMessageProps, 'onCheckAgain'>

function messageFor({ status, isOutOfStock, isLate }: Situation): string {
  if (status === 'expired') return ORDER_PLACED_TEXT.expired
  if (status === 'placed') return ORDER_PLACED_TEXT.placed
  if (status === 'paid' && isOutOfStock) return ORDER_PLACED_TEXT.outOfStock
  if (status !== 'pending') return ORDER_PLACED_TEXT.paid
  return isLate ? ORDER_PLACED_TEXT.late : ORDER_PLACED_TEXT.waiting
}

/** Whether the payment is confirmed. Only the order's own status says so, never this address. */
export function OrderStatusMessage({ onCheckAgain, ...situation }: OrderStatusMessageProps) {
  return (
    <div className="mb-8 flex flex-col items-start gap-4">
      <output className="border-brad-700 bg-in-100 block w-full rounded-md border-l-4 p-4 font-semibold">
        {messageFor(situation)}
      </output>
      {situation.status === 'pending' && situation.isLate && (
        <button type="button" onClick={onCheckAgain} className={SECONDARY_BUTTON}>
          {ORDER_PLACED_TEXT.checkAgain}
        </button>
      )}
    </div>
  )
}
