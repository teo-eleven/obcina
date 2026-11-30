import { ACCOUNT_TEXT, pageTitle } from '../../constants'
import { useEffect, useRef } from 'react'
import { LoadError } from '../../components'
import { useAccount } from '../../hooks'
import { accountStore } from '../../stores'
import { AccountSummary } from './AccountSummary'
import { AccountTabs } from './AccountTabs'

/** `/cont`: sign in or create an account; once signed in, who you are and a way out. */
export function AccountPage() {
  const state = useAccount()
  const heading = useRef<HTMLHeadingElement>(null)
  // The header may have started it already; here it must not wait for the browser to be idle.
  useEffect(() => accountStore.start(), [])
  // The form (or the button) the shopper used is gone; focus waits at the top of the page.
  const focusHeading = () => heading.current?.focus()

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <title>{pageTitle(ACCOUNT_TEXT.title)}</title>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mb-6 text-3xl font-semibold outline-none sm:text-4xl"
      >
        {ACCOUNT_TEXT.title}
      </h1>
      {(state.status === 'idle' || state.status === 'loading') && (
        <output className="block">{ACCOUNT_TEXT.checking}</output>
      )}
      {state.status === 'error' && (
        <LoadError message={ACCOUNT_TEXT.loadError} onRetry={() => accountStore.start()} />
      )}
      {state.status === 'signedOut' && <AccountTabs onSignedIn={focusHeading} />}
      {state.status === 'signedIn' && (
        <AccountSummary user={state.user} onSignedOut={focusHeading} />
      )}
    </div>
  )
}
