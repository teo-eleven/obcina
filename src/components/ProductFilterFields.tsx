import {
  CATEGORIES,
  FILTER_CHIP,
  FILTER_LEGEND,
  FILTER_TEXT,
  SEARCH_MAX_LENGTH,
} from '../constants'
import { useId } from 'react'
import type { CategorySlug, PriceBand, ProductFilters } from '../types'

interface ProductFilterFieldsProps {
  readonly filters: ProductFilters
  /**
   * Gets a change to apply to the latest filters, not a whole new set: a second click before the
   * list redraws must build on the first one, not on what this render shows.
   */
  readonly onChange: (change: (filters: ProductFilters) => ProductFilters) => void
  readonly onTextChange: (text: string) => void
  /** Text search inside the list: on a shelf, where the header search would leave it. */
  readonly showsText: boolean
  /** The categories to offer; empty on a shelf, which is one category already. */
  readonly categories: readonly CategorySlug[]
  readonly priceBands: readonly PriceBand[]
}

/** The filter controls themselves; every change applies at once, there is nothing to submit. */
export function ProductFilterFields({
  filters,
  onChange,
  onTextChange,
  showsText,
  categories,
  priceBands,
}: ProductFilterFieldsProps) {
  const id = useId()
  const update = (changes: Partial<ProductFilters>) =>
    onChange((latest) => ({ ...latest, ...changes }))
  const toggleCategory = (slug: CategorySlug) =>
    onChange((latest) => ({
      ...latest,
      categories: latest.categories.includes(slug)
        ? latest.categories.filter((chosen) => chosen !== slug)
        : [...latest.categories, slug],
    }))

  return (
    <div className="flex flex-col gap-5">
      {showsText && (
        <div>
          <label htmlFor={`${id}-text`} className={`${FILTER_LEGEND} block`}>
            {FILTER_TEXT.text}
          </label>
          <input
            id={`${id}-text`}
            type="search"
            maxLength={SEARCH_MAX_LENGTH}
            value={filters.text}
            placeholder={FILTER_TEXT.textPlaceholder}
            onChange={(event) => onTextChange(event.target.value)}
            className="border-in-100 bg-crema-50 placeholder:text-lemn-600 focus:border-brad-700 w-full max-w-xs rounded-full border px-4 py-1.5"
          />
        </div>
      )}
      {categories.length > 1 && (
        <fieldset>
          <legend className={FILTER_LEGEND}>{FILTER_TEXT.categories}</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((category) => categories.includes(category.slug)).map((category) => (
              <label key={category.slug} className={FILTER_CHIP}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={filters.categories.includes(category.slug)}
                  onChange={() => toggleCategory(category.slug)}
                />
                <span aria-hidden="true" className="hidden group-has-[:checked]:inline">
                  {FILTER_TEXT.checkMark}
                </span>
                {category.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {priceBands.length > 1 && (
        <fieldset>
          <legend className={FILTER_LEGEND}>{FILTER_TEXT.price}</legend>
          <div className="flex flex-wrap gap-2">
            {[null, ...priceBands].map((band) => (
              <label key={band?.id ?? 'any'} className={FILTER_CHIP}>
                <input
                  type="radio"
                  name={`${id}-price`}
                  className="sr-only"
                  checked={filters.priceBandId === (band?.id ?? null)}
                  onChange={() => update({ priceBandId: band?.id ?? null })}
                />
                <span aria-hidden="true" className="hidden group-has-[:checked]:inline">
                  {FILTER_TEXT.checkMark}
                </span>
                {band ? FILTER_TEXT.priceBand[band.id] : FILTER_TEXT.anyPrice}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="flex w-fit cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={filters.isInStockOnly}
          onChange={(event) => update({ isInStockOnly: event.target.checked })}
          className="accent-brad-700 size-4"
        />
        {FILTER_TEXT.inStockOnly}
      </label>
    </div>
  )
}
