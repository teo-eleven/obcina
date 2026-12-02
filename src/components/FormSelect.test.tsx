import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FormSelect } from './FormSelect'

describe('FormSelect', () => {
  it('starts on its placeholder and lets the shopper pick an option', async () => {
    render(<FormSelect label="Județ" placeholder="Alege județul" options={['Iași', 'Suceava']} />)
    const select = screen.getByLabelText('Județ')
    expect(select).toHaveValue('')

    await userEvent.selectOptions(select, 'Suceava')

    expect(select).toHaveValue('Suceava')
  })

  it('ties its error to the select', () => {
    render(
      <FormSelect label="Județ" placeholder="Alege" options={['Iași']} error="Alege județul." />,
    )

    expect(screen.getByLabelText('Județ')).toBeInvalid()
    expect(screen.getByLabelText('Județ')).toHaveAccessibleDescription('Alege județul.')
  })
})
