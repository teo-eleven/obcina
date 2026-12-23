import type { FirebaseApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { maskSecrets } from '../utils'
import { readRecaptchaSiteKey, usesEmulators } from './firebaseConfig'

/**
 * Starts App Check (PLAN 6.1): every Firestore and Auth request then carries a token showing it came
 * from this app on our domain. reCAPTCHA Enterprise ("Fraud Defense"): Firebase no longer registers
 * classic reCAPTCHA v3 keys, and an Enterprise key has no secret, only the public site key.
 * Firebase is set to monitor mode, so a missing token is only counted, never refused. Skipped on the
 * emulators (they don't check tokens) and when no site key is set; a failure here is logged and never
 * stops the shop. Returns whether it started.
 */
export function startAppCheck(app: FirebaseApp, env: Readonly<Record<string, string | undefined>>) {
  if (usesEmulators(env)) return false
  const siteKey = readRecaptchaSiteKey(env)
  if (!siteKey) return false
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    })
    return true
  } catch (error) {
    console.warn('Could not start App Check:', maskSecrets(error))
    return false
  }
}
