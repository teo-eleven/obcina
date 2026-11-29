import { fetchCatalogue } from '../../services'
import { settle } from '../../utils'

/**
 * Reads the whole catalogue before the page shows (a query only narrows it in the browser), so
 * Back from a product returns to the same place in the results.
 */
export function catalogueLoader() {
  return settle('the search catalogue', fetchCatalogue)
}
