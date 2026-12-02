import { describe, expect, it } from 'vitest'
import type { SavedAddress } from '../types'
import { freeAddressSlot, isAddressSlot } from './addressSlots'

const at = (id: string) => ({ id }) as SavedAddress

describe('address slots', () => {
  it('finds the first free slot, or none when all five are used', () => {
    expect(freeAddressSlot([])).toBe('1')
    expect(freeAddressSlot([at('1'), at('3')])).toBe('2')
    expect(freeAddressSlot(['1', '2', '3', '4', '5'].map(at))).toBeNull()
  })

  it('tells a slot from any other id', () => {
    expect(isAddressSlot('5')).toBe(true)
    expect(isAddressSlot('6')).toBe(false)
    expect(isAddressSlot('acasa')).toBe(false)
  })
})
