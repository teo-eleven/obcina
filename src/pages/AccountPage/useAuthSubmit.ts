import { useState } from 'react'
import { authErrorMessage } from '../../utils'

/**
 * Sends a sign-in or sign-up form: on success calls `onDone`, on failure keeps the translated
 * reason for the form to show. Used by this page's two forms only, so it lives beside them.
 */
export function useAuthSubmit<T>(send: (values: T) => Promise<void>, onDone: () => void) {
  const [error, setError] = useState<string | null>(null)

  async function submit(values: T) {
    setError(null)
    try {
      await send(values)
      onDone()
    } catch (reason) {
      setError(authErrorMessage(reason))
    }
  }

  return { error, submit }
}
