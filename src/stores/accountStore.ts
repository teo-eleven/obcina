import type { AccountState, AccountUser, SignInDetails, SignUpDetails } from '../types'
import { maskSecrets } from '../utils'

/** The part of services/auth the store uses; tests pass a fake. */
export interface AccountService {
  watchAccount(onChange: (user: AccountUser | null) => void): () => void
  signIn(details: SignInDetails): Promise<AccountUser>
  signUp(details: SignUpDetails): Promise<AccountUser>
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
  signOut(): Promise<void>
}

const IDLE: AccountState = { status: 'idle' }

/** `load` fetches the service on demand, so Firebase Auth stays out of the first download. */
export function createAccountStore(load: () => Promise<AccountService>): AccountStore {
  const listeners = new Set<() => void>()
  let state: AccountState = IDLE
  let service: Promise<AccountService> | undefined

  function set(next: AccountState): void {
    state = next
    for (const listener of [...listeners]) listener()
  }

  function showUser(user: AccountUser | null): void {
    if (!user) return set({ status: 'signedOut' })
    // Right after sign-up Firebase reports the new account before its name is saved; keep the name.
    const known = state.status === 'signedIn' ? state.user : null
    const name = user.name ?? (known?.email === user.email ? known.name : null)
    set({ status: 'signedIn', user: { ...user, name } })
  }

  function ready(): Promise<AccountService> {
    service ??= load().then((loaded) => {
      loaded.watchAccount(showUser)
      return loaded
    })
    return service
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
      showUser(await (await ready()).signIn(details))
    },
    async signUp(details) {
      showUser(await (await ready()).signUp(details))
    },
    async signOut() {
      await (await ready()).signOutAccount()
      showUser(null)
    },
  }
}

// Through the services barrel, but as a dynamic import: Firebase Auth becomes its own chunk.
export const accountStore = createAccountStore(() => import('../services'))
