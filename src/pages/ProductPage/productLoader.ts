import type { LoaderFunctionArgs } from 'react-router'
import { slugSchema } from '../../schemas'
import { fetchProduct } from '../../services'
import { settle } from '../../utils'

/**
 * Reads the product before the page shows, like a shelf: the page never jumps from "loading", and
 * the account code (main.tsx) waits for the product instead of competing with it.
 */
export function productLoader({ params }: LoaderFunctionArgs) {
  // fetchProduct refuses anything that can't be a slug before it reaches Firestore.
  const slug = params.slug ?? ''
  // The label is logged; an odd URL is named "invalid" rather than echoed into the console.
  const label = `product ${slugSchema.safeParse(slug).success ? slug : 'invalid'}`
  return settle(label, () => fetchProduct(slug))
}
