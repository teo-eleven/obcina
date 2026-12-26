import { EMPTIED_ORDERS_KEPT, EMPTIED_ORDERS_STORAGE_KEY } from '../../constants'

// Which orders already emptied the cart, so opening the page of one again never empties a new cart.

function read(): readonly string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(EMPTIED_ORDERS_STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

export const hasEmptiedCart = (orderId: string): boolean => read().includes(orderId)

export function noteEmptiedCart(orderId: string): void {
  try {
    const next = [orderId, ...read()].slice(0, EMPTIED_ORDERS_KEPT)
    localStorage.setItem(EMPTIED_ORDERS_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Storage refused: the age of the order still limits it.
  }
}
