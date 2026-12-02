import { ACCOUNT_PATH, RETURN_PARAM, RETURN_PATH_MAX_LENGTH } from '../constants'

// Any origin works as a base: only whether the origin changes is checked.
const BASE = 'https://obcina.invalid'

/**
 * The page to go back to after signing in, from the `?inapoi=` value, or null when it is missing or
 * could lead anywhere but a page of this shop (open redirect: `//evil.example`, `/\evil.example`,
 * `https://...`, `javascript:`). `/cont` itself is refused too, so it can never loop.
 */
export function safeReturnPath(raw: string | null): string | null {
  if (!raw || raw.length > RETURN_PATH_MAX_LENGTH) return null
  // One leading slash, then not a second slash or a backslash (browsers read both as a new host).
  if (!/^\/(?![/\\])/.test(raw)) return null
  // No control characters or spaces: a URL the shop builds never has them.
  if (/[\s\p{Cc}]/u.test(raw)) return null
  let url: URL
  try {
    url = new URL(raw, BASE)
  } catch {
    return null
  }
  if (url.origin !== BASE) return null
  if (url.pathname === ACCOUNT_PATH || url.pathname === `${ACCOUNT_PATH}/`) return null
  return `${url.pathname}${url.search}${url.hash}`
}

/** `/cont?inapoi=...` for a protected page the shopper tried to open while signed out. */
export function signInPathFor(returnTo: string): string {
  return `${ACCOUNT_PATH}?${new URLSearchParams({ [RETURN_PARAM]: returnTo }).toString()}`
}
