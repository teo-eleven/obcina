import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ACCOUNT_FIELD_ERRORS, AUTH_ERROR_TEXT } from '../../constants'
import { renderWithRouter } from '../../test/renderWithRouter'
import type { AccountUser } from '../../types'
import { AccountPage } from './AccountPage'

// The app's account store loads services/ on demand; this fake stands in for Firebase Auth.
const auth = vi.hoisted(() => ({
  report: (_user: AccountUser | null) => undefined as void,
  failNextWatch: true,
}))
vi.mock('../../services', () => ({
  watchAccount: vi.fn((onChange: (user: AccountUser | null) => void) => {
    if (auth.failNextWatch) {
      auth.failNextWatch = false
      throw new Error('Missing VITE_FIREBASE_PROJECT_ID')
    }
    auth.report = onChange
    onChange(null)
    return () => undefined
  }),
  signIn: vi.fn(),
  signUp: vi.fn(),
  signInWithGoogle: vi.fn(),
  signOutAccount: vi.fn(async () => undefined),
}))
const services = await import('../../services')

function renderPage(path = '/cont') {
  const user = userEvent.setup()
  const { router } = renderWithRouter([{ path: '/cont', element: <AccountPage /> }], path)
  return { user, router }
}

const PASSWORD = 'munte-2026'

