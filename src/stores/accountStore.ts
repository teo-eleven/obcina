import type { AccountState, AccountUser, SignInDetails, SignUpDetails } from '../types'
import { maskSecrets } from '../utils'

/** The part of services/auth the store uses; tests pass a fake. */
export interface AccountService {
  watchAccount(
    onChange: (user: AccountUser | null) => void,
    onError: (error: unknown) => void,
  ): () => void
  signIn(details: SignInDetails): Promise<AccountUser>
  signUp(details: SignUpDetails): Promise<AccountUser>
  signInWithGoogle(): Promise<AccountUser>
  signOutAccount(): Promise<void>
}

export interface AccountStore {
  getSnapshot(): AccountState
  subscribe(listener: () => void): () => void
  /** Loads the account service and starts following the shopper. Safe to call again; retries after an error. */
  start(): void
  /** These throw the service's error (a Firebase code) for the form to translate. */
  signIn(details: SignInDetails): Promise<void>
  signUp(details: SignUpDetails): Promise<void>
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>
}

const IDLE: AccountState = { status: 'idle' }

/** `load` fetches the service on demand, so Firebase Auth stays out of the first download. */
export function createAccountStore(load: () => Promise<AccountService>): AccountStore {
  const listeners = new Set<() => void>()
  let state: AccountState = IDLE
  let service: Promise<AccountService> | undefined
  // Bumped on sign-out: a sign-in or sign-up still on its way must not sign the shopper back in.
  let session = 0
  // The name typed at sign-up, until Firebase has saved it on the new account.
  let pendingName: { readonly email: string; readonly name: string } | null = null

  function set(next: AccountState): void {
    state = next
    for (const listener of [...listeners]) listener()
  }

  function showUser(user: AccountUser | null): void {
    if (!user) return set({ status: 'signedOut' })
    // Right after sign-up Firebase reports the new account before its name is saved; keep the name.
    const known = state.status === 'signedIn' ? state.user : null
    const typed = pendingName?.email === user.email ? pendingName.name : null
    const name = user.name ?? typed ?? (known?.email === user.email ? known.name : null)
    set({ status: 'signedIn', user: { ...user, name } })
  }

  function ready(): Promise<AccountService> {
    service ??= load().then((loaded) => {
      loaded.watchAccount(showUser, failed)
      return loaded
    })
    return service
  }

  function failed(error: unknown): void {
    console.warn('Could not follow the account:', maskSecrets(error))
    set({ status: 'error' })
  }

  /**
   * Shows the result of a sign-in or sign-up. If the shopper signed out meanwhile (a Google popup
   * left open), Firebase is signed in again by now: sign that late session out too.
   */
  async function settle(started: number, send: (loaded: AccountService) => Promise<AccountUser>) {
    const loaded = await ready()
    const user = await send(loaded)
    if (started === session) return showUser(user)
    await loaded.signOutAccount()
    showUser(null)
  }

  function start(): void {
    if (state.status !== 'idle' && state.status !== 'error') return
    set({ status: 'loading' })
    ready().catch((error: unknown) => {
      // A failed download or a missing config: let the next start() try again.
      service = undefined
      console.warn('Could not load the account service:', maskSecrets(error))
      set({ status: 'error' })
    })
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    start,
    async signIn(details) {
      await settle(session, (loaded) => loaded.signIn(details))
    },
    async signUp(details) {
      const started = session
      pendingName = { email: details.email, name: details.name }
      try {
        await settle(started, (loaded) => loaded.signUp(details))
      } finally {
        pendingName = null
      }
    },
    async signInWithGoogle() {
      await settle(session, (loaded) => loaded.signInWithGoogle())
    },
    async signOut() {
      session += 1
      await (await ready()).signOutAccount()
      showUser(null)
    },
  }
}

// Through the services barrel, but as a dynamic import: Firebase Auth becomes its own chunk.
export const accountStore = createAccountStore(() => import('../services'))
