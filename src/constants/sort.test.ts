import { describe, expect, it } from 'vitest'
import { DEFAULT_SORT, toSortId } from './sort'

describe('toSortId', () => {
  it('keeps a known sort and turns anything else into the default', () => {
    expect(toSortId('noi')).toBe('noi')
    expect(toSortId('dupa-culoare')).toBe(DEFAULT_SORT)
    expect(toSortId('')).toBe(DEFAULT_SORT)
  })
})
