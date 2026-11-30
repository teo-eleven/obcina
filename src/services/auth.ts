import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  indexedDBLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth'
import { AUTH_EMULATOR_PORT, EMULATOR_HOST } from '../constants'
import type { AccountUser, SignInDetails, SignUpDetails } from '../types'
import { authErrorCode, isCancelledSignIn, maskSecrets } from '../utils'
import { getFirebaseApp } from './firebase'
import { usesEmulators } from './firebaseConfig'

let auth: Auth | undefined

// initializeAuth with only what the shop uses: the shopper stays signed in across visits (IndexedDB,
// else localStorage). No popup resolver here: set at init, Firebase loads Google's script on every
// page for Safari and phone visitors; signInWithGoogle passes it to the popup instead, so nothing
// comes from Google before the button is pressed. Trade-off: on a slow line Safari may block that
// first popup; the shopper is told to try again, and the second click opens at once.
function getAccountAuth(): Auth {
  if (auth) return auth
  const created = initializeAuth(getFirebaseApp(), {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  })
  if (usesEmulators(import.meta.env)) {
    connectAuthEmulator(created, `http://${EMULATOR_HOST}:${AUTH_EMULATOR_PORT}`, {
      disableWarnings: true,
    })
  }
  auth = created
  return auth
}

const toAccountUser = (user: User): AccountUser => ({ name: user.displayName, email: user.email })

// Every log here touches sign-in data (team rule: masked). Only the error code is kept: a message
// or the error's extra data may quote the email, a token or, from a careless library, the password.
function logFailure(action: string, error: unknown): void {
  console.warn(`Could not ${action}:`, maskSecrets({ code: authErrorCode(error) ?? 'unknown' }))
}

async function attempt<T>(action: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    // A closed Google window is the shopper's choice, not a failure worth a log line.
    if (!isCancelledSignIn(error)) logFailure(action, error)
    throw error
  }
}

/**
 * Calls `onChange` now and whenever the shopper signs in or out, `onError` if Firebase cannot
 * tell (a broken persistence store). Returns the unsubscribe.
 */
export function watchAccount(
  onChange: (user: AccountUser | null) => void,
  onError: (error: unknown) => void,
): () => void {
  return onAuthStateChanged(
    getAccountAuth(),
    (user) => onChange(user ? toAccountUser(user) : null),
    onError,
  )
}

export function signIn({ email, password }: SignInDetails): Promise<AccountUser> {
  return attempt('sign in', async () => {
    const { user } = await signInWithEmailAndPassword(getAccountAuth(), email, password)
    return toAccountUser(user)
  })
}

/** Creates the account and signs in. A name that fails to save leaves the account usable. */
export function signUp({ name, email, password }: SignUpDetails): Promise<AccountUser> {
  return attempt('create an account', async () => {
    const { user } = await createUserWithEmailAndPassword(getAccountAuth(), email, password)
    try {
      await updateProfile(user, { displayName: name })
      return { name, email: user.email }
    } catch (error) {
      logFailure('save the name', error)
      return toAccountUser(user)
    }
  })
}

/**
 * Signs in (or creates the account) with Google, in a popup: a redirect would leave the shop and
 * needs the auth domain on the shop's own domain. The shopper always picks the account.
 */
export function signInWithGoogle(): Promise<AccountUser> {
  return attempt('sign in with Google', async () => {
    const provider = new GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    const { user } = await signInWithPopup(getAccountAuth(), provider, browserPopupRedirectResolver)
    return toAccountUser(user)
  })
}

export function signOutAccount(): Promise<void> {
  return attempt('sign out', () => signOut(getAccountAuth()))
}
