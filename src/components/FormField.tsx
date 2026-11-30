import { useId, type InputHTMLAttributes, type Ref } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string
  /** The field's problem, shown under it and read with it; none when the value is fine. */
  readonly error?: string
  readonly hint?: string
  /** React Hook Form's `register` passes a ref to focus the first wrong field on submit. */
  readonly ref?: Ref<HTMLInputElement>
}

/** A labelled text input with an optional hint and error, both tied to it for screen readers. */
export function FormField({ label, error, hint, className = '', ref, ...input }: FormFieldProps) {
  const id = useId()
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="text-lemn-600 text-sm">
          {hint}
        </p>
      )}
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="border-lemn-600 bg-crema-50 focus:border-brad-700 aria-invalid:border-afina-500 min-h-11 w-full rounded-md border px-3 py-2"
        {...input}
      />
      {error && (
        <p id={errorId} className="text-afina-700 text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  )
}
