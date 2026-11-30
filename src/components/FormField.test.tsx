import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FormField } from './FormField'

describe('FormField', () => {
  it('ties the label, hint and error to the input', () => {
    render(
      <FormField
        label="Parolă"
        hint="Cel puțin 8 caractere."
        error="Prea scurtă."
        type="password"
      />,
    )

    const input = screen.getByLabelText('Parolă')
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toBeInvalid()
    expect(input).toHaveAccessibleDescription('Cel puțin 8 caractere. Prea scurtă.')
  })

  it('is valid and undescribed without a hint or error', () => {
    render(<FormField label="Nume" />)

    expect(screen.getByLabelText('Nume')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByLabelText('Nume')).not.toHaveAttribute('aria-describedby')
  })
})
