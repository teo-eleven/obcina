import { useRef, type ReactNode } from 'react'
import type { useRefreshableData } from '../hooks'
import { LoadError } from './LoadError'
import { RefreshButton } from './RefreshButton'

interface RefreshableProps<T> {
  readonly source: ReturnType<typeof useRefreshableData<T>>
  readonly loading: string
  readonly error: string
  readonly children: (data: T) => ReactNode
}

/**
 * Data the reader can ask for again. The region around it never goes away: a retry button does, once
 * pressed, and the focus stays here instead of being lost.
 */
export function Refreshable<T>({ source, loading, error, children }: RefreshableProps<T>) {
  const { status, last, hasRefreshed, refresh } = source
  const region = useRef<HTMLDivElement>(null)

  function retry() {
    refresh()
    region.current?.focus()
  }

  return (
    <div ref={region} tabIndex={-1} className="outline-none">
      {last && (
        <>
          <RefreshButton status={status} hasRefreshed={hasRefreshed} onRefresh={refresh} />
          {children(last.data)}
        </>
      )}
      {!last && status === 'error' && <LoadError message={error} onRetry={retry} />}
      {!last && status !== 'error' && <output className="text-lemn-600 block">{loading}</output>}
    </div>
  )
}
