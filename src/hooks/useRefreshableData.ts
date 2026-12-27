import { useCallback, useState } from 'react'
import { useRemoteData } from './useRemoteData'

/**
 * Remote data the page can ask for again (Firestore Lite has no listeners). What was read last stays
 * on screen while a new read is on its way, and when it fails.
 */
export function useRefreshableData<T>(key: string, load: () => Promise<T>) {
  const [reads, setReads] = useState(1)
  const state = useRemoteData(`${key} (read ${reads})`, load)
  const [last, setLast] = useState<{ readonly data: T } | null>(null)
  if (state.status === 'ready' && state.data !== last?.data) setLast({ data: state.data })

  return {
    status: state.status,
    /** The latest good answer, or null before the first. */
    last,
    hasRefreshed: reads > 1 && state.status === 'ready',
    refresh: useCallback(() => setReads((n) => n + 1), []),
  }
}
