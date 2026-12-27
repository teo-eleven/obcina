// The /cont/comenzi page's text (team rule: UI text lives in constants/).
import type { OrderStatus } from '../types'

export const ORDERS_TEXT = {
  title: 'Comenzile mele',
  list: 'Comenzile tale',
  none: 'Nu ai încă nicio comandă.',
  loading: 'Se încarcă comenzile…',
  error: 'Nu am putut încărca comenzile. Verifică conexiunea și încearcă din nou.',
  backToAccount: 'Înapoi la cont',
  details: 'Vezi comanda',
  detailsOf: (date: string, price: string, status: string) =>
    `Vezi comanda din ${date}, ${price}, ${status.toLowerCase()}`,
  placedOn: (date: string) => `Comanda din ${date}`,
  total: (price: string) => `Total: ${price}`,
}

/** A paid order with a product that ran out meanwhile. */
export const ORDER_OUT_OF_STOCK_TEXT = 'Plătită, fără stoc'

export const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  pending: 'Așteaptă plata',
  placed: 'Înregistrată',
  paid: 'Plătită',
  shipped: 'Trimisă',
  delivered: 'Livrată',
  expired: 'Expirată',
}

/** The /cont/comenzi/<id> page. */
export const ORDER_TEXT = {
  title: 'Detalii comandă',
  loading: 'Se încarcă comanda…',
  error: 'Nu am putut încărca comanda. Verifică conexiunea și încearcă din nou.',
  notFound: 'Nu am găsit comanda aceasta în contul tău.',
  placedOn: 'Plasată pe',
  status: 'Stare',
  payment: 'Plată',
  products: 'Produse',
  address: 'Adresa de livrare',
  backToOrders: 'Înapoi la comenzi',
} as const

export const REFRESH_TEXT = {
  refresh: 'Reîmprospătează',
  busy: 'Se actualizează…',
  done: 'Actualizat acum.',
  error: 'Nu am putut actualiza. Încearcă din nou.',
} as const
