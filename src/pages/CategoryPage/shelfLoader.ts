import type { LoaderFunctionArgs } from 'react-router'
import { fetchCategoryProducts } from '../../services'
import { findCategory, settle } from '../../utils'

/**
 * Reads the shelf before the page shows, so Back from a product can return to the same place on a
 * full shelf. An unknown slug reads nothing (the page shows "not found").
 */
export function shelfLoader({ params }: LoaderFunctionArgs) {
  const category = findCategory(params.slug)
  if (!category) return null
  return settle(`the ${category.slug} shelf`, () => fetchCategoryProducts(category.slug))
}
