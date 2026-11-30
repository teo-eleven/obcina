// Keys whose values never reach a log: passwords, tokens, keys. Matched anywhere in the key name.
const SECRET_KEY = /pass|parol|token|secret|credential|api.?key|authorization/i
const EMAIL = /([^\s@"'<>]{1,2})[^\s@"'<>]*@([^\s"'<>]+)/g
const MASK = '***'
const MAX_DEPTH = 5

/** `ana.pop@exemplu.ro` → `an***@exemplu.ro`: enough to tell accounts apart in a log, no more. */
export function maskEmails(text: string): string {
  return text.replace(EMAIL, (_match, start: string, domain: string) => `${start}${MASK}@${domain}`)
}

/**
 * A copy of `value` safe to log: secret-looking keys masked, email addresses shortened, at any depth.
 * Anything that touches sign-in data goes through this before `console.*` (team rule).
 */
export function maskSecrets(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return maskEmails(value)
  if (typeof value !== 'object' || value === null) return value
  if (depth >= MAX_DEPTH) return MASK
  if (Array.isArray(value)) return value.map((item) => maskSecrets(item, depth + 1))
  if (value instanceof Error) {
    return { name: value.name, message: maskEmails(value.message) }
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      SECRET_KEY.test(key) ? MASK : maskSecrets(item, depth + 1),
    ]),
  )
}
