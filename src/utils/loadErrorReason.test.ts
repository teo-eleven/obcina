import { describe, expect, it } from 'vitest'
import { loadErrorReason } from './loadErrorReason'

describe('loadErrorReason', () => {
  it('keeps only the code of a Firestore error, not its message or URL', () => {
    const error = Object.assign(
      new Error('Missing permissions at https://firestore.googleapis.com/v1/projects/obcina-4f2a1'),
      { code: 'permission-denied' },
    )

    expect(loadErrorReason(error)).toBe('permission-denied')
  })

  it.each([
    ['a plain error', new TypeError('Failed to fetch https://x'), 'TypeError'],
    ['a code that is not a plain word', { code: 'a b <script>' }, 'unknown'],
    ['a string', 'boom', 'unknown'],
    ['null', null, 'unknown'],
  ])('falls back safely for %s', (_label, error, expected) => {
    expect(loadErrorReason(error)).toBe(expected)
  })
})
