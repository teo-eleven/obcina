import { describe, expect, it, vi } from 'vitest'
import type { AccountUser } from '../types'
import { createAccountStore, type AccountService } from './accountStore'

const ANA: AccountUser = { name: 'Ana', email: 'ana@exemplu.ro' }
const DETAILS = { email: 'ana@exemplu.ro', password: 'munte-2026' }

function fakeService() {
  let report: (user: AccountUser | null) => void = () => undefined
  const service: AccountService = {
    watchAccount: vi.fn((onChange) => {
      report = onChange
      return () => undefined
    }),
    signIn: vi.fn(async () => ANA),
    signUp: vi.fn(async (details) => ({ name: details.name, email: details.email })),
    signOutAccount: vi.fn(async () => undefined),
  }
  return { service, report: (user: AccountUser | null) => report(user) }
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe('accountStore', () => {
  it('loads nothing until started, then follows the shopper', async () => {
    const { service, report } = fakeService()
    const load = vi.fn(async () => service)
    const store = createAccountStore(load)
    const listener = vi.fn()
    store.subscribe(listener)
    expect(store.getSnapshot()).toEqual({ status: 'idle' })
    expect(load).not.toHaveBeenCalled()

    store.start()
    store.start()
    expect(store.getSnapshot()).toEqual({ status: 'loading' })
    await flush()
    report(null)
    expect(store.getSnapshot()).toEqual({ status: 'signedOut' })
    report(ANA)
    expect(store.getSnapshot()).toEqual({ status: 'signedIn', user: ANA })
    expect(load).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalled()
  })

  it('signs in, up and out through the service', async () => {
    const { service } = fakeService()
    const store = createAccountStore(async () => service)

    await store.signIn(DETAILS)
    expect(store.getSnapshot()).toEqual({ status: 'signedIn', user: ANA })
    await store.signOut()
    expect(store.getSnapshot()).toEqual({ status: 'signedOut' })
    await store.signUp({ ...DETAILS, name: 'Ion' })
    expect(store.getSnapshot()).toEqual({
      status: 'signedIn',
      user: { name: 'Ion', email: DETAILS.email },
    })
  })

  it('keeps the new name when Firebase reports the account before the name is saved', async () => {
    const { service, report } = fakeService()
    const store = createAccountStore(async () => service)

    await store.signUp({ ...DETAILS, name: 'Ion' })
    report({ name: null, email: DETAILS.email })

    expect(store.getSnapshot()).toEqual({
      status: 'signedIn',
      user: { name: 'Ion', email: DETAILS.email },
    })
  })

  it('passes a failed sign-in to the caller and stays signed out', async () => {
    const { service } = fakeService()
    vi.mocked(service.signIn).mockRejectedValue({ code: 'auth/invalid-credential' })
    const store = createAccountStore(async () => service)

    await expect(store.signIn(DETAILS)).rejects.toEqual({ code: 'auth/invalid-credential' })
    expect(store.getSnapshot().status).not.toBe('signedIn')
  })

  it('shows an error when the service cannot load, and tries again on the next start', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const { service } = fakeService()
    const load = vi
      .fn<() => Promise<AccountService>>()
      .mockRejectedValueOnce(new Error('chunk failed for ana@exemplu.ro'))
      .mockResolvedValueOnce(service)
    const store = createAccountStore(load)

    store.start()
    await flush()
    expect(store.getSnapshot()).toEqual({ status: 'error' })
    expect(JSON.stringify(warn.mock.calls)).not.toContain('ana@exemplu.ro')

    store.start()
    await flush()
    expect(load).toHaveBeenCalledTimes(2)
    expect(service.watchAccount).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})
