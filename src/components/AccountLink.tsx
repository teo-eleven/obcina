import { Link } from 'react-router'
import { ACCOUNT_PATH, ACCOUNT_TEXT } from '../constants'
import { useAccount } from '../hooks'
import { greetingName } from '../utils'

/**
 * The header's way into the account: "Cont" until the shopper is known to be signed in, then their
 * first name. The visible word is always part of the link's name (WCAG 2.5.3, label in name).
 * On a phone only the icon fits beside the logo, menu and cart; the name shows from `sm` up.
 */
export function AccountLink() {
  const state = useAccount()
  const name =
    state.status === 'signedIn' ? (greetingName(state.user) ?? ACCOUNT_TEXT.noName) : null

  return (
    <Link
      to={ACCOUNT_PATH}
      aria-label={name ? ACCOUNT_TEXT.headerSignedInLabel(name) : ACCOUNT_TEXT.headerSignedOutLabel}
      className="border-lemn-600/40 text-brad-900 hover:bg-in-100 inline-flex size-11 items-center justify-center gap-1.5 rounded-md border text-sm font-semibold sm:size-auto sm:min-h-11 sm:px-3"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="size-5 shrink-0"
      >
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </svg>
      <span className="hidden sm:inline">{name ?? ACCOUNT_TEXT.headerSignedOut}</span>
    </Link>
  )
}
