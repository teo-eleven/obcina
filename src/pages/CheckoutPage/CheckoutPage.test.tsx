import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ADDRESS_FIELD_ERRORS, ADDRESS_TEXT, CHECKOUT_TEXT } from '../../constants'
import { renderWithRouter } from '../../test/renderWithRouter'
import type { SavedAddress } from '../../types'
import { CheckoutPage } from './CheckoutPage'

vi.mock('../../services', () => ({
  fetchSavedAddresses: vi.fn(),
  addAddress: vi.fn(async () => undefined),
  updateAddress: vi.fn(async () => undefined),
  deleteAddress: vi.fn(async () => undefined),
}))
const services = await import('../../services')

const ana: SavedAddress = {
  id: '1',
  name: 'Ana Pop',
  phone: '0722123456',
  street: 'Str. Bradului 3',
  city: 'Vama',
  county: 'Suceava',
  postalCode: '727610',
}

function renderPage(saved: readonly SavedAddress[] = [ana]) {
  vi.mocked(services.fetchSavedAddresses).mockResolvedValue([...saved])
  const user = userEvent.setup()
  renderWithRouter([{ path: '/comanda', element: <CheckoutPage /> }], '/comanda')
  return user
}

async function fillAddress(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(ADDRESS_TEXT.name), 'Ion Rusu')
  await user.type(screen.getByLabelText(ADDRESS_TEXT.phone), '+40 744 555 666')
  await user.type(screen.getByLabelText(ADDRESS_TEXT.street), 'Calea Bucovinei 12')
  await user.type(screen.getByLabelText(ADDRESS_TEXT.city), 'Câmpulung Moldovenesc')
  await user.selectOptions(screen.getByLabelText(ADDRESS_TEXT.county), 'Suceava')
  await user.type(screen.getByLabelText(ADDRESS_TEXT.postalCode), '725100')
}

