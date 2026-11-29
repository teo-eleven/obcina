import { useLoaderData, useParams } from 'react-router'
import { findCategory } from '../../utils'
import { NotFoundPage } from '../NotFoundPage'
import { Shelf } from './Shelf'
import type { shelfLoader } from './shelfLoader'

export function CategoryPage() {
  const category = findCategory(useParams().slug)
  const result = useLoaderData<typeof shelfLoader>()
  if (!category || !result) return <NotFoundPage />
  return <Shelf category={category} result={result} />
}
