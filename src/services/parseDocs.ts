import type { z } from 'zod/mini'
import { currentAccountId } from './auth'

// Shared by the reads of the shopper's own data (orders, addresses).

export interface Snapshot {
  readonly id: string
  data(): unknown
}

/** The signed-in shopper's id; protected pages render only once signed in, so this is a bug guard. */
export function requireAccountId(): string {
  const uid = currentAccountId()
  if (!uid) throw new Error('Reading account data needs a signed-in shopper.')
  return uid
}

/** Validates each document; a bad one is reported (field paths and codes only) and dropped. */
export function parseEach<T>(kind: string, docs: readonly Snapshot[], schema: z.ZodMiniType<T>) {
  return docs.flatMap((snapshot) => {
    const result = schema.safeParse(snapshot.data())
    if (result.success) return [{ ...result.data, id: snapshot.id }]
    const issues = result.error.issues.map((i) => `${i.path.join('.')}:${i.code}`).join(', ')
    console.warn(`Skipping ${kind} ${snapshot.id}: ${issues}`)
    return []
  })
}