describe('CheckoutPage addresses', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists each saved address as the courier reads it, under one page heading', async () => {
    renderPage()

    const list = await screen.findByRole('list', { name: CHECKOUT_TEXT.addressesList })
    expect(list).toHaveTextContent('Ana Pop')
    expect(list).toHaveTextContent('Vama, Suceava, 727610')
    expect(list).toHaveTextContent('Telefon: 0722123456')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('adds an address after checking it in Romanian, with the phone written one way', async () => {
    const user = renderPage([])
    await user.click(await screen.findByRole('button', { name: ADDRESS_TEXT.add }))

    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.save }))
    expect(screen.getByLabelText(ADDRESS_TEXT.name)).toHaveFocus()
    expect(screen.getByLabelText(ADDRESS_TEXT.county)).toHaveAccessibleDescription(
      ADDRESS_FIELD_ERRORS.county,
    )
    expect(services.addAddress).not.toHaveBeenCalled()

    await fillAddress(user)
    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.save }))

    expect(await screen.findByText(ADDRESS_TEXT.saved)).toBeInTheDocument()
    expect(services.addAddress).toHaveBeenCalledWith('1', {
      name: 'Ion Rusu',
      phone: '0744555666',
      street: 'Calea Bucovinei 12',
      city: 'Câmpulung Moldovenesc',
      county: 'Suceava',
      postalCode: '725100',
    })
    expect(screen.getByRole('list', { name: CHECKOUT_TEXT.addressesList })).toHaveTextContent(
      'Ion Rusu',
    )
  })

  it('changes an address in place, starting from what was saved', async () => {
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Modifică adresa pentru Ana Pop' }))
    const city = screen.getByLabelText(ADDRESS_TEXT.city)
    expect(city).toHaveValue('Vama')

    await user.clear(city)
    await user.type(city, 'Suceava')
    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.save }))

    expect(await screen.findByText(ADDRESS_TEXT.saved)).toBeInTheDocument()
    const { id: _slot, ...fields } = ana
    expect(services.updateAddress).toHaveBeenCalledWith('1', { ...fields, city: 'Suceava' })
    expect(screen.getByRole('list', { name: CHECKOUT_TEXT.addressesList })).toHaveTextContent(
      'Suceava, Suceava, 727610',
    )
  })

  it('moves focus to the form it opens, and keeps the other addresses still meanwhile', async () => {
    const ion = { ...ana, id: '2' as const, name: 'Ion Rusu' }
    const user = renderPage([ana, ion])
    await user.click(await screen.findByRole('button', { name: 'Modifică adresa pentru Ana Pop' }))

    expect(screen.getByRole('heading', { name: ADDRESS_TEXT.editHeading })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Șterge adresa pentru Ion Rusu' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: ADDRESS_TEXT.add })).toBeInTheDocument()
  })

  it('takes the next free slot when another tab took this one meanwhile', async () => {
    vi.mocked(services.addAddress).mockRejectedValueOnce(new Error('permission-denied'))
    const user = renderPage([ana])
    vi.mocked(services.fetchSavedAddresses).mockResolvedValueOnce([
      ana,
      { ...ana, id: '2', name: 'Din alt tab' },
    ])
    await user.click(await screen.findByRole('button', { name: ADDRESS_TEXT.add }))
    await fillAddress(user)

    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.save }))

    expect(await screen.findByText(ADDRESS_TEXT.saved)).toBeInTheDocument()
    expect(vi.mocked(services.addAddress).mock.calls.map(([slot]) => slot)).toEqual(['2', '3'])
    const list = screen.getByRole('list', { name: CHECKOUT_TEXT.addressesList })
    expect(list).toHaveTextContent('Din alt tab')
    expect(list).toHaveTextContent('Ion Rusu')
  })

  it('removes an address and says so', async () => {
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Șterge adresa pentru Ana Pop' }))

    expect(await screen.findByText(ADDRESS_TEXT.removed)).toBeInTheDocument()
    expect(services.deleteAddress).toHaveBeenCalledWith('1')
    expect(screen.getByText(CHECKOUT_TEXT.noAddresses)).toBeInTheDocument()
  })

  it('stops offering a new address at five, and says why', async () => {
    const five = ['1', '2', '3', '4', '5'].map((id) => ({ ...ana, id, name: `Ana ${id}` }))
    renderPage(five as SavedAddress[])

    expect(await screen.findByText(ADDRESS_TEXT.full)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: ADDRESS_TEXT.add })).not.toBeInTheDocument()
  })

  it('keeps what was typed when saving fails, and explains', async () => {
    // Offline: the first try and the retry in the next slot both fail.
    vi.mocked(services.addAddress)
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('offline'))
    const user = renderPage([])
    await user.click(await screen.findByRole('button', { name: ADDRESS_TEXT.add }))
    await fillAddress(user)

    await user.click(screen.getByRole('button', { name: ADDRESS_TEXT.save }))

    expect(await screen.findByText(ADDRESS_TEXT.saveError)).toBeInTheDocument()
    expect(screen.getByLabelText(ADDRESS_TEXT.name)).toHaveValue('Ion Rusu')
  })

  it('keeps the address when removing fails, and explains', async () => {
    vi.mocked(services.deleteAddress).mockRejectedValueOnce(new Error('offline'))
    const user = renderPage()

    await user.click(await screen.findByRole('button', { name: 'Șterge adresa pentru Ana Pop' }))

    expect(await screen.findByText(ADDRESS_TEXT.removeError)).toBeInTheDocument()
    const list = screen.getByRole('list', { name: CHECKOUT_TEXT.addressesList })
    expect(within(list).getByText('Ana Pop')).toBeInTheDocument()
  })

  it('explains a failed read and reads again on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    vi.mocked(services.fetchSavedAddresses)
      .mockRejectedValueOnce(Object.assign(new Error('denied'), { code: 'permission-denied' }))
      .mockResolvedValueOnce([])
    const user = userEvent.setup()
    renderWithRouter([{ path: '/comanda', element: <CheckoutPage /> }], '/comanda')

    expect(await screen.findByText(CHECKOUT_TEXT.addressesError)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Încearcă din nou' }))

    expect(await screen.findByText(CHECKOUT_TEXT.noAddresses)).toBeInTheDocument()
  })
})
