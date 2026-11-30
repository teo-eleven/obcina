import {
  FILTER_TEXT,
  NO_FILTERS,
  PRIMARY_BUTTON,
  SORT_IDS,
  TEXT_SAVE_DELAY_MS,
  toSortId,
} from '../constants'
import { useId, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { useDraftText } from '../hooks'
import type { Product, ProductFilters } from '../types'
import {
  activeFilterCount,
  applyFilters,
  availablePriceBands,
  keepOffered,
  productCount,
  readListState,
  sortProducts,
  writeListState,
  type ListState,
} from '../utils'
import { ProductFilterFields } from './ProductFilterFields'
import { ProductGrid } from './ProductGrid'

interface FilterableProductGridProps {
  readonly products: readonly Product[]
  /** Offer a text filter (on a shelf; the search page already has its query). */
  readonly showsText?: boolean
  /** Offer a category filter (on the search page; a shelf is one category). */
  readonly showsCategories?: boolean
}

/**
 * A product grid with filters above it. On a phone the filters fold behind a "Filtre (n)" button,
 * so the products stay first on screen; from `sm` up they are always shown. Filters and order live
 * in the URL, so a copied link reopens the same list.
 */
export function FilterableProductGrid({
  products,
  showsText = false,
  showsCategories = false,
}: FilterableProductGridProps) {
  const [params, setParams] = useSearchParams()
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  // Clearing removes the button that was clicked; focus lands on the list's top instead of <body>.
  const top = useRef<HTMLDivElement>(null)
  const categories = showsCategories
    ? [...new Set(products.map((product) => product.category))]
    : []
  const priceBands = availablePriceBands(products)
  const listState = readListState(params)
  const sortId = listState.sortId
  const filters = keepOffered(listState.filters, { categories, priceBands })
  // The field follows each keystroke; the URL gets the text after a pause in typing.
  const text = useDraftText(filters.text, TEXT_SAVE_DELAY_MS, useLocation().pathname)
  const textFilters = { ...filters, text: showsText ? text.draft : '' }
  // The router shows a new URL a moment after it is written. Until then, the next change builds on
  // the state written last, not on this render's: two quick clicks keep both. The writes are kept
  // only while the URL shown is one of them: a URL from elsewhere (a new search, Back) wins.
  const written = useRef<{ readonly state: ListState; readonly searches: readonly string[] }>(null)
  // In place: Back leaves the list instead of undoing one filter at a time. Every write carries the
  // current draft, so a pending text save is no longer needed.
  function show(change: (state: ListState) => ListState) {
    text.cancel()
    const shownSearch = params.toString()
    const pending = written.current
    const isBehind =
      pending !== null &&
      pending.searches.includes(shownSearch) &&
      pending.searches.at(-1) !== shownSearch
    const latest = isBehind ? pending.state : { filters, sortId }
    const state = change({ ...latest, filters: { ...latest.filters, text: textFilters.text } })
    const next = writeListState(params, state)
    written.current = {
      state,
      searches: [...(isBehind ? pending.searches : [shownSearch]), next.toString()],
    }
    setParams(next, { replace: true })
  }
  const showFilters = (change: (filters: ProductFilters) => ProductFilters) =>
    show((state) => ({ ...state, filters: change(state.filters) }))
  function clear() {
    text.reset()
    showFilters(() => NO_FILTERS)
    top.current?.focus()
  }
  const shown = sortProducts(applyFilters(products, textFilters), sortId)
  const count = activeFilterCount(textFilters)

  return (
    <div className="flex flex-col gap-6">
      <div
        ref={top}
        tabIndex={-1}
        className="flex flex-wrap items-center justify-between gap-3 outline-none"
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((open) => !open)}
          className="border-lemn-600 text-brad-700 hover:border-brad-700 rounded-full border px-4 py-1.5 font-semibold sm:hidden"
        >
          {count > 0 ? FILTER_TEXT.toggleWithCount(count) : FILTER_TEXT.toggle}
        </button>
        <output aria-live="polite" aria-atomic="true" className="text-lemn-600 text-sm">
          {productCount(shown.length)}
        </output>
        <label className="flex items-center gap-2 text-sm">
          {FILTER_TEXT.sort}
          <select
            value={sortId}
            onChange={(event) =>
              show((state) => ({ ...state, sortId: toSortId(event.target.value) }))
            }
            className="border-lemn-600 bg-crema-50 focus:border-brad-700 min-h-11 rounded-full border px-3"
          >
            {SORT_IDS.map((id) => (
              <option key={id} value={id}>
                {FILTER_TEXT.sortOption[id]}
              </option>
            ))}
          </select>
        </label>
        {count > 0 && shown.length > 0 && (
          <button
            type="button"
            onClick={clear}
            className="text-brad-700 hover:text-afina-700 text-sm font-semibold underline"
          >
            {FILTER_TEXT.clear}
          </button>
        )}
      </div>
      {/* Each field has its own label or legend; a named region here would only repeat them. */}
      <div
        id={panelId}
        className={`border-in-100 rounded-md border p-4 ${isOpen ? 'block' : 'hidden sm:block'}`}
      >
        <ProductFilterFields
          filters={textFilters}
          onChange={showFilters}
          onTextChange={(next) =>
            text.change(next, (draft) => showFilters((latest) => ({ ...latest, text: draft })))
          }
          showsText={showsText}
          categories={categories}
          priceBands={priceBands}
        />
      </div>
      {shown.length > 0 ? (
        <ProductGrid products={shown} />
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p>{FILTER_TEXT.noMatches}</p>
          <button type="button" onClick={clear} className={PRIMARY_BUTTON}>
            {FILTER_TEXT.clear}
          </button>
        </div>
      )}
    </div>
  )
}
