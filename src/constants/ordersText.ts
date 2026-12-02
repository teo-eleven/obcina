// The /cont/comenzi page's text (team rule: UI text lives in constants/).
import type { OrderStatus } from '../types'

export const ORDERS_TEXT = {
  title: 'Comenzile mele',
  list: 'Comenzile tale',
  none: 'Nu ai încă nicio comandă.',
  loading: 'Se încarcă comenzile…',
  error: 'Nu am putut încărca comenzile. Verifică conexiunea și încearcă din nou.',
  backToAccount: 'Înapoi la cont',
  placedOn: (date: string) => `Comanda din ${date}`,
  total: (price: string) => `Total: ${price}`,
}

export const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  pending: 'Așteaptă plata',
  paid: 'Plătită',
  shipped: 'Trimisă',
  delivered: 'Livrată',
  expired: 'Expirată',
}
