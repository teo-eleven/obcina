import { FILTER_TEXT, NO_FILTERS, PRIMARY_BUTTON } from '../constants'
import { useId, useState } from 'react'
import type { Product, ProductFilters } from '../types'
import { activeFilterCount, applyFilters, availablePriceBands, productCount } from '../utils'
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
 * so the products stay first on screen; from `sm` up they are always shown.
 */
export function FilterableProductGrid({
  products,
  showsText = false,
  showsCategories = false,
}: FilterableProductGridProps) {
  const [filters, setFilters] = useState<ProductFilters>(NO_FILTERS)
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  const shown = applyFilters(products, filters)
  const count = activeFilterCount(filters)
  const categories = showsCategories
    ? [...new Set(products.map((product) => product.category))]
    : []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((open) => !open)}
          className="border-lemn-600 text-brad-700 hover:border-brad-700 rounded-full border px-4 py-1.5 font-semibold sm:hidden"
        >
          {count > 0 ? FILTER_TEXT.toggleWithCount(count) : FILTER_TEXT.toggle}
        </button>
        <output aria-live="polite" className="text-lemn-600 text-sm">
          {productCount(shown.length)}
        </output>
        {count > 0 && shown.length > 0 && (
          <button
            type="button"
            onClick={() => setFilters(NO_FILTERS)}
            className="text-brad-700 hover:text-afina-700 text-sm font-semibold underline"
          >
            {FILTER_TEXT.clear}
          </button>
        )}
      </div>
      <section
        id={panelId}
        aria-label={FILTER_TEXT.panel}
        className={`border-in-100 rounded-md border p-4 ${isOpen ? 'block' : 'hidden sm:block'}`}
      >
        <ProductFilterFields
          filters={filters}
          onChange={setFilters}
          showsText={showsText}
          categories={categories}
          priceBands={availablePriceBands(products)}
        />
      </section>
      {shown.length > 0 ? (
        <ProductGrid products={shown} />
      ) : (
        <div className="flex flex-col items-start gap-4">
          <p>{FILTER_TEXT.noMatches}</p>
          <button type="button" onClick={() => setFilters(NO_FILTERS)} className={PRIMARY_BUTTON}>
            {FILTER_TEXT.clear}
          </button>
        </div>
      )}
    </div>
  )
}
