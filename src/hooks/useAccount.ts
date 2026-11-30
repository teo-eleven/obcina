import { useSyncExternalStore } from 'react'
import { accountStore, type AccountStore } from '../stores'
import type { AccountState } from '../types'

/** The shopper's account state; tests pass their own store. Actions live on the store itself. */
export function useAccount(store: AccountStore = accountStore): AccountState {
  // Client-only app (Vite SPA): the server snapshot is never used for hydration.
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}
