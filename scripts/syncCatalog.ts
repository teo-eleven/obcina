// The catalogue write shared by `npm run seed` (emulator) and `npm run seed:real` (the real project).
// The whole catalogue is validated first (schema, unique slugs, basket components); products no
// longer in it are deleted; everything goes in one batch, so a failure leaves the database untouched.

import type { Firestore } from 'firebase-admin/firestore'
import { PRODUCTS_COLLECTION } from '../src/constants/product.ts'
import { SEED_PRODUCTS } from '../src/constants/seedProducts.ts'
import { planSync, validateCatalog } from '../src/utils/catalog.ts'

const MAX_BATCH_WRITES = 500 // Firestore's limit for one batch

export interface CatalogSync {
  readonly upserted: number
  readonly removed: readonly string[]
  readonly hasWritten: boolean
}

/** Brings the products collection in line with the seed catalogue; with shouldWrite false, only plans. */
export async function syncCatalog(db: Firestore, shouldWrite: boolean): Promise<CatalogSync> {
  const catalog = validateCatalog(SEED_PRODUCTS)
  const products = db.collection(PRODUCTS_COLLECTION)
  const existing = await products.listDocuments()
  const plan = planSync(
    catalog,
    existing.map((doc) => doc.id),
  )
  if (plan.upsert.length + plan.remove.length > MAX_BATCH_WRITES) {
    throw new Error(`More than ${MAX_BATCH_WRITES} writes; split the seed into batches first.`)
  }
  if (shouldWrite) {
    const batch = db.batch()
    for (const product of plan.upsert) batch.set(products.doc(product.slug), product)
    for (const id of plan.remove) batch.delete(products.doc(id))
    await batch.commit()
  }
  return { upserted: plan.upsert.length, removed: plan.remove, hasWritten: shouldWrite }
}
