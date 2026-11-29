import { CATEGORIES, FILTER_TEXT, SEARCH_MAX_LENGTH } from '../constants'
import { useId } from 'react'
import type { CategorySlug, PriceBand, ProductFilters } from '../types'

interface ProductFilterFieldsProps {
  readonly filters: ProductFilters
  readonly onChange: (filters: ProductFilters) => void
  /** Text search inside the list: on a shelf, where the header search would leave it. */
  readonly showsText: boolean
  /** The categories to offer; empty on a shelf, which is one category already. */
  readonly categories: readonly CategorySlug[]
  readonly priceBands: readonly PriceBand[]
}

// A choice drawn as a label tag; the input inside stays real (keyboard, screen readers).
const CHIP =
  'border-lemn-600 has-[:checked]:bg-brad-700 has-[:checked]:text-crema-50 has-[:checked]:border-brad-700 has-[:focus-visible]:outline-afina-500 cursor-pointer rounded-full border px-3 py-1 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2'
const LEGEND = 'mb-2 text-sm font-semibold'

/** The filter controls themselves; every change applies at once, there is nothing to submit. */
export function ProductFilterFields({
  filters,
  onChange,
  showsText,
  categories,
  priceBands,
}: ProductFilterFieldsProps) {
  const id = useId()
  const update = (changes: Partial<ProductFilters>) => onChange({ ...filters, ...changes })
  const toggleCategory = (slug: CategorySlug) =>
    update({
      categories: filters.categories.includes(slug)
        ? filters.categories.filter((chosen) => chosen !== slug)
        : [...filters.categories, slug],
    })

  return (
    <div className="flex flex-col gap-5">
      {showsText && (
        <div>
          <label htmlFor={`${id}-text`} className={`${LEGEND} block`}>
            {FILTER_TEXT.text}
          </label>
          <input
            id={`${id}-text`}
            type="search"
            maxLength={SEARCH_MAX_LENGTH}
            value={filters.text}
            placeholder={FILTER_TEXT.textPlaceholder}
            onChange={(event) => update({ text: event.target.value })}
            className="border-in-100 bg-crema-50 placeholder:text-lemn-600 focus:border-brad-700 w-full max-w-xs rounded-full border px-4 py-1.5"
          />
        </div>
      )}
      {categories.length > 1 && (
        <fieldset>
          <legend className={LEGEND}>{FILTER_TEXT.categories}</legend>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((category) => categories.includes(category.slug)).map((category) => (
              <label key={category.slug} className={CHIP}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={filters.categories.includes(category.slug)}
                  onChange={() => toggleCategory(category.slug)}
                />
                {category.name}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      {priceBands.length > 1 && (
        <fieldset>
          <legend className={LEGEND}>{FILTER_TEXT.price}</legend>
          <div className="flex flex-wrap gap-2">
            {[null, ...priceBands].map((band) => (
              <label key={band?.id ?? 'any'} className={CHIP}>
                <input
                  type="radio"
                  name={`${id}-price`}
                  className="sr-only"
                  checked={filters.priceBandId === (band?.id ?? null)}
                  onChange={() => update({ priceBandId: band?.id ?? null })}
                />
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
