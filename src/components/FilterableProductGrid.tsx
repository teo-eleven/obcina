import { FILTER_TEXT, NO_FILTERS, PRIMARY_BUTTON, SORT_IDS, toSortId } from '../constants'
import { useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { Product } from '../types'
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
  const textFilters = showsText ? filters : { ...filters, text: '' }
  // In place: Back leaves the list instead of undoing one filter at a time. Synchronous: in the
  // default transition the shelf's text field lagged one render behind and its caret jumped to the end.
  const show = (next: Partial<ListState>) =>
    setParams((current) => writeListState(current, { filters: textFilters, sortId, ...next }), {
      replace: true,
      flushSync: true,
    })
  function clear() {
    show({ filters: NO_FILTERS })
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
            onChange={(event) => show({ sortId: toSortId(event.target.value) })}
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
          onChange={(next) => show({ filters: next })}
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
