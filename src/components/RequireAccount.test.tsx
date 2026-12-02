import { act, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import type { AccountUser } from '../types'
import { RequireAccount } from './RequireAccount'

// The app's account store loads services/ on demand; this fake stands in for Firebase Auth.
// Like Firebase, it reports the current shopper as soon as it is watched, then every change.
const auth = vi.hoisted(() => {
  const state = {
    user: null as AccountUser | null,
    listener: null as ((u: AccountUser | null) => void) | null,
  }
  return {
    state,
    report(user: AccountUser | null) {
      state.user = user
      state.listener?.(user)
    },
  }
})
vi.mock('../services', () => ({
  watchAccount: vi.fn((onChange: (user: AccountUser | null) => void) => {
    auth.state.listener = onChange
    onChange(auth.state.user)
    return () => undefined
  }),
}))

const ANA: AccountUser = { name: 'Ana', email: 'ana@exemplu.ro' }

function renderAt(path: string) {
  return renderWithRouter(
    [
      {
        element: <RequireAccount />,
        children: [{ path: '/comanda', element: <h1>Finalizează comanda</h1> }],
      },
      { path: '/cont', element: <h1>Contul meu</h1> },
    ],
    path,
  )
}

describe('RequireAccount', () => {
  beforeEach(() => {
    act(() => auth.report(null))
  })

  it('sends a signed-out shopper to sign in, remembering the whole address to come back to', async () => {
    const { router } = renderAt('/comanda?pas=2#adresa')

    expect(await screen.findByRole('heading', { name: 'Contul meu' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/cont')
    expect(new URLSearchParams(router.state.location.search).get('inapoi')).toBe(
      '/comanda?pas=2#adresa',
    )
    // Replaced, not pushed: Back must not land on the page that bounces again.
    expect(router.state.historyAction).toBe('REPLACE')
  })

  it('shows the page to a signed-in shopper', async () => {
    act(() => auth.report(ANA))
    renderAt('/comanda')

    expect(await screen.findByRole('heading', { name: 'Finalizează comanda' })).toBeInTheDocument()
  })

  it('leaves the page as soon as the shopper signs out (from another tab, say)', async () => {
    act(() => auth.report(ANA))
    const { router } = renderAt('/comanda')
    await screen.findByRole('heading', { name: 'Finalizează comanda' })

    act(() => auth.report(null))

    expect(await screen.findByRole('heading', { name: 'Contul meu' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?inapoi=%2Fcomanda')
  })
})
