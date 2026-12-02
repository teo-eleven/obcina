import { ACCOUNT_TEXT, PRIMARY_BUTTON } from '../../constants'
import { useState } from 'react'
import { accountStore } from '../../stores'
import type { AccountUser } from '../../types'
import { authErrorMessage, greetingName } from '../../utils'
import { FormError } from './FormError'

interface AccountSummaryProps {
  readonly user: AccountUser
  readonly onSignedOut: () => void
}

/** Who is signed in, and the way out. Orders and addresses join it in later steps. */
export function AccountSummary({ user, onSignedOut }: AccountSummaryProps) {
  const [error, setError] = useState<string | null>(null)
  const name = user.name?.trim() || greetingName(user) || ACCOUNT_TEXT.noName

  async function signOut() {
    setError(null)
    try {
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
      <FormError message={error} />
      <button type="button" onClick={() => void signOut()} className={PRIMARY_BUTTON}>
        {ACCOUNT_TEXT.signOut}
      </button>
    </div>
  )
}
