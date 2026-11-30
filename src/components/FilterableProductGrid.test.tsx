import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { TEXT_SAVE_DELAY_MS } from '../constants'
import { SEED_PRODUCTS } from '../constants/seedProducts'
import { renderWithRouter } from '../test/renderWithRouter'
import type { Product } from '../types'
import { FilterableProductGrid } from './FilterableProductGrid'

function renderGrid(products: readonly Product[], options = {}) {
  const user = userEvent.setup()
  render(
    <MemoryRouter>
      <FilterableProductGrid products={products} {...options} />
    </MemoryRouter>,
  )
  return { user }
}

const shownNames = () =>
  within(screen.getByRole('list', { name: 'Produse' }))
    .getAllByRole('heading')
    .map((heading) => heading.textContent)

const jams = SEED_PRODUCTS.filter((p) => p.category === 'dulceturi')

describe('FilterableProductGrid', () => {
  it('says how many products are shown, and updates it as filters change', async () => {
    const { user } = renderGrid(SEED_PRODUCTS, { showsCategories: true })
    // The first status is the count; the cards below have their own (stock, add to cart).
    const [count] = screen.getAllByRole('status')
    if (!count) throw new Error('No count')
    expect(count).toHaveTextContent(`${SEED_PRODUCTS.length}`)

    await user.click(screen.getByRole('checkbox', { name: 'Miere' }))

    const honey = SEED_PRODUCTS.filter((p) => p.category === 'miere')
    expect(count).toHaveTextContent(`${honey.length} produse`)
    expect(shownNames()).toEqual(honey.map((p) => p.name))
  })

  it('narrows a shelf by text without diacritics, by price and to what is in stock', async () => {
    const { user } = renderGrid(SEED_PRODUCTS, { showsText: true })
    expect(screen.queryByRole('group', { name: 'Categorie' })).not.toBeInTheDocument()

    await user.type(screen.getByRole('searchbox', { name: 'Caută pe raft' }), 'catina')
    expect(shownNames()).toEqual(['Dulceață de cătină'])

    await user.clear(screen.getByRole('searchbox', { name: 'Caută pe raft' }))
    await user.click(screen.getByRole('checkbox', { name: 'Doar ce e în stoc' }))
    expect(shownNames()).not.toContain(
      jams.find((p) => p.kind === 'product' && p.stock === 0)?.name,
    )

    const priceGroup = screen.getByRole('group', { name: 'Preț' })
    const [, firstBand] = within(priceGroup).getAllByRole('radio')
    if (!firstBand) throw new Error('No price band offered')
    await user.click(firstBand)
    expect(firstBand).toBeChecked()
    expect(screen.getByRole('button', { name: 'Filtre (2)' })).toBeInTheDocument()
  })

  it('offers to clear the filters when nothing matches', async () => {
    const { user } = renderGrid(jams, { showsText: true })

    await user.type(screen.getByRole('searchbox', { name: 'Caută pe raft' }), 'ciocolata')
    expect(screen.queryByRole('list', { name: 'Produse' })).not.toBeInTheDocument()
    expect(screen.getByText('Niciun produs nu se potrivește filtrelor.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Șterge filtrele' }))

    expect(shownNames()).toHaveLength(jams.length)
    expect(screen.getByRole('searchbox', { name: 'Caută pe raft' })).toHaveValue('')
    // The clicked button is gone; focus waits at the top of the list, not on <body>.
    expect(document.activeElement).not.toBe(document.body)
  })

  it('folds the filters behind a button that says whether they are open', async () => {
    const { user } = renderGrid(jams)
    const toggle = screen.getByRole('button', { name: 'Filtre' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    const panel = document.getElementById(toggle.getAttribute('aria-controls') ?? '')
    expect(panel).toContainElement(screen.getByRole('checkbox', { name: 'Doar ce e în stoc' }))
  })

  it('orders the shown products as chosen, and keeps the order when filters are cleared', async () => {
    const { user } = renderGrid(SEED_PRODUCTS, { showsText: true })
    const sort = screen.getByRole('combobox', { name: 'Ordonează' })

    await user.selectOptions(sort, 'Preț: de la mic la mare')
    const prices = () =>
      shownNames().map((name) => SEED_PRODUCTS.find((p) => p.name === name)?.priceBani ?? 0)
    expect(prices()).toEqual(prices().toSorted((a, b) => a - b))

    await user.click(screen.getByRole('checkbox', { name: 'Doar ce e în stoc' }))
    await user.click(screen.getByRole('button', { name: 'Șterge filtrele' }))
    expect(sort).toHaveValue('pret-crescator')
    expect(prices()).toEqual(prices().toSorted((a, b) => a - b))
  })

  it('opens with the filters and order a copied link holds', () => {
    renderWithRouter(
      [{ path: '/', element: <FilterableProductGrid products={SEED_PRODUCTS} showsCategories /> }],
      '/?categorie=miere&stoc=da&ordine=pret-descrescator',
    )

    expect(screen.getByRole('checkbox', { name: 'Miere' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Doar ce e în stoc' })).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Ordonează' })).toHaveValue('pret-descrescator')
    const honey = SEED_PRODUCTS.filter((p) => p.category === 'miere')
    expect(shownNames()).toHaveLength(
      honey.filter((p) => p.kind !== 'product' || p.stock > 0).length,
    )
  })

  it('writes each change into the URL in place, keeping the search query', async () => {
    const user = userEvent.setup()
    const { router } = renderWithRouter(
      [{ path: '/', element: <FilterableProductGrid products={SEED_PRODUCTS} showsText /> }],
      '/?q=miere',
    )
    const entries = () => router.state.historyAction

    await user.type(screen.getByRole('searchbox', { name: 'Caută pe raft' }), 'tei')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Ordonează' }), 'Nume: A–Z')

    expect(router.state.location.search).toBe('?q=miere&text=tei&ordine=nume')
    expect(screen.getByRole('searchbox', { name: 'Caută pe raft' })).toHaveValue('tei')
    // Replaced, not pushed: Back leaves the list instead of undoing one checkbox at a time.
    expect(entries()).toBe('REPLACE')

    await user.click(screen.getByRole('checkbox', { name: 'Doar ce e în stoc' }))
    await user.click(screen.getByRole('button', { name: 'Șterge filtrele' }))
    expect(router.state.location.search).toBe('?q=miere&ordine=nume')
  })

  it('keeps every change made before the list redraws', async () => {
    const { router } = renderWithRouter(
      [{ path: '/', element: <FilterableProductGrid products={SEED_PRODUCTS} showsCategories /> }],
      '/',
    )

    // The router applies each URL change a moment later; a fast visitor (or a slow phone) can
    // tick a second chip and pick an order in between, and none of it may undo the first tick.
    // Native events, outside act(): React must not redraw between them, as in a real browser.
    screen.getByRole('checkbox', { name: 'Miere' }).click()
    screen.getByRole('checkbox', { name: 'Dulcețuri și gemuri' }).click()
    const sort = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ordonează' })
    sort.value = 'pret-descrescator'
    sort.dispatchEvent(new Event('change', { bubbles: true }))

    await waitFor(() =>
      expect(router.state.location.search).toBe(
        '?categorie=miere&categorie=dulceturi&ordine=pret-descrescator',
      ),
    )
  })

  it('lets a URL from elsewhere win over a write still on its way', async () => {
    const user = userEvent.setup()
    const { router } = renderWithRouter(
      [{ path: '/', element: <FilterableProductGrid products={SEED_PRODUCTS} showsCategories /> }],
      '/',
    )

    screen.getByRole('checkbox', { name: 'Miere' }).click()
    await act(() => router.navigate('/?ordine=nume'))
    await user.click(screen.getByRole('checkbox', { name: 'Dulcețuri și gemuri' }))

    expect(router.state.location.search).toBe('?categorie=dulceturi&ordine=nume')
  })

  it('does not save the text typed on one shelf onto the next one', async () => {
    const user = userEvent.setup()
    const { router } = renderWithRouter(
      [{ path: '/:shelf', element: <FilterableProductGrid products={SEED_PRODUCTS} showsText /> }],
      '/miere',
    )

    await user.type(screen.getByRole('searchbox', { name: 'Caută pe raft' }), 'tei')
    await act(() => router.navigate('/ceaiuri'))
    await act(() => new Promise((resolve) => setTimeout(resolve, TEXT_SAVE_DELAY_MS * 2)))

    expect(router.state.location.search).toBe('')
    expect(screen.getByRole('searchbox', { name: 'Caută pe raft' })).toHaveValue('')
  })

  it('filters at each keystroke but writes the text to the URL only after a pause', async () => {
    const user = userEvent.setup()
    const { router } = renderWithRouter(
      [{ path: '/', element: <FilterableProductGrid products={SEED_PRODUCTS} showsText /> }],
      '/',
    )

    await user.type(screen.getByRole('searchbox', { name: 'Caută pe raft' }), 'catina')

    expect(shownNames()).toEqual(['Dulceață de cătină'])
    // Safari refuses more than ~100 history updates in 30 s: not one per keystroke.
    expect(router.state.location.search).toBe('')
    await waitFor(() => expect(router.state.location.search).toBe('?text=catina'))
  })
})
