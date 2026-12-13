// Loads the seed catalogue (src/constants/seedProducts.ts) into the local Firestore emulator.
//
// Idempotent: every product is written with set() under its slug, so running it twice gives the
// same database (scripts/syncCatalog.ts, shared with seed:real for the real project).
//
// Emulator only. The Admin SDK writes past the security rules, so this script pins
// FIRESTORE_EMULATOR_HOST itself and uses the offline demo project; it cannot reach obcina-4f2a1.
//
// Usage: npm run emulators   (in one terminal)
//        npm run seed        (in another)

import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { SEED_PRODUCTS } from '../src/constants/seedProducts.ts'
import { PRODUCTS_COLLECTION } from '../src/constants/product.ts'
import { validateCatalog } from '../src/utils/catalog.ts'
import { assertEmulatorOnly } from '../src/services/firebaseConfig.ts'
import { syncCatalog } from './syncCatalog.ts'
import {
  EMULATOR_HOST,
  EMULATOR_PROJECT_ID,
  FIRESTORE_EMULATOR_PORT,
} from '../src/constants/firebase.ts'

const EMULATOR_ADDRESS = `${EMULATOR_HOST}:${FIRESTORE_EMULATOR_PORT}`
const EMULATOR_CHECK_TIMEOUT_MS = 2000

// The Firestore emulator answers "Ok" on its root; anything else on that port is not it.
async function ensureEmulatorIsRunning() {
  const notRunning = new Error(
    `No Firestore emulator at ${EMULATOR_ADDRESS}. Start it first with "npm run emulators".`,
  )
  try {
    const response = await fetch(`http://${EMULATOR_ADDRESS}/`, {
      signal: AbortSignal.timeout(EMULATOR_CHECK_TIMEOUT_MS),
    })
    if ((await response.text()).trim() !== 'Ok') throw notRunning
  } catch {
    throw notRunning
  }
}

async function main() {
  // Second line of defence: refuse credentials or a real project before anything else happens.
  assertEmulatorOnly(process.env, EMULATOR_PROJECT_ID)
  // Overwrite, never inherit: an exported value pointing elsewhere must not redirect the writes.
  // firebase-admin reads it when Firestore is created below, not at import time.
  process.env.FIRESTORE_EMULATOR_HOST = EMULATOR_ADDRESS

  // Checked before the emulator: a broken catalogue says so even with nothing running.
  validateCatalog(SEED_PRODUCTS)
  await ensureEmulatorIsRunning()

  const db = getFirestore(initializeApp({ projectId: EMULATOR_PROJECT_ID }))
  const { upserted, removed } = await syncCatalog(db, true)
  console.log(
    `Seeded ${upserted} products into ${EMULATOR_PROJECT_ID}/${PRODUCTS_COLLECTION}` +
      (removed.length > 0 ? `; removed ${removed.join(', ')}` : ''),
  )
}

// Messages are written to stand alone; an SDK error's cause is shown too, anything else in full.
main().catch((error: unknown) => {
  if (error instanceof Error) {
    console.error(`Seed failed: ${error.message}`)
    if (error.cause !== undefined) console.error('Cause:', error.cause)
  } else {
    console.error('Seed failed:', error)
  }
  process.exitCode = 1
})
