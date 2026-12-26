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
// else localStorage), and the Google popup. The popup resolver is set here on purpose: on Safari and
// phones Firebase then loads its helper ahead of the click (the account store starts when the page
// is idle). Loaded after the click instead, it arrived too late and Safari blocked the popup as not
// opened by the shopper. Other browsers still load it only when the button is pressed.
function getAccountAuth(): Auth {
  if (auth) return auth
  const created = initializeAuth(getFirebaseApp(), {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    popupRedirectResolver: browserPopupRedirectResolver,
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
    const { user } = await signInWithPopup(getAccountAuth(), provider)
    return toAccountUser(user)
  })
}

export function signOutAccount(): Promise<void> {
  return attempt('sign out', () => signOut(getAccountAuth()))
}

/** The signed-in shopper's Firebase id, for reading their own data; null when signed out. */
export function currentAccountId(): string | null {
  return getAccountAuth().currentUser?.uid ?? null
}

/** A fresh proof of who is signed in, for our own server functions. Never logged. */
export async function currentIdToken(): Promise<string> {
  const user = getAccountAuth().currentUser
  if (!user) throw new Error('A server request needs a signed-in shopper.')
  return user.getIdToken()
}
