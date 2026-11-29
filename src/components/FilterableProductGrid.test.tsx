import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { SEED_PRODUCTS } from '../constants/seedProducts'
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
})
