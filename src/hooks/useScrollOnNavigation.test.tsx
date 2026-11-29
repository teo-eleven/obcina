import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithRouter } from '../test/renderWithRouter'
import { useScrollOnNavigation } from './useScrollOnNavigation'

const ROUTES = [
  {
    path: '*',
    Component: function Probe() {
      useScrollOnNavigation()
      return null
    },
  },
]

function scrollTo(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true })
  window.dispatchEvent(new Event('scroll'))
}

describe('useScrollOnNavigation', () => {
  const scrolls = vi.fn()

  beforeEach(() => {
    scrolls.mockReset()
    window.scrollTo = scrolls as typeof window.scrollTo
    scrollTo(0)
  })

  afterEach(() => {
    window.scrollTo = () => undefined
  })

  it('starts a new page at the top and returns to the old place on Back', async () => {
    const { router } = renderWithRouter(ROUTES, '/categorie/miere')
    scrollTo(800)

    await act(() => router.navigate('/produs/miere-de-tei'))
    expect(scrolls).toHaveBeenLastCalledWith(0, 0)
    scrollTo(0)
    await act(() => router.navigate(-1))

    expect(scrolls).toHaveBeenLastCalledWith(0, 800)
  })

  it('keeps the place after a filter change rewrote the URL in place', async () => {
    const { router } = renderWithRouter(ROUTES, '/categorie/miere')
    scrollTo(600)

    await act(() => router.navigate('/categorie/miere?stoc=da', { replace: true }))
    await act(() => router.navigate('/produs/miere-de-tei'))
    scrollTo(0)
    await act(() => router.navigate(-1))

    expect(scrolls).toHaveBeenLastCalledWith(0, 600)
  })
})
