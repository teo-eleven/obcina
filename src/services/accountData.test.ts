import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fakeDb = { type: 'fake-firestore' }
const getDocs = vi.hoisted(() => vi.fn())
const getDoc = vi.hoisted(() => vi.fn())
const currentAccountId = vi.hoisted(() => vi.fn<() => string | null>())

vi.mock('./firebase', () => ({ getDb: () => fakeDb }))
vi.mock('./auth', () => ({ currentAccountId }))
vi.mock('firebase/firestore/lite', () => ({
  collection: vi.fn((_db: unknown, ...path: string[]) => ({ collection: path.join('/') })),
  where: vi.fn((field: string, op: string, value: string) => ({ where: [field, op, value] })),
  limit: vi.fn((n: number) => ({ limit: n })),
  query: vi.fn((...parts: unknown[]) => ({ query: parts })),
  getDocs,
  getDoc,
  doc: vi.fn((_db: unknown, ...path: string[]) => ({ doc: path.join('/') })),
}))

const { query } = await import('firebase/firestore/lite')
const { fetchMyOrder, fetchMyOrders } = await import('./accountData')

const toDoc = (data: unknown, id: string) => ({ id, data: () => data })
const order = (createdAt: string, uid = 'ana') => ({
  uid,
  status: 'paid',
  totalBani: 4598,
  createdAt,
})

describe('account data', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    currentAccountId.mockReturnValue('ana')
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('asks only for the shopper’s own orders and shows the newest first', async () => {
    getDocs.mockResolvedValue({
      docs: [
        toDoc(order('2026-11-30T10:00:00Z'), 'old'),
        toDoc(order('2026-12-01T10:00:00.500Z'), 'newest'),
        toDoc(order('2026-12-01T10:00:00Z'), 'new'),
      ],
    })

    const orders = await fetchMyOrders()

    expect(orders.map((o) => o.id)).toEqual(['newest', 'new', 'old'])
    expect(query).toHaveBeenCalledWith(
      { collection: 'orders' },
      { where: ['uid', '==', 'ana'] },
      { limit: 50 },
    )
  })

  it('drops a malformed document or another shopper’s order, logging no values', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    getDocs.mockResolvedValue({
      docs: [
        toDoc({ ...order('2026-12-01T10:00:00Z'), totalBani: 'ana@exemplu.ro' }, 'bad'),
        toDoc(order('2026-12-01T10:00:00Z', 'bob'), 'bobs'),
        toDoc(order('2026-12-01T10:00:00Z'), 'good'),
      ],
    })

    await expect(fetchMyOrders()).resolves.toMatchObject([{ id: 'good' }])
    expect(warn).toHaveBeenCalledWith('Skipping order bad: totalBani:invalid_type')
    expect(JSON.stringify(warn.mock.calls)).not.toContain('ana@exemplu.ro')
  })

  it('refuses to read anything when nobody is signed in', async () => {
    currentAccountId.mockReturnValue(null)

    await expect(fetchMyOrders()).rejects.toThrow(/signed-in/)
    expect(getDocs).not.toHaveBeenCalled()
  })

  describe('one order', () => {
    const ID = 'b'.repeat(40)
    const details = { ...order('2026-12-01T10:00:00Z'), shippingBani: 0, lines: [] }
    const found = (data: unknown) => ({ id: ID, exists: () => true, data: () => data })

    it('reads it by id', async () => {
      getDoc.mockResolvedValue(found(details))

      await expect(fetchMyOrder(ID)).resolves.toEqual({ ...details, id: ID })
      expect(getDoc).toHaveBeenCalledWith({ doc: `orders/${ID}` })
    })

    it.each(['', '../users/ana', 'x'])('asks nothing for the id "%s"', async (id) => {
      await expect(fetchMyOrder(id)).resolves.toBeNull()
      expect(getDoc).not.toHaveBeenCalled()
    })

    it("gives nothing for a missing order or somebody else's", async () => {
      getDoc.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'permission-denied' }))
      await expect(fetchMyOrder(ID)).resolves.toBeNull()
      getDoc.mockResolvedValueOnce(found({ ...details, uid: 'ion' }))
      await expect(fetchMyOrder(ID)).resolves.toBeNull()
    })

    it('passes on a failed read, so the page can offer a retry', async () => {
      getDoc.mockRejectedValueOnce(Object.assign(new Error('x'), { code: 'unavailable' }))

      await expect(fetchMyOrder(ID)).rejects.toThrow()
    })
  })
})
