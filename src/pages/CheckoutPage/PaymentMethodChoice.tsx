import { CHECKOUT_TEXT, PAYMENT_METHOD_TEXT, PAYMENT_METHODS } from '../../constants'
import type { PaymentMethod } from '../../types'

interface PaymentMethodChoiceProps {
  readonly chosen: PaymentMethod
  readonly onChoose: (method: PaymentMethod) => void
  /** While an order is on its way, how it is paid can't change any more. */
  readonly isBusy: boolean
}

/** How the order is paid: by card now, or in cash to the courier. */
export function PaymentMethodChoice({ chosen, onChoose, isBusy }: PaymentMethodChoiceProps) {
  return (
    <fieldset disabled={isBusy} className="border-in-100 rounded-md border p-4">
      <legend className="px-1 font-semibold">{CHECKOUT_TEXT.paymentHeading}</legend>
      {PAYMENT_METHODS.map((method) => (
        <label key={method} className="flex min-h-11 cursor-pointer items-center gap-3">
          <input
            type="radio"
            name="plata"
            checked={chosen === method}
            onChange={() => onChoose(method)}
            className="accent-brad-700 size-5"
          />
          {PAYMENT_METHOD_TEXT[method]}
        </label>
      ))}
    </fieldset>
  )
}
