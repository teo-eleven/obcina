import { PageHead } from '../../components'
import { CATEGORIES, CATEGORY_DESCRIPTIONS, pageTitle } from '../../constants'
import type { Product, Settled } from '../../types'
import { ShelfContents } from './ShelfContents'

type ShelfCategory = (typeof CATEGORIES)[number]

interface ShelfProps {
  readonly category: ShelfCategory
  readonly result: Settled<readonly Product[]>
}

export function Shelf({ category, result }: ShelfProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageHead
        title={pageTitle(category.name)}
        description={CATEGORY_DESCRIPTIONS[category.slug]}
      />
      <h1 className="text-3xl font-semibold sm:text-4xl">{category.name}</h1>
      <p className="text-lemn-600 mt-3 text-lg">{category.description}</p>
      <ShelfContents result={result} />
    </div>
  )
}