describe('AccountPage', () => {
  // First on purpose: the app has one account store, and only its first load can fail here.
  it('says when the account cannot be opened, and opens it on retry', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { user } = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Încearcă din nou' }))

    expect(await screen.findByRole('tab', { name: 'Intră' })).toBeInTheDocument()
  })

  beforeEach(() => {
    auth.report(null)
    vi.mocked(services.signIn).mockReset()
    vi.mocked(services.signUp).mockReset()
    vi.mocked(services.signInWithGoogle).mockReset()
  })

  it('opens on the sign-in tab and keeps the chosen tab in the URL', async () => {
    const { user, router } = renderPage()
    expect(screen.getByRole('heading', { level: 1, name: 'Contul meu' })).toBeInTheDocument()
    expect(await screen.findByRole('tab', { name: 'Intră', selected: true })).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Cont nou' }))

    expect(router.state.location.search).toBe('?fila=cont-nou')
    expect(screen.getByLabelText('Confirmă parola')).toBeInTheDocument()
  })

  it('opens the sign-up tab from a link', async () => {
    renderPage('/cont?fila=cont-nou')

    expect(await screen.findByRole('tab', { name: 'Cont nou', selected: true })).toBeInTheDocument()
  })

  it('checks the sign-up form in Romanian before sending anything', async () => {
    const { user } = renderPage('/cont?fila=cont-nou')
    await user.click(await screen.findByRole('button', { name: 'Creează contul' }))

    expect(screen.getByLabelText('Nume')).toHaveFocus()
    expect(screen.getByLabelText('Nume')).toHaveAccessibleDescription(
      ACCOUNT_FIELD_ERRORS.nameLength,
    )

    await user.type(screen.getByLabelText('Nume'), 'Ana')
    await user.type(screen.getByLabelText('Email'), 'ana@exemplu.ro')
    await user.type(screen.getByLabelText('Parolă'), PASSWORD)
    await user.type(screen.getByLabelText('Confirmă parola'), 'munte-2025')
    await user.click(screen.getByRole('button', { name: 'Creează contul' }))

    expect(screen.getByLabelText('Confirmă parola')).toHaveAccessibleDescription(
      ACCOUNT_FIELD_ERRORS.passwordMismatch,
    )
    expect(services.signUp).not.toHaveBeenCalled()
  })

  it('creates the account without sending the confirmation, then greets the shopper', async () => {
    vi.mocked(services.signUp).mockResolvedValue({ name: 'Ana Pop', email: 'ana@exemplu.ro' })
    const { user } = renderPage('/cont?fila=cont-nou')

    await user.type(await screen.findByLabelText('Nume'), 'Ana Pop')
    await user.type(screen.getByLabelText('Email'), 'ana@exemplu.ro')
    await user.type(screen.getByLabelText('Parolă'), PASSWORD)
    await user.type(screen.getByLabelText('Confirmă parola'), PASSWORD)
    await user.click(screen.getByRole('button', { name: 'Creează contul' }))

    expect(await screen.findByText('Bună, Ana Pop!')).toBeInTheDocument()
    expect(services.signUp).toHaveBeenCalledWith({
      name: 'Ana Pop',
      email: 'ana@exemplu.ro',
      password: PASSWORD,
    })
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('shows a translated reason when sign-in fails, and sends once on a double click', async () => {
    let reject: (reason: unknown) => void = () => undefined
    vi.mocked(services.signIn).mockReturnValue(new Promise((_, fail) => (reject = fail)))
    const { user } = renderPage()

    await user.type(await screen.findByLabelText('Email'), 'ana@exemplu.ro')
    await user.type(screen.getByLabelText('Parolă'), 'gresit')
    await user.dblClick(screen.getByRole('button', { name: 'Intră în cont' }))
    expect(screen.getByRole('button', { name: 'Se verifică…' })).toBeDisabled()
    reject({ code: 'auth/invalid-credential' })

    expect(await screen.findByText(AUTH_ERROR_TEXT['auth/invalid-credential'])).toHaveAttribute(
      'role',
      'alert',
    )
    expect(services.signIn).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Intră în cont' })).toBeEnabled()
  })

  it('signs out back to the forms', async () => {
    const { user } = renderPage()
    auth.report({ name: null, email: 'ion@exemplu.ro' })

    expect(await screen.findByText('Bună, ion!')).toBeInTheDocument()
    expect(screen.getByText('Ești conectat cu ion@exemplu.ro.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ieși din cont' }))

    await waitFor(() => expect(screen.getByRole('tab', { name: 'Intră' })).toBeInTheDocument())
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('signs in with Google from either tab', async () => {
    vi.mocked(services.signInWithGoogle).mockResolvedValue({
      name: 'Ana Pop',
      email: 'ana@gmail.com',
    })
    const { user } = renderPage('/cont?fila=cont-nou')

    await user.click(await screen.findByRole('button', { name: 'Continuă cu Google' }))

    expect(await screen.findByText('Bună, Ana Pop!')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('says nothing when the shopper closes the Google window, and explains a blocked one', async () => {
    vi.mocked(services.signInWithGoogle)
      .mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' })
      .mockRejectedValueOnce({ code: 'auth/popup-blocked' })
    const { user } = renderPage()
    const google = await screen.findByRole('button', { name: 'Continuă cu Google' })

    await user.click(google)
    await waitFor(() => expect(google).toBeEnabled())
    expect(screen.getAllByRole('alert').map((alert) => alert.textContent)).toEqual(['', ''])

    await user.click(google)
    expect(await screen.findByText(AUTH_ERROR_TEXT['auth/popup-blocked'])).toBeInTheDocument()
  })

  it('opens one Google window on a double click', async () => {
    vi.mocked(services.signInWithGoogle).mockResolvedValue({ name: 'Ana', email: 'ana@gmail.com' })
    renderPage()
    const google = await screen.findByRole('button', { name: 'Continuă cu Google' })

    // Native clicks in one go: React has no chance to render `disabled` in between.
    google.click()
    google.click()

    expect(await screen.findByText('Bună, Ana!')).toBeInTheDocument()
    expect(services.signInWithGoogle).toHaveBeenCalledTimes(1)
  })

  describe('coming from a protected page', () => {
    function renderWithReturn(path: string) {
      const user = userEvent.setup()
      const { router } = renderWithRouter(
        [
          { path: '/cont', element: <AccountPage /> },
          { path: '/comanda', element: <h1>Finalizează comanda</h1> },
        ],
        path,
      )
      return { user, router }
    }

    it('asks to sign in, then goes back to that page in place of /cont', async () => {
      vi.mocked(services.signIn).mockResolvedValue({ name: 'Ana', email: 'ana@exemplu.ro' })
      const { user, router } = renderWithReturn('/cont?inapoi=%2Fcomanda')
      expect(await screen.findByText('Intră în cont ca să continui.')).toBeInTheDocument()

      await user.type(screen.getByLabelText('Email'), 'ana@exemplu.ro')
      await user.type(screen.getByLabelText('Parolă'), PASSWORD)
      await user.click(screen.getByRole('button', { name: 'Intră în cont' }))

      expect(
        await screen.findByRole('heading', { name: 'Finalizează comanda' }),
      ).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/comanda')
      expect(router.state.historyAction).toBe('REPLACE')
    })

    it('keeps the way back when switching to the sign-up tab', async () => {
      const { user, router } = renderWithReturn('/cont?inapoi=%2Fcomanda')

      await user.click(await screen.findByRole('tab', { name: 'Cont nou' }))

      expect(new URLSearchParams(router.state.location.search).get('inapoi')).toBe('/comanda')
    })

    it('goes straight back when the shopper is already signed in', async () => {
      auth.report({ name: 'Ana', email: 'ana@exemplu.ro' })
      const { router } = renderWithReturn('/cont?inapoi=%2Fcomanda')

      await waitFor(() => expect(router.state.location.pathname).toBe('/comanda'))
    })

    it('never follows a way back that leaves the shop', async () => {
      auth.report({ name: 'Ana', email: 'ana@exemplu.ro' })
      const { router } = renderWithReturn('/cont?inapoi=%2F%2Fevil.example%2Fcomanda')

      expect(await screen.findByText('Bună, Ana!')).toBeInTheDocument()
      expect(router.state.location.pathname).toBe('/cont')
    })
  })
})
