import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CAMPAIGN_TEXT, FREE_SHIPPING_THRESHOLD_BANI } from '../constants'
import { shippingCost } from '../utils'
import { FreeShippingProgress } from './FreeShippingProgress'

describe('FreeShippingProgress', () => {
  it('says how much is missing, down to the last ban', () => {
    const { rerender } = render(<FreeShippingProgress subtotal={11300} />)
    expect(screen.getByText(/Mai adaugă produse de 87,00\slei/)).toBeInTheDocument()

    rerender(<FreeShippingProgress subtotal={FREE_SHIPPING_THRESHOLD_BANI - 1} />)
    expect(screen.getByText(/Mai adaugă produse de 0,01\slei/)).toBeInTheDocument()
  })

  it.each([FREE_SHIPPING_THRESHOLD_BANI, FREE_SHIPPING_THRESHOLD_BANI * 3])(
    'promises free delivery at %i bani, where the shop charges none',
    (subtotal) => {
      render(<FreeShippingProgress subtotal={subtotal} />)

      expect(shippingCost(subtotal)).toBe(0)
      expect(screen.getByText(CAMPAIGN_TEXT.reached)).toBeInTheDocument()
    },
  )

  it('shows nothing when no product in the cart can be bought', () => {
    const { container } = render(<FreeShippingProgress subtotal={0} />)

    expect(container).toBeEmptyDOMElement()
  })
})
