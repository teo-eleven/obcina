// The /comanda page's text (team rule: UI text lives in constants/).
import type { CheckoutErrorCode } from '../types'

export const CHECKOUT_TEXT = {
  title: 'Finalizează comanda',
  addressHeading: 'Adresa de livrare',
  addressesList: 'Adresele tale salvate',
  noAddresses: 'Nu ai încă nicio adresă salvată.',
  addressesLoading: 'Se încarcă adresele…',
  addressesError: 'Nu am putut încărca adresele. Verifică conexiunea și încearcă din nou.',
  deliverHere: 'Livrează la această adresă',
  addressNeeded: 'Adaugă întâi o adresă de livrare.',
  addressUnsaved: 'Salvează întâi adresa pe care o scrii sau renunță la ea.',
  summaryHeading: 'Comanda ta',
  linesList: 'Produsele comandate',
  quantity: (count: number) => `${count} buc.`,
  emptyCart: 'Coșul e gol, deci nu ai ce plăti încă.',
  cartChanged: 'Stocul s-a schimbat între timp. Verifică întâi coșul.',
  pay: (total: string) => `Plătește ${total}`,
  paying: 'Se deschide plata…',
  testMode: 'Magazin demonstrativ: plata e de probă și nu se ia niciun ban.',
  // Shown on the Stripe page, next to the delivery fee.
  delivery: 'Livrare prin curier',
  backToCart: 'Înapoi la coș',
}

/** What went wrong when paying, and what the buyer can do about it. */
export const CHECKOUT_ERROR_TEXT: Record<CheckoutErrorCode, string> = {
  'invalid-request': 'Nu am putut citi comanda. Reîncarcă pagina și încearcă din nou.',
  'too-large': 'Comanda e prea mare. Scoate câteva produse din coș.',
  'signed-out': 'Sesiunea a expirat. Ieși din cont, intră din nou și reia plata.',
  'forbidden-origin': 'Plata se poate face doar de pe site-ul Obcina.',
  'unknown-address': 'Adresa aleasă nu mai există. Reîncarcă pagina și alege alta.',
  'unknown-product': 'Nu mai avem în catalog:',
  'insufficient-stock': 'Nu mai avem destul în stoc din:',
  'order-closed': 'Pagina de plată a expirat. Apasă din nou ca să deschizi una nouă.',
  'already-paid': 'Comanda aceasta e deja plătită. O găsești în cont, la „Comenzile mele”.',
  'too-many-orders': 'Ai încercat de prea multe ori. Mai încearcă peste 10 minute.',
  'server-error': 'Plata nu a putut porni. Nu s-a luat niciun ban. Încearcă din nou.',
  network: 'Nu am putut lua legătura cu magazinul. Verifică conexiunea și încearcă din nou.',
}
