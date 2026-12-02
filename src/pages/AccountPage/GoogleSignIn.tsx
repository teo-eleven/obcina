import { ACCOUNT_TEXT, DISABLED_BUTTON, GOOGLE_ICON_SRC } from '../../constants'
import { useRef, useState } from 'react'
import { accountStore } from '../../stores'
import { FormError } from '../../components'
import { useAuthSubmit } from './useAuthSubmit'

interface GoogleSignInProps {
  readonly onSignedIn: () => void
}

/** One button for both tabs: Google signs in an existing shopper and creates a new one alike. */
export function GoogleSignIn({ onSignedIn }: GoogleSignInProps) {
  const [isOpening, setIsOpening] = useState(false)
  const { error, submit } = useAuthSubmit(() => accountStore.signInWithGoogle(), onSignedIn)

  // `disabled` arrives with the next render; a second click in the same moment must not open a
  // second popup (which would cancel the first).
  const isBusy = useRef(false)

  async function signIn() {
    if (isBusy.current) return
    isBusy.current = true
    setIsOpening(true)
    try {
      await submit(undefined)
    } finally {
      isBusy.current = false
      setIsOpening(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => void signIn()}
        disabled={isOpening}
        className={`border-lemn-600 bg-crema-50 text-brad-900 hover:bg-in-100 inline-flex min-h-11 items-center justify-center gap-3 rounded-full border px-6 py-3 font-semibold ${DISABLED_BUTTON} disabled:text-crema-50`}
      >
        <img src={GOOGLE_ICON_SRC} alt="" width="20" height="20" />
        {isOpening ? ACCOUNT_TEXT.googleOpening : ACCOUNT_TEXT.google}
      </button>
      <FormError message={error} />
    </div>
  )
}
