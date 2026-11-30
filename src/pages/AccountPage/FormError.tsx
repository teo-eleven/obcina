interface FormErrorProps {
  readonly message: string | null
}

/** Why the form could not be sent. Always in the page, so screen readers announce a new message. */
export function FormError({ message }: FormErrorProps) {
  return (
    <p role="alert" className="text-afina-700 font-semibold empty:hidden">
      {message}
    </p>
  )
}
