import { useState } from 'react'
import { authErrorMessage, isCancelledSignIn } from '../../utils'

/**
 * Sends a sign-in or sign-up form: on success calls `onDone`, on failure keeps the translated
 * reason for the form to show (none when the shopper closed the Google window). Used by this
 * page's forms and Google button only, so it lives beside them.
 */
export function useAuthSubmit<T>(send: (values: T) => Promise<void>, onDone: () => void) {
  const [error, setError] = useState<string | null>(null)

  async function submit(values: T) {
    setError(null)
    try {
      await send(values)
      onDone()
    } catch (reason) {
      setError(isCancelledSignIn(reason) ? null : authErrorMessage(reason))
    }
  }

  return { error, submit }
}
