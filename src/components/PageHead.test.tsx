import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_DESCRIPTION } from '../constants'
import { PageHead } from './PageHead'

const tags = () => [...document.querySelectorAll('meta[name="description"]')]
const description = () => tags().map((tag) => tag.getAttribute('content'))

describe('PageHead', () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="description" content="din index.html" />'
  })
  afterEach(() => {
    document.head.innerHTML = ''
  })

  it('changes the one description tag, and gives the shop text back on leaving', () => {
    const { rerender, unmount } = render(<PageHead title="Miere" description="Despre miere" />)
    expect(document.title).toBe('Miere')
    expect(description()).toEqual(['Despre miere'])

    rerender(<PageHead title="Ceai" description="Despre ceai" />)
    expect(description()).toEqual(['Despre ceai'])

    unmount()
    expect(description()).toEqual([DEFAULT_DESCRIPTION])
  })

  it('drops the address of the first page once it is left', () => {
    document.head.innerHTML =
      '<link rel="canonical" href="/produs/x" /><meta property="og:url" content="/produs/x" />'
    const { unmount } = render(<PageHead title="Miere" description="Despre miere" />)
    expect(document.querySelectorAll('[rel="canonical"], [property]')).toHaveLength(2)

    unmount()
    expect(document.querySelectorAll('[rel="canonical"], [property]')).toHaveLength(0)
  })
})
