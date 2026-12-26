import { productSchema } from '../../src/schemas'
import type { Product } from '../../src/types'

/** The part of an Admin SDK snapshot used here. */
interface ProductDoc {
  readonly id: string
  readonly exists: boolean
  data(): unknown
}

/** Reads documents by id: `db.getAll`, or a transaction's, so checkout reads and writes as one. */
export type ReadProductDocs = (slugs: readonly string[]) => Promise<readonly ProductDoc[]>

/** One document, valid and stored under its own slug, or null. Logs the id, never the contents. */
function parseProduct(doc: ProductDoc): Product | null {
  if (!doc.exists) return null
  const result = productSchema.safeParse(doc.data())
  if (result.success && result.data.slug === doc.id) return result.data
  console.warn(`Product ${doc.id} is not valid and can't be ordered`)
  return null
}

async function readValid(slugs: readonly string[], read: ReadProductDocs): Promise<Product[]> {
  if (slugs.length === 0) return []
  return (await read(slugs)).flatMap((doc) => parseProduct(doc) ?? [])
}

/** The products of an order by slug, with the jars inside its gift baskets (their stock counts). */
export async function readOrderProducts(
  slugs: readonly string[],
  read: ReadProductDocs,
): Promise<ReadonlyMap<string, Product>> {
  const ordered = await readValid(slugs, read)
  const jars = ordered.flatMap((product) =>
    product.kind === 'gift-basket' ? product.components.map((component) => component.slug) : [],
  )
  const asked = new Set(slugs)
  const extra = await readValid(
    [...new Set(jars)].filter((slug) => !asked.has(slug)),
    read,
  )
  return new Map([...ordered, ...extra].map((product) => [product.slug, product]))
}
