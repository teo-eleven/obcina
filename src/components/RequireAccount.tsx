import { useEffect } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { ACCOUNT_TEXT } from '../constants'
import { useAccount } from '../hooks'
import { accountStore } from '../stores'
import { signInPathFor } from '../utils'
import { LoadError } from './LoadError'

const STATE_BOX = 'mx-auto block max-w-md px-4 py-12'

/**
 * Route guard for the shopper's own pages (`/comanda`, `/cont/comenzi`). Signed out, it sends the
 * shopper to `/cont?inapoi=<this page>`, which brings them back after signing in. This only decides
 * what is shown; the data itself is protected by the Firestore rules.
 */
export function RequireAccount() {
  const state = useAccount()
  const { pathname, search, hash } = useLocation()
  // The header may have started it already; a protected page must not wait for the browser to idle.
  useEffect(() => accountStore.start(), [])

  if (state.status === 'signedOut') {
    return <Navigate to={signInPathFor(`${pathname}${search}${hash}`)} replace />
  }
  if (state.status === 'signedIn') {
    // Keyed by account: if another account signs in (in another tab), nothing of the previous
    // shopper's data stays on screen. The email identifies it: the shop only has email/password and
    // Google accounts, which always have one.
    return <Outlet key={state.user.email ?? ''} />
  }
  if (state.status === 'error') {
    return (
      <div className={STATE_BOX}>
        <LoadError message={ACCOUNT_TEXT.loadError} onRetry={() => accountStore.start()} />
      </div>
    )
  }
  return <output className={STATE_BOX}>{ACCOUNT_TEXT.checking}</output>
}
