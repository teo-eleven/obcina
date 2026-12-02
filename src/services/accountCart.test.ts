import { beforeEach, describe, expect, it, vi } from 'vitest'

const getDoc = vi.hoisted(() => vi.fn())
const setDoc = vi.hoisted(() => vi.fn())
const currentAccountId = vi.hoisted(() => vi.fn<() => string | null>())

vi.mock('./firebase', () => ({ getDb: () => ({ type: 'fake-firestore' }) }))
vi.mock('./auth', () => ({ currentAccountId }))
vi.mock('firebase/firestore/lite', () => ({
  doc: vi.fn((_db: unknown, ...path: string[]) => ({ path: path.join('/') })),
  serverTimestamp: vi.fn(() => 'server-time'),
  getDoc,
  setDoc,
}))

const { fetchAccountCart, saveAccountCart } = await import('./accountCart')

const snapshot = (data: unknown) => ({ exists: () => data !== undefined, data: () => data })

describe('account cart', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    currentAccountId.mockReturnValue('ana')
  })

  it('reads the signed-in shopper’s own cart document', async () => {
    getDoc.mockResolvedValue(snapshot({ lines: [{ productId: 'zacusca', quantity: 2 }] }))

    await expect(fetchAccountCart('ana')).resolves.toEqual([{ productId: 'zacusca', quantity: 2 }])
    expect(getDoc).toHaveBeenCalledWith({ path: 'users/ana/cart/current' })
  })

  it('tells a cart never saved from an empty one', async () => {
    getDoc.mockResolvedValue(snapshot(undefined))

    await expect(fetchAccountCart('ana')).resolves.toBeNull()
  })

  it('drops anything in the saved cart that is not a valid line', async () => {
    getDoc.mockResolvedValue(
      snapshot({
        lines: [
          { productId: 'zacusca', quantity: 2 },
          { productId: '<script>', quantity: 1 },
          { productId: 'miere-de-tei', quantity: 1.5 },
        ],
      }),
    )

    await expect(fetchAccountCart('ana')).resolves.toEqual([{ productId: 'zacusca', quantity: 2 }])
  })

  it('saves only ids and quantities, stamped with the server’s time', async () => {
    const line = { productId: 'zacusca', quantity: 2, priceBani: 1 } as never

    await saveAccountCart('ana', [line])

    expect(setDoc).toHaveBeenCalledWith(
      { path: 'users/ana/cart/current' },
      { lines: [{ productId: 'zacusca', quantity: 2 }], updatedAt: 'server-time' },
    )
  })

  it('touches nothing when nobody is signed in, or another account signed in meanwhile', async () => {
    currentAccountId.mockReturnValue(null)
    await expect(fetchAccountCart('ana')).rejects.toThrow(/account changed/)
    await expect(saveAccountCart('ana', [])).rejects.toThrow(/account changed/)

    currentAccountId.mockReturnValue('ion')
    await expect(saveAccountCart('ana', [])).rejects.toThrow(/account changed/)
    expect(setDoc).not.toHaveBeenCalled()
    expect(getDoc).not.toHaveBeenCalled()
  })
})
