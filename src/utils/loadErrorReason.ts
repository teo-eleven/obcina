/**
 * Why a read failed, for the console: the Firestore or network error code ('permission-denied',
 * 'unavailable') or the error's type, and nothing else. The whole error would carry the request URL
 * and the project id into every visitor's console (F4 gate, security finding 4).
 */
export function loadErrorReason(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const { code, name } = error as { code?: unknown; name?: unknown }
    if (typeof code === 'string' && /^[\w/-]{1,64}$/.test(code)) return code
    if (typeof name === 'string' && /^\w{1,64}$/.test(name)) return name
  }
  return 'unknown'
}
