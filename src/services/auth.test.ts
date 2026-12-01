import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const PASSWORD = 'S3cret-parola!'
const EMAIL = 'ana.pop@exemplu.ro'
const fakeAuth = { name: 'fake-auth' }
const fakeUser = { displayName: null, email: EMAIL }

vi.mock('./firebase', () => ({ getFirebaseApp: vi.fn(() => ({ name: 'fake-app' })) }))
vi.mock('firebase/auth', () => ({
  initializeAuth: vi.fn(() => fakeAuth),
  connectAuthEmulator: vi.fn(),
  indexedDBLocalPersistence: 'indexedDB',
  browserLocalPersistence: 'local',
  onAuthStateChanged: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  updateProfile: vi.fn(),
  signOut: vi.fn(),
  signInWithPopup: vi.fn(),
  browserPopupRedirectResolver: 'popup-resolver',
  GoogleAuthProvider: vi.fn(function GoogleAuthProvider(this: {
    params?: unknown
    setCustomParameters?: (params: unknown) => void
  }) {
    this.setCustomParameters = (params: unknown) => {
      this.params = params
    }
  }),
}))

// A Firebase-like failure that carries everything a careless log could leak.
function firebaseError(code: string) {
  return Object.assign(new Error(`Firebase: Error (${code}) for ${EMAIL} / ${PASSWORD}.`), {
    code,
    customData: { email: EMAIL, _tokenResponse: { idToken: 'eyJ-token', password: PASSWORD } },
  })
}

async function load() {
  vi.resetModules()
  const firebaseAuth = await import('firebase/auth')
  const service = await import('./auth')
  return { firebaseAuth, service }
}

describe('auth service', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_USE_EMULATORS', '')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('signs in and returns the shopper', async () => {
    const { firebaseAuth, service } = await load()
    vi.mocked(firebaseAuth.signInWithEmailAndPassword).mockResolvedValue({
      user: { displayName: 'Ana', email: EMAIL },
    } as never)

    await expect(service.signIn({ email: EMAIL, password: PASSWORD })).resolves.toEqual({
      name: 'Ana',
      email: EMAIL,
    })
    expect(firebaseAuth.signInWithEmailAndPassword).toHaveBeenCalledWith(fakeAuth, EMAIL, PASSWORD)
    expect(firebaseAuth.connectAuthEmulator).not.toHaveBeenCalled()
  })

  it('creates the account with the name, and keeps it usable if the name fails to save', async () => {
    const { firebaseAuth, service } = await load()
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.mocked(firebaseAuth.createUserWithEmailAndPassword).mockResolvedValue({
      user: fakeUser,
    } as never)

    await expect(
      service.signUp({ name: 'Ana', email: EMAIL, password: PASSWORD }),
    ).resolves.toEqual({ name: 'Ana', email: EMAIL })
    expect(firebaseAuth.updateProfile).toHaveBeenCalledWith(fakeUser, { displayName: 'Ana' })

    vi.mocked(firebaseAuth.updateProfile).mockRejectedValue(
      firebaseError('auth/network-request-failed'),
    )
    await expect(
      service.signUp({ name: 'Ana', email: EMAIL, password: PASSWORD }),
    ).resolves.toEqual({ name: null, email: EMAIL })
  })

  it('never logs the password, a token or the full email when signing in or up fails', async () => {
    const { firebaseAuth, service } = await load()
    const logged: unknown[] = []
    for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, level).mockImplementation((...args: unknown[]) => logged.push(...args))
    }
    vi.mocked(firebaseAuth.signInWithEmailAndPassword).mockRejectedValue(
      firebaseError('auth/invalid-credential'),
    )
    vi.mocked(firebaseAuth.createUserWithEmailAndPassword).mockRejectedValue(
      firebaseError('auth/email-already-in-use'),
    )

    await expect(service.signIn({ email: EMAIL, password: PASSWORD })).rejects.toMatchObject({
      code: 'auth/invalid-credential',
    })
    await expect(
      service.signUp({ name: 'Ana', email: EMAIL, password: PASSWORD }),
    ).rejects.toMatchObject({ code: 'auth/email-already-in-use' })

    const text = JSON.stringify(logged)
    expect(logged.length).toBeGreaterThan(0)
    expect(text).toContain('auth/invalid-credential')
    expect(text).not.toContain(PASSWORD)
    expect(text).not.toContain('eyJ-token')
    expect(text).not.toContain(EMAIL)
  })

  it('connects to the Auth emulator once, when the app runs on the emulators', async () => {
    vi.stubEnv('VITE_USE_EMULATORS', 'true')
    const { firebaseAuth, service } = await load()

    service.watchAccount(
      () => undefined,
      () => undefined,
    )
    service.watchAccount(
      () => undefined,
      () => undefined,
    )

    expect(firebaseAuth.initializeAuth).toHaveBeenCalledTimes(1)
    expect(firebaseAuth.connectAuthEmulator).toHaveBeenCalledWith(
      fakeAuth,
      'http://127.0.0.1:9099',
      { disableWarnings: true },
    )
  })

  it('reports sign-in and sign-out as a plain shopper, or null', async () => {
    const { firebaseAuth, service } = await load()
    const seen: unknown[] = []
    service.watchAccount(
      (user) => seen.push(user),
      () => undefined,
    )
    const [, listener] = vi.mocked(firebaseAuth.onAuthStateChanged).mock.calls[0] as unknown as [
      unknown,
      (user: unknown) => void,
    ]

    listener({ displayName: 'Ana', email: EMAIL, uid: 'u1', refreshToken: 'r' })
    listener(null)

    expect(seen).toEqual([{ name: 'Ana', email: EMAIL }, null])
  })

  it('signs in with Google in a popup, always letting the shopper pick the account', async () => {
    const { firebaseAuth, service } = await load()
    vi.mocked(firebaseAuth.signInWithPopup).mockResolvedValue({
      user: { displayName: 'Ana Pop', email: 'ana@gmail.com' },
    } as never)

    await expect(service.signInWithGoogle()).resolves.toEqual({
      name: 'Ana Pop',
      email: 'ana@gmail.com',
    })
    const [usedAuth, provider] = vi.mocked(firebaseAuth.signInWithPopup).mock.calls[0]!
    expect(usedAuth).toBe(fakeAuth)
    expect(provider).toMatchObject({ params: { prompt: 'select_account' } })
    // Set at init: Safari and phones then load the popup helper ahead of the click. Loaded after
    // the click instead, it arrives too late and Safari blocks the window as not opened by the
    // shopper.
    expect(vi.mocked(firebaseAuth.initializeAuth).mock.calls[0]?.[1]).toHaveProperty(
      'popupRedirectResolver',
      'popup-resolver',
    )
  })

  it('does not log a Google popup the shopper closed', async () => {
    const { firebaseAuth, service } = await load()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.mocked(firebaseAuth.signInWithPopup).mockRejectedValue({ code: 'auth/popup-closed-by-user' })

    await expect(service.signInWithGoogle()).rejects.toEqual({ code: 'auth/popup-closed-by-user' })
    expect(warn).not.toHaveBeenCalled()
  })
})
