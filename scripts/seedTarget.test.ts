import { describe, expect, it } from 'vitest'
import { readRealSeedTarget } from './seedTarget'

const KEY = { GOOGLE_APPLICATION_CREDENTIALS: '/Users/ana/keys/obcina.json' }

describe('readRealSeedTarget', () => {
  it('only plans unless --confirm is given', () => {
    expect(readRealSeedTarget(['--project', 'obcina-4f2a1'], KEY)).toEqual({
      projectId: 'obcina-4f2a1',
      shouldWrite: false,
    })
    expect(readRealSeedTarget(['--project', 'obcina-4f2a1', '--confirm'], KEY).shouldWrite).toBe(
      true,
    )
  })

  it.each([
    ['no project', [], KEY, /Name the project/],
    ['a project with no id after it', ['--project'], KEY, /Name the project/],
    ['an id that is not a project id', ['--project', '../x'], KEY, /Name the project/],
    ['the emulator project', ['--project', 'demo-obcina'], KEY, /use npm run seed/],
    [
      'the emulator still set',
      ['--project', 'obcina-4f2a1'],
      { ...KEY, FIRESTORE_EMULATOR_HOST: '127.0.0.1:8180' },
      /FIRESTORE_EMULATOR_HOST/,
    ],
    ['no credentials', ['--project', 'obcina-4f2a1'], {}, /GOOGLE_APPLICATION_CREDENTIALS/],
    [
      'another project in the environment',
      ['--project', 'obcina-4f2a1'],
      { ...KEY, GOOGLE_CLOUD_PROJECT: 'alt-proiect' },
      /names another project/,
    ],
  ])('refuses %s', (_label, argv, env, message) => {
    expect(() => readRealSeedTarget(argv, env)).toThrow(message)
  })

  it('never puts the key path in its messages', () => {
    let message = ''
    try {
      readRealSeedTarget(['--project', 'obcina-4f2a1'], { ...KEY, GCLOUD_PROJECT: 'alt' })
    } catch (error) {
      message = (error as Error).message
    }
    expect(message).not.toContain(KEY.GOOGLE_APPLICATION_CREDENTIALS)
  })
})
