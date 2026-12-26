import type { DocumentSnapshot, Firestore, Transaction } from 'firebase-admin/firestore'
import { PRODUCTS_COLLECTION } from '../../src/constants'
import { productSchema } from '../../src/schemas'
import type { Product } from '../../src/types'

/** What is read of a Firestore transaction: both reads and the later stock update are then one. */
type ReadingTransaction = Pick<Transaction, 'getAll'>

/**
 * One document, valid and stored under its own slug, or null. A broken one is a product nobody
 * can buy, so it is logged as an error, by id and never by contents.
 */
function parseProduct(doc: DocumentSnapshot): Product | null {
  if (!doc.exists) return null
  const result = productSchema.safeParse(doc.data())
  if (result.success && result.data.slug === doc.id) return result.data
  console.error(`Product ${doc.id} is not valid and can't be ordered`)
  return null
}

async function readValid(
  slugs: readonly string[],
  db: Firestore,
  transaction: ReadingTransaction,
): Promise<Product[]> {
  if (slugs.length === 0) return []
  const products = db.collection(PRODUCTS_COLLECTION)
  const docs = await transaction.getAll(...slugs.map((slug) => products.doc(slug)))
  return docs.flatMap((doc) => parseProduct(doc) ?? [])
}

/**
 * The products of an order by slug, with the jars inside its gift baskets (their stock counts).
 * Only through a transaction: read outside one, two buyers could both take the last jar.
 */
export async function readOrderProducts(
  slugs: readonly string[],
  db: Firestore,
  transaction: ReadingTransaction,
): Promise<ReadonlyMap<string, Product>> {
  const ordered = await readValid(slugs, db, transaction)
  const jars = ordered.flatMap((product) =>
    product.kind === 'gift-basket' ? product.components.map((component) => component.slug) : [],
  )
  const asked = new Set(slugs)
  const extra = await readValid(
    [...new Set(jars)].filter((slug) => !asked.has(slug)),
    db,
    transaction,
  )
  return new Map([...ordered, ...extra].map((product) => [product.slug, product]))
}
