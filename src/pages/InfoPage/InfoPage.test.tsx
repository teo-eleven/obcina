import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { INFO_LINKS, INFO_NAV_LABEL } from '../../constants'
import { routes } from '../../routes'
import { renderWithRouter } from '../../test/renderWithRouter'

describe('information pages', () => {
  it.each(INFO_LINKS)('opens $to from the footer, with its own title', async ({ to, label }) => {
    const { router } = renderWithRouter(routes, '/')
    const footer = screen.getByRole('contentinfo')
    const links = within(footer).getByRole('navigation', { name: INFO_NAV_LABEL })
    await userEvent.click(within(links).getByRole('link', { name: label }))

    expect(await screen.findByRole('heading', { level: 1, name: label })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(to)
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    await waitFor(() => expect(document.title).toBe(`${label} — Obcina`))
  })

  it('says the delivery prices the shop charges', async () => {
    renderWithRouter(routes, '/livrare')

    expect(
      await screen.findByText(/Costă 19,99\slei, iar de la 200,00\slei e gratuit/),
    ).toBeVisible()
  })
})
