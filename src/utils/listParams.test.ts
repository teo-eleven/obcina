import { describe, expect, it } from 'vitest'
import { NO_FILTERS, PRICE_BANDS, SEARCH_MAX_LENGTH } from '../constants'
import { keepOffered, readListState, writeListState } from './listParams'

const params = (query: string) => new URLSearchParams(query)

describe('readListState', () => {
  it('reads no filters and the default order from an empty URL', () => {
    expect(readListState(params(''))).toEqual({ filters: NO_FILTERS, sortId: 'recomandat' })
  })

  it('reads every filter and the order', () => {
    const state = readListState(
      params('text=afine&categorie=miere&categorie=dulceturi&pret=25-50&stoc=da&ordine=nume'),
    )

    expect(state).toEqual({
      filters: {
        text: 'afine',
        categories: ['miere', 'dulceturi'],
        priceBandId: '25-50',
        isInStockOnly: true,
      },
      sortId: 'nume',
    })
  })

  it('drops what it does not know instead of trusting the URL', () => {
    const state = readListState(
      params('categorie=vinuri&categorie=miere&categorie=miere&pret=gratis&stoc=1&ordine=random'),
    )

    expect(state).toEqual({
      filters: { ...NO_FILTERS, categories: ['miere'] },
      sortId: 'recomandat',
    })
  })

  it('cuts a very long text to the length the field accepts', () => {
    const { filters } = readListState(params(`text=${'a'.repeat(500)}`))

    expect(filters.text).toHaveLength(SEARCH_MAX_LENGTH)
  })
})

describe('writeListState', () => {
  it('keeps the parameters it does not own, such as the search query', () => {
    const next = writeListState(params('q=dulceata&stoc=da'), {
      filters: { ...NO_FILTERS, priceBandId: '50-100' },
      sortId: 'pret-crescator',
    })

    expect(next.toString()).toBe('q=dulceata&pret=50-100&ordine=pret-crescator')
  })

  it('leaves out what is at its default, so a plain list keeps a plain URL', () => {
    expect(
      writeListState(params(''), { filters: NO_FILTERS, sortId: 'recomandat' }).toString(),
    ).toBe('')
  })

  it('reads back what it wrote', () => {
    const state = {
      filters: {
        text: 'ceai de munte',
        categories: ['ceaiuri', 'miere'],
        priceBandId: 'peste-100',
        isInStockOnly: true,
      },
      sortId: 'noi',
    } as const

    expect(readListState(writeListState(params(''), state))).toEqual(state)
  })

  it('does not change the parameters it was given', () => {
    const before = params('q=miere')

    writeListState(before, { filters: { ...NO_FILTERS, isInStockOnly: true }, sortId: 'nume' })

    expect(before.toString()).toBe('q=miere')
  })
})

describe('keepOffered', () => {
  const filters = {
    ...NO_FILTERS,
    categories: ['miere', 'ceaiuri'],
    priceBandId: 'peste-100',
  } as const
  const bands = PRICE_BANDS.filter((band) => band.id !== 'peste-100')

  it('drops a category or price band the list does not offer, so no hidden filter stays on', () => {
    expect(keepOffered(filters, { categories: ['miere'], priceBands: bands })).toEqual({
      ...NO_FILTERS,
      categories: ['miere'],
    })
  })

  it('keeps what the list offers', () => {
    expect(
      keepOffered(filters, { categories: ['miere', 'ceaiuri'], priceBands: PRICE_BANDS }),
    ).toEqual(filters)
  })
})
