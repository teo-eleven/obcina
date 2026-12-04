import { beforeEach, describe, expect, it, vi } from 'vitest'

const getDocs = vi.hoisted(() => vi.fn())
const setDoc = vi.hoisted(() => vi.fn())
const updateDoc = vi.hoisted(() => vi.fn())
const deleteDoc = vi.hoisted(() => vi.fn())
const currentAccountId = vi.hoisted(() => vi.fn<() => string | null>())

vi.mock('./firebase', () => ({ getDb: () => ({ type: 'fake-firestore' }) }))
vi.mock('./auth', () => ({ currentAccountId }))
vi.mock('firebase/firestore/lite', () => ({
  collection: vi.fn((_db: unknown, ...path: string[]) => ({ path: path.join('/') })),
  doc: vi.fn((parent: { path: string }, id: string) => ({ path: `${parent.path}/${id}` })),
  limit: vi.fn((n: number) => ({ limit: n })),
  query: vi.fn((...parts: unknown[]) => ({ query: parts })),
  serverTimestamp: vi.fn(() => 'server-time'),
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
}))

const { addAddress, deleteAddress, fetchSavedAddresses, updateAddress } =
  await import('./addresses')
const { query } = await import('firebase/firestore/lite')

const address = {
  name: 'Ana Pop',
  phone: '0722123456',
  street: 'Str. Bradului 3',
  city: 'Vama',
  county: 'Suceava',
  postalCode: '727610',
} as const
const toDoc = (data: unknown, id: string) => ({ id, data: () => data })

describe('addresses', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    currentAccountId.mockReturnValue('ana')
  })

  it('reads only the shopper’s own addresses, in slot order, dropping any that are not valid', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    getDocs.mockResolvedValue({
      docs: [
        toDoc({ ...address, createdAt: 'x' }, '3'),
        toDoc({ ...address, name: 'Ion' }, '1'),
        toDoc({ ...address, phone: 'nu' }, '2'),
        toDoc(address, 'acasa'),
      ],
    })

    const saved = await fetchSavedAddresses()

    expect(saved.map((a) => [a.id, a.name])).toEqual([
      ['1', 'Ion'],
      ['3', 'Ana Pop'],
    ])
    expect(query).toHaveBeenCalledWith({ path: 'users/ana/addresses' }, { limit: 20 })
  })

  it('adds with the server’s time and changes only the address fields', async () => {
    const withExtra = { ...address, id: '2', createdAt: 'client' } as never

    await addAddress('2', withExtra)
    await updateAddress('2', withExtra)
    await deleteAddress('2')

    expect(setDoc).toHaveBeenCalledWith(
      { path: 'users/ana/addresses/2' },
      { ...address, createdAt: 'server-time' },
    )
    expect(updateDoc).toHaveBeenCalledWith({ path: 'users/ana/addresses/2' }, address)
    expect(deleteDoc).toHaveBeenCalledWith({ path: 'users/ana/addresses/2' })
  })

  it('touches nothing when nobody is signed in', async () => {
    currentAccountId.mockReturnValue(null)

    await expect(addAddress('1', address)).rejects.toThrow(/signed-in/)
    expect(setDoc).not.toHaveBeenCalled()
  })
})
