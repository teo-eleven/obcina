import { useCallback, useState } from 'react'
import { useRemoteData } from './useRemoteData'

interface Answer<T> {
  readonly key: string
  readonly data: T
  /** Which read gave the first answer for this key. */
  readonly firstRead: number
}

/**
 * Remote data the page can ask for again (Firestore Lite has no listeners). What was read last stays
 * on screen while a new read is on its way, and when it fails.
 */
export function useRefreshableData<T>(key: string, load: () => Promise<T>) {
  const [reads, setReads] = useState(1)
  const state = useRemoteData(`${key} (read ${reads})`, load)
  const [saved, setSaved] = useState<Answer<T> | null>(null)
  // An answer for another key is never shown under this one.
  const last = saved?.key === key ? saved : null
  if (state.status === 'ready' && (!last || state.data !== last.data)) {
    setSaved({ key, data: state.data, firstRead: last?.firstRead ?? reads })
  }

  return {
    status: state.status,
    /** The latest good answer, or null before the first. */
    last,
    /** Read again after something was already on screen: a retry of the first read isn't that. */
    hasRefreshed: state.status === 'ready' && last !== null && reads > last.firstRead,
    refresh: useCallback(() => setReads((n) => n + 1), []),
  }
}
