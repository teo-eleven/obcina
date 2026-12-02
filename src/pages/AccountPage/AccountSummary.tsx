import { ACCOUNT_TEXT, ORDERS_PATH, PRIMARY_BUTTON } from '../../constants'
import { useState } from 'react'
import { Link } from 'react-router'
import { accountStore, cartSync } from '../../stores'
import type { AccountUser } from '../../types'
import { authErrorMessage, greetingName } from '../../utils'
import { FormError } from '../../components'

interface AccountSummaryProps {
  readonly user: AccountUser
  readonly onSignedOut: () => void
}

/** Who is signed in, the way to their orders, and the way out. Addresses join it in 5.5. */
export function AccountSummary({ user, onSignedOut }: AccountSummaryProps) {
  const [error, setError] = useState<string | null>(null)
  const name = user.name?.trim() || greetingName(user) || ACCOUNT_TEXT.noName

  async function signOut() {
    setError(null)
    try {
      // A cart change still waiting to be saved goes to the account before the session ends.
      await cartSync.flush()
      await accountStore.signOut()
      onSignedOut()
    } catch (reason) {
      setError(authErrorMessage(reason))
    }
  }

  return (
    <div className="flex flex-col items-start gap-4">
      {/* A long name or address may have no spaces to wrap at; it breaks anywhere instead of
          widening the page. */}
      <p className="text-xl font-semibold [overflow-wrap:anywhere]">
        {ACCOUNT_TEXT.signedInAs(name)}
      </p>
      {user.email && (
        <p className="[overflow-wrap:anywhere]">{ACCOUNT_TEXT.signedInEmail(user.email)}</p>
      )}
      <Link to={ORDERS_PATH} className="text-brad-700 hover:text-afina-700 font-semibold underline">
        {ACCOUNT_TEXT.ordersLink}
      </Link>
      <FormError message={error} />
      <button type="button" onClick={() => void signOut()} className={PRIMARY_BUTTON}>
        {ACCOUNT_TEXT.signOut}
      </button>
    </div>
  )
}
