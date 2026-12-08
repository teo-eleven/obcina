import { describe, expect, it, vi } from 'vitest'
import { findCategory, reloadsForAnotherPageOrRetry, settle } from './routeData'

describe('settle', () => {
  it('wraps the data of a read that worked', async () => {
    await expect(settle('the shelf', () => Promise.resolve([1, 2]))).resolves.toEqual({
      status: 'ready',
      data: [1, 2],
    })
  })

  it('turns a failed read into an error the page can retry, and logs the cause', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const cause = Object.assign(new Error('offline at https://firestore.googleapis.com/v1/x'), {
      code: 'unavailable',
    })

    await expect(settle('the shelf', () => Promise.reject(cause))).resolves.toEqual({
      status: 'error',
    })
    // The reason only: the whole error would put its URL and the project id in the console.
    expect(log).toHaveBeenCalledWith('Could not load the shelf: unavailable')
    log.mockRestore()
  })
})

describe('findCategory', () => {
  it('finds a known shelf and nothing for any other slug', () => {
    expect(findCategory('miere')?.name).toBe('Miere')
    expect(findCategory('nu-exista')).toBeUndefined()
    expect(findCategory(undefined)).toBeUndefined()
  })
})

describe('reloadsForAnotherPageOrRetry', () => {
  const at = (href: string) => new URL(href, 'https://obcina.test')
  const args = (from: string, to: string, defaultShouldRevalidate = true) => ({
    currentUrl: at(from),
    nextUrl: at(to),
    defaultShouldRevalidate,
  })

  it('does not read again when only the filters in the URL change', () => {
    expect(reloadsForAnotherPageOrRetry(args('/categorie/miere', '/categorie/miere?stoc=da'))).toBe(
      false,
    )
  })

  it('reads again for another shelf', () => {
    expect(reloadsForAnotherPageOrRetry(args('/categorie/miere', '/categorie/ceaiuri'))).toBe(true)
  })

  it('reads again on retry, which revalidates the same URL', () => {
    expect(reloadsForAnotherPageOrRetry(args('/cautare?q=a', '/cautare?q=a'))).toBe(true)
    expect(reloadsForAnotherPageOrRetry(args('/cautare?q=a', '/cautare?q=a', false))).toBe(false)
  })
})
