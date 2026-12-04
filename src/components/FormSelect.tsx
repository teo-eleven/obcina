import { useId, type Ref, type SelectHTMLAttributes } from 'react'

interface FormSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly label: string
  readonly options: readonly string[]
  /** The first, empty choice, shown until one is picked. */
  readonly placeholder: string
  /** The field's problem, shown under it and read with it; none when the value is fine. */
  readonly error?: string
  /** React Hook Form's `register` passes a ref to focus the first wrong field on submit. */
  readonly ref?: Ref<HTMLSelectElement>
}

/** A labelled native select (FormField's twin): its error is tied to it for screen readers. */
export function FormSelect({
  label,
  options,
  placeholder,
  error,
  className = '',
  ref,
  ...select
}: FormSelectProps) {
  const id = useId()
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <select
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className="border-lemn-600 bg-crema-50 focus:border-brad-700 aria-invalid:border-afina-500 min-h-11 w-full rounded-md border px-3 py-2"
        {...select}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="text-afina-700 text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  )
}
