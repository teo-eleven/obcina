import type { ShouldRevalidateFunctionArgs } from 'react-router'
import { CATEGORIES } from '../constants'
import type { Settled } from '../types'
import { loadErrorReason } from './loadErrorReason'

/** Runs a read for a route loader; a failure becomes an error the page offers to retry. */
export function settle<T>(label: string, load: () => Promise<T>): Promise<Settled<T>> {
  return load().then(
    (data) => ({ status: 'ready', data }),
    (error: unknown) => {
      // The page shows a plain message; the cause (offline, permission-denied...) goes here.
      console.error(`Could not load ${label}: ${loadErrorReason(error)}`)
      return { status: 'error' }
    },
  )
}

/** The shelf a URL slug names; checked before any query runs, since the slug comes from the URL. */
export function findCategory(slug: string | undefined): (typeof CATEGORIES)[number] | undefined {
  return CATEGORIES.find((category) => category.slug === slug)
}

/**
 * A loader reads again for another page, or on retry (which revalidates the URL it is on), but
 * not when only the filters in the query string change: they narrow data already read.
 */
export function reloadsForAnotherPageOrRetry({
  currentUrl,
  nextUrl,
  defaultShouldRevalidate,
}: Pick<
  ShouldRevalidateFunctionArgs,
  'currentUrl' | 'nextUrl' | 'defaultShouldRevalidate'
>): boolean {
  if (currentUrl.pathname !== nextUrl.pathname) return true
  return currentUrl.href === nextUrl.href && defaultShouldRevalidate
}
