import { SEARCH_TEXT } from '../../constants'
import { useRef } from 'react'
import { Link, useRevalidator } from 'react-router'
import { FilterableProductGrid, LoadError } from '../../components'
import type { Product, Settled } from '../../types'
import { searchProducts } from '../../utils'

interface SearchResultsProps {
  readonly query: string
  /** The whole catalogue, read by the route loader. */
  readonly catalogue: Settled<readonly Product[]>
}

/**
 * The products matching `query` (every product when it is empty), read from the whole catalogue
 * and matched in the browser, with filters above them.
 */
export function SearchResults({ query, catalogue }: SearchResultsProps) {
  const revalidator = useRevalidator()
  const state = revalidator.state === 'loading' ? { status: 'loading' as const } : catalogue
  // Retry swaps the button for the loading state; keep keyboard focus here instead of on <body>.
  const region = useRef<HTMLDivElement>(null)
  const matches =
    state.status !== 'ready'
      ? []
      : query === ''
        ? state.data.toSorted((a, b) => a.name.localeCompare(b.name, 'ro'))
        : searchProducts(state.data, query)

  return (
    <div ref={region} tabIndex={-1} className="mt-10 outline-none">
      {state.status === 'loading' && (
        <output className="text-lemn-600 block">{SEARCH_TEXT.loading}</output>
      )}
      {state.status === 'error' && (
        <LoadError
          message={SEARCH_TEXT.loadError}
          onRetry={() => {
            void revalidator.revalidate()
            region.current?.focus()
          }}
        />
      )}
      {state.status === 'ready' && matches.length === 0 && (
        <div className="flex flex-col items-start gap-4">
          <p>{SEARCH_TEXT.noMatches(query)}</p>
          <Link
            to={{ pathname: '/', hash: '#categorii' }}
            className="text-brad-700 font-semibold underline"
          >
            {SEARCH_TEXT.seeCategories}
          </Link>
        </div>
      )}
      {matches.length > 0 && <FilterableProductGrid products={matches} showsCategories />}
    </div>
  )
}
