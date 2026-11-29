import { CATALOG_TEXT } from '../../constants'
import { useRef } from 'react'
import { Link, useRevalidator } from 'react-router'
import { FilterableProductGrid, LoadError } from '../../components'
import type { Product, Settled } from '../../types'

/** The shelf's products, read by the route loader; on an error, a retry reads them again. */
export function ShelfContents({ result }: { result: Settled<readonly Product[]> }) {
  const revalidator = useRevalidator()
  const state = revalidator.state === 'loading' ? { status: 'loading' as const } : result
  // Retry swaps the button for the loading state; keep keyboard focus here instead of on <body>.
  const region = useRef<HTMLDivElement>(null)

  return (
    <div ref={region} tabIndex={-1} className="mt-10 outline-none">
      {state.status === 'loading' && (
        <output className="text-lemn-600 block">{CATALOG_TEXT.loadingProducts}</output>
      )}
      {state.status === 'error' && (
        <LoadError
          message={CATALOG_TEXT.shelfLoadError}
          onRetry={() => {
            void revalidator.revalidate()
            region.current?.focus()
          }}
        />
      )}
      {state.status === 'ready' && state.data.length === 0 && (
        <div className="flex flex-col items-start gap-4">
          <p>{CATALOG_TEXT.emptyShelf}</p>
          <Link
            to={{ pathname: '/', hash: '#categorii' }}
            className="text-brad-700 font-semibold underline"
          >
            {CATALOG_TEXT.seeOtherCategories}
          </Link>
        </div>
      )}
      {state.status === 'ready' && state.data.length > 0 && (
        <FilterableProductGrid products={state.data} showsText />
      )}
    </div>
  )
}
