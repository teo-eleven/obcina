import { initializeApp, type FirebaseApp } from 'firebase/app'
// Firestore Lite (PLAN 3.8): plain REST reads, no realtime listeners and no offline cache, which the
// shop never uses; a far smaller download than the full SDK.
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore/lite'
import { startAppCheck } from './appCheck'
import { EMULATOR_CONFIG, readFirebaseConfig, usesEmulators } from './firebaseConfig'
import { EMULATOR_HOST, FIRESTORE_EMULATOR_PORT } from '../constants'

// The deliberate pieces of module state: one Firebase app, shared by Firestore and Auth, and one
// Firestore instance for the whole app.
let app: FirebaseApp | undefined
let db: Firestore | undefined

function createApp(): FirebaseApp {
  const env = import.meta.env
  if (!usesEmulators(env)) {
    const created = initializeApp(readFirebaseConfig(env))
    // Before the first Firestore or Auth request, so each one can carry an App Check token.
    startAppCheck(created, env)
    return created
  }
  // A flag leaked into the Vercel build would point every visitor at their own 127.0.0.1; say so
  // instead. Builds with --mode emulators (E2E against a production bundle) stay allowed.
  if (env.MODE === 'production') {
    throw new Error('VITE_USE_EMULATORS=true is not allowed in a production build.')
  }
  return initializeApp(EMULATOR_CONFIG)
}

/** The app's single Firebase app, created on first use (see getDb for why lazily). */
export function getFirebaseApp(): FirebaseApp {
  app ??= createApp()
  return app
}

function createDb(): Firestore {
  const created = getFirestore(getFirebaseApp())
  // Must connect before the first read or write, so it happens here and only here.
  if (usesEmulators(import.meta.env)) {
    connectFirestoreEmulator(created, EMULATOR_HOST, FIRESTORE_EMULATOR_PORT)
  }
  return created
}

// Lazy on purpose: pages that never touch data don't need a config, so tests and builds without
// .env.local keep working, and a missing variable fails where data is first needed, not at startup.
export function getDb(): Firestore {
  db ??= createDb()
  return db
}
