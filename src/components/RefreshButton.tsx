import { REFRESH_TEXT, SECONDARY_BUTTON } from '../constants'
import type { RemoteData } from '../hooks'

interface RefreshButtonProps {
  readonly status: RemoteData<unknown>['status']
  readonly hasRefreshed: boolean
  readonly onRefresh: () => void
}

function messageFor({ status, hasRefreshed }: RefreshButtonProps): string {
  if (status === 'loading') return REFRESH_TEXT.busy
  if (status === 'error') return REFRESH_TEXT.error
  return hasRefreshed ? REFRESH_TEXT.done : ''
}

/** Reads the page's data again and says how it went. Never disabled, so it keeps the focus. */
export function RefreshButton(props: RefreshButtonProps) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        onClick={() => {
          if (props.status !== 'loading') props.onRefresh()
        }}
        className={SECONDARY_BUTTON}
      >
        {REFRESH_TEXT.refresh}
      </button>
      <output className="text-lemn-600">{messageFor(props)}</output>
    </div>
  )
}
