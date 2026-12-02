import { ACCOUNT_TEXT, pageTitle, RETURN_PARAM } from '../../constants'
import { useEffect, useRef } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { LoadError } from '../../components'
import { useAccount } from '../../hooks'
import { accountStore } from '../../stores'
import { safeReturnPath } from '../../utils'
import { AccountSummary } from './AccountSummary'
import { AccountTabs } from './AccountTabs'
import { GoogleSignIn } from './GoogleSignIn'

/**
 * `/cont`: sign in or create an account; once signed in, who you are and a way out. Opened from a
 * protected page (`?inapoi=/comanda`), it sends the shopper back there once signed in.
 */
export function AccountPage() {
  const state = useAccount()
  const heading = useRef<HTMLHeadingElement>(null)
  const [params] = useSearchParams()
  // Only a path inside the shop: anything else (another site) is ignored, never followed.
  const returnTo = safeReturnPath(params.get(RETURN_PARAM))
  // The header may have started it already; here it must not wait for the browser to be idle.
  useEffect(() => accountStore.start(), [])
  // The form (or the button) the shopper used is gone; focus waits at the top of the page.
  const focusHeading = () => heading.current?.focus()

  if (state.status === 'signedIn' && returnTo) return <Navigate to={returnTo} replace />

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
      {/* The forms' height is kept from the start: "checking" turning into the forms must not push
          the footer down (layout shift, Lighthouse CLS). */}
      <div className="min-h-[26rem]">
        {(state.status === 'idle' || state.status === 'loading') && (
          <output className="block">{ACCOUNT_TEXT.checking}</output>
        )}
        {state.status === 'error' && (
          <LoadError message={ACCOUNT_TEXT.loadError} onRetry={() => accountStore.start()} />
        )}
        {state.status === 'signedOut' && (
          <div className="flex flex-col gap-6">
            {returnTo && <p>{ACCOUNT_TEXT.signInToContinue}</p>}
            <GoogleSignIn onSignedIn={focusHeading} />
            <p className="text-lemn-600 flex items-center gap-3 text-sm before:h-px before:flex-1 before:bg-current after:h-px after:flex-1 after:bg-current">
              {ACCOUNT_TEXT.or}
            </p>
            <AccountTabs onSignedIn={focusHeading} />
          </div>
        )}
        {state.status === 'signedIn' && (
          <AccountSummary user={state.user} onSignedOut={focusHeading} />
        )}
      </div>
    </div>
  )
}
