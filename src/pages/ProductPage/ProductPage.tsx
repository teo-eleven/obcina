import { CATALOG_TEXT, pageTitle } from '../../constants'
import { useRef } from 'react'
import { useLoaderData, useRevalidator } from 'react-router'
import { LoadError } from '../../components'
import { NotFoundPage } from '../NotFoundPage'
import { ProductDetails } from './ProductDetails'
import type { productLoader } from './productLoader'

/** The product read by the route loader; on an error, a retry reads it again. */
export function ProductPage() {
  const result = useLoaderData<typeof productLoader>()
  const revalidator = useRevalidator()
  const isRetrying = result.status === 'error' && revalidator.state === 'loading'
  // Retry swaps the button for the loading state; keep keyboard focus here instead of on <body>.
  const region = useRef<HTMLDivElement>(null)

  if (result.status === 'ready' && result.data === null) return <NotFoundPage />

  return (
    <div ref={region} tabIndex={-1} className="mx-auto max-w-5xl px-4 py-12 outline-none">
      {result.status === 'error' && <title>{pageTitle(CATALOG_TEXT.productTitle)}</title>}
      {isRetrying && <output className="text-lemn-600 block">{CATALOG_TEXT.loadingProduct}</output>}
      {result.status === 'error' && !isRetrying && (
        <LoadError
          message={CATALOG_TEXT.productLoadError}
          onRetry={() => {
            void revalidator.revalidate()
            region.current?.focus()
          }}
        />
      )}
      {result.status === 'ready' && result.data && (
        <ProductDetails key={result.data.slug} product={result.data} />
      )}
    </div>
  )
}
