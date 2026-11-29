import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SEED_PRODUCTS } from '../../constants/seedProducts'
import { fetchCatalogue } from '../../services'
import { renderWithRouter } from '../../test/renderWithRouter'
import { searchRoute } from '.'

vi.mock('../../services/productsRepository')

// The real route: the catalogue is read by its loader before the page shows.
const ROUTES = [{ path: '/cautare', HydrateFallback: () => null, ...searchRoute }]

describe('SearchPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchCatalogue).mockResolvedValue([...SEED_PRODUCTS])
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('lists every product whose name holds the query, with or without diacritics', async () => {
    renderWithRouter(ROUTES, '/cautare?q=dulceata')

    const list = await screen.findByRole('list', { name: 'Produse' })
    const headings = within(list)
      .getAllByRole('heading')
      .map((h) => h.textContent)
    const expected = SEED_PRODUCTS.filter((p) => p.name.startsWith('Dulceață')).length
    expect(headings).toHaveLength(expected)
    expect(headings).toContain('Dulceață de afine')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Căutare')
    expect(screen.getByText('Rezultate pentru „dulceata”')).toBeInTheDocument()
    expect(document.title).toBe('Căutare — Obcina')
  })

  it('says when nothing matches and points to the shelves', async () => {
    renderWithRouter(ROUTES, '/cautare?q=ciocolata')

    expect(await screen.findByText('Nimic pentru „ciocolata”.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Vezi rafturile' })).toHaveAttribute(
      'href',
      '/#categorii',
    )
  })

  it('asks for one more letter, without listing products, when the query is too short', async () => {
    renderWithRouter(ROUTES, '/cautare?q=d')

    expect(await screen.findByText('Scrie cel puțin 2 litere.')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Produse' })).not.toBeInTheDocument()
  })

  it('lists the whole catalogue by name, with a category filter, when there is no query', async () => {
    renderWithRouter(ROUTES, '/cautare')

    const list = await screen.findByRole('list', { name: 'Produse' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(SEED_PRODUCTS.length)
    expect(screen.getByText('Toate produsele din cămară.')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Categorie' })).toBeInTheDocument()
  })

  it('offers a retry when the catalogue cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(fetchCatalogue).mockRejectedValueOnce(new Error('offline'))
    renderWithRouter(ROUTES, '/cautare?q=miere')

    await userEvent.click(await screen.findByRole('button', { name: 'Încearcă din nou' }))

    expect(await screen.findByRole('list', { name: 'Produse' })).toBeInTheDocument()
  })

  it('cuts a very long query from the URL to the length the field accepts', async () => {
    renderWithRouter(ROUTES, `/cautare?q=miere${'x'.repeat(500)}`)

    const echoed = await screen.findByText(/^Rezultate pentru/)
    expect(echoed.textContent?.length).toBeLessThan(130)
  })

  it('starts a new query with fresh filters, so a hidden option cannot stay on', async () => {
    const user = userEvent.setup()
    const { router } = renderWithRouter(ROUTES, '/cautare?q=dulceata')
    await screen.findByRole('list', { name: 'Produse' })
    await user.click(screen.getByRole('checkbox', { name: 'Doar ce e în stoc' }))
    expect(screen.getByRole('button', { name: 'Filtre (1)' })).toBeInTheDocument()

    await act(() => router.navigate('/cautare?q=miere'))

    // The header search opens a URL with only the query, so the filters start fresh.
    expect(screen.getByRole('button', { name: 'Filtre' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Doar ce e în stoc' })).not.toBeChecked()
    // One read for both queries: a new query narrows the catalogue already read.
    expect(fetchCatalogue).toHaveBeenCalledTimes(1)
  })
})
