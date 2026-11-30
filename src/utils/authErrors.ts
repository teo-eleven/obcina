import { AUTH_ERROR_TEXT } from '../constants'

type AuthErrorCode = keyof typeof AUTH_ERROR_TEXT

/** The `code` of a Firebase error (`auth/...`), or null for anything else. Never throws. */
export function authErrorCode(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('code' in error)) return null
  return typeof error.code === 'string' ? error.code : null
}

const isKnownCode = (code: string): code is AuthErrorCode => Object.hasOwn(AUTH_ERROR_TEXT, code)

/** What to tell the shopper when signing in or up failed, in Romanian. */
export function authErrorMessage(error: unknown): string {
  const code = authErrorCode(error)
  return code !== null && isKnownCode(code) ? AUTH_ERROR_TEXT[code] : AUTH_ERROR_TEXT.unknown
}
