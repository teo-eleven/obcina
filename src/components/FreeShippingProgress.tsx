import { CAMPAIGN_TEXT, FREE_SHIPPING_THRESHOLD_BANI } from '../constants'
import { formatPrice, missingForFreeShipping } from '../utils'

/** How far the cart is from free delivery; nothing while no product in it can be bought. */
export function FreeShippingProgress({
  subtotal,
  className = '',
}: {
  readonly subtotal: number
  readonly className?: string
}) {
  if (subtotal === 0) return null
  const missing = missingForFreeShipping(subtotal)
  const percent = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD_BANI) * 100)
  return (
    <div className={className}>
      <p aria-live="polite" className="font-semibold">
        {missing === 0 ? CAMPAIGN_TEXT.reached : CAMPAIGN_TEXT.missing(formatPrice(missing))}
      </p>
      {/* The sentence above says the same, so the bar is only for the eye. */}
      <div aria-hidden="true" className="bg-brad-100 mt-2 h-2 overflow-hidden rounded-full">
        <div className="bg-brad-700 h-full rounded-full" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
