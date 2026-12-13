// Loads the seed catalogue into a real Firebase project (PLAN 6.1), run by Teodor, never by CI.
//
// Usage (the key is a service account key downloaded from the Firebase console, kept outside the
// repository and deleted afterwards):
//   GOOGLE_APPLICATION_CREDENTIALS=/path/outside/repo/key.json npm run seed:real -- --project <id>
//   ... the same with --confirm, once the plan it prints looks right.

import { applicationDefault, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { PRODUCTS_COLLECTION } from '../src/constants/product.ts'
import { readRealSeedTarget } from './seedTarget.ts'
import { syncCatalog } from './syncCatalog.ts'

async function main() {
  const { projectId, shouldWrite } = readRealSeedTarget(process.argv.slice(2), process.env)
  const db = getFirestore(initializeApp({ credential: applicationDefault(), projectId }))
  const { upserted, removed, hasWritten } = await syncCatalog(db, shouldWrite)
  const what = `${upserted} products into ${projectId}/${PRODUCTS_COLLECTION}`
  const removing = removed.length > 0 ? `; removing ${removed.join(', ')}` : ''
  if (hasWritten) {
    console.log(`Seeded ${what}${removing}.`)
  } else {
    console.log(`Would write ${what}${removing}. Nothing written: add --confirm to write.`)
  }
}

// Only the message: an SDK error may carry paths or project details in its other fields.
main().catch((error: unknown) => {
  console.error(`Seed failed: ${error instanceof Error ? error.message : String(error)}`)
  process.exitCode = 1
})
