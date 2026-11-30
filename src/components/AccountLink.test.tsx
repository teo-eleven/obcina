import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { accountStore } from '../stores'
import { AccountLink } from './AccountLink'

describe('AccountLink', () => {
  it('says "Cont" until the shopper is known, then greets them by first name', async () => {
    vi.spyOn(accountStore, 'getSnapshot').mockReturnValue({ status: 'idle' })
    const { rerender } = render(
      <MemoryRouter>
        <AccountLink />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: 'Intră în cont' })
    expect(link).toHaveTextContent('Cont')
    expect(link).toHaveAttribute('href', '/cont')

    vi.mocked(accountStore.getSnapshot).mockReturnValue({
      status: 'signedIn',
      user: { name: 'Ana Maria Pop', email: 'ana@exemplu.ro' },
    })
    await act(async () =>
      rerender(
        <MemoryRouter>
          <AccountLink />
        </MemoryRouter>,
      ),
    )

    expect(screen.getByRole('link', { name: 'Contul meu: Ana' })).toHaveTextContent('Ana')
    vi.restoreAllMocks()
  })
})
