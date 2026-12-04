import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormError, FormField, FormSelect } from '../../components'
import {
  ADDRESS_TEXT,
  COUNTIES,
  DISABLED_BUTTON,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from '../../constants'
import { addressSchema } from '../../schemas'
import type { AddressFormValues, AddressInput } from '../../types'

interface AddressFormProps {
  readonly heading: string
  /** The address being changed; an empty form for a new one. */
  readonly initial?: AddressInput
  /** Saves the address; a rejection shows the save error and keeps what was typed. */
  readonly onSave: (address: AddressInput) => Promise<void>
  readonly onCancel: () => void
}

const EMPTY: AddressFormValues = {
  name: '',
  phone: '',
  street: '',
  city: '',
  county: '',
  postalCode: '',
}

/** A new or changed delivery address, checked field by field in Romanian before it is sent. */
export function AddressForm({ heading, initial, onSave, onCancel }: AddressFormProps) {
  const headingId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [error, setError] = useState<string | null>(null)
  // The button that opened the form is gone: keyboard and screen-reader focus moves to the form.
  useEffect(() => headingRef.current?.focus(), [])
  const { register, handleSubmit, formState } = useForm<AddressFormValues, unknown, AddressInput>({
    resolver: zodResolver(addressSchema),
    mode: 'onTouched',
    defaultValues: initial ?? EMPTY,
  })
  const { errors, isSubmitting } = formState

  async function save(address: AddressInput) {
    setError(null)
    try {
      await onSave(address)
    } catch {
      setError(ADDRESS_TEXT.saveError)
    }
  }

  return (
    <form
      noValidate
      aria-labelledby={headingId}
      onSubmit={handleSubmit(save)}
      className="border-in-100 flex flex-col gap-4 rounded-md border p-4"
    >
      <h3
        ref={headingRef}
        id={headingId}
        tabIndex={-1}
        className="text-lg font-semibold outline-none"
      >
        {heading}
      </h3>
      <FormField
        label={ADDRESS_TEXT.name}
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormField
        label={ADDRESS_TEXT.phone}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        hint={ADDRESS_TEXT.phoneHint}
        error={errors.phone?.message}
        {...register('phone')}
      />
      <FormField
        label={ADDRESS_TEXT.street}
        autoComplete="street-address"
        hint={ADDRESS_TEXT.streetHint}
        error={errors.street?.message}
        {...register('street')}
      />
      <FormField
        label={ADDRESS_TEXT.city}
        autoComplete="address-level2"
        error={errors.city?.message}
        {...register('city')}
      />
      <FormSelect
        label={ADDRESS_TEXT.county}
        placeholder={ADDRESS_TEXT.countyPlaceholder}
        options={COUNTIES}
        autoComplete="address-level1"
        error={errors.county?.message}
        {...register('county')}
      />
      <FormField
        label={ADDRESS_TEXT.postalCode}
        inputMode="numeric"
        autoComplete="postal-code"
        error={errors.postalCode?.message}
        {...register('postalCode')}
      />
      <FormError message={error} />
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className={`${PRIMARY_BUTTON} ${DISABLED_BUTTON}`}
        >
          {isSubmitting ? ADDRESS_TEXT.saving : ADDRESS_TEXT.save}
        </button>
        <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
          {ADDRESS_TEXT.cancel}
        </button>
      </div>
    </form>
  )
}
