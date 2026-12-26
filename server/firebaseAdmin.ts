import { cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { EMULATOR_PROJECT_ID } from '../src/constants'
import { ConfigError } from './ConfigError'

/**
 * The Admin SDK app, started once per server. With the emulators it needs no key; otherwise the
 * service account comes from FIREBASE_SERVICE_ACCOUNT (the JSON file's contents).
 */
export function adminApp(env: NodeJS.ProcessEnv = process.env): App {
  const [running] = getApps()
  if (running) return running
  if (env.FIRESTORE_EMULATOR_HOST || env.FIREBASE_AUTH_EMULATOR_HOST) {
    // Against the emulator, unsigned tokens are accepted: never on the live site.
    if (env.VERCEL) throw new ConfigError('Emulator settings are not allowed on Vercel')
    return initializeApp({ projectId: EMULATOR_PROJECT_ID })
  }
  if (!env.FIREBASE_SERVICE_ACCOUNT) throw new ConfigError('FIREBASE_SERVICE_ACCOUNT is not set')
  return initializeApp({ credential: cert(parseKey(env.FIREBASE_SERVICE_ACCOUNT)) })
}

function parseKey(json: string): object {
  try {
    return JSON.parse(json) as object
  } catch {
    // JSON.parse quotes the text it fails on, which here is a private key.
    throw new ConfigError('FIREBASE_SERVICE_ACCOUNT is not valid JSON')
  }
}
