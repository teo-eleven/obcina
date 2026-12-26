import { ConfigError } from '../ConfigError'

/** Only the kind of failure: another library's message could carry the buyer's email or the token. */
export function logFailure(what: string, error: unknown): void {
  if (error instanceof ConfigError) {
    console.error(`${what} failed:`, error.message)
    return
  }
  // Stripe names its errors in `type`, Firebase in `code`.
  const { name, type, code } = (error ?? {}) as Record<string, unknown>
  console.error(`${what} failed:`, String(type ?? name), String(code ?? 'no code'))
}
