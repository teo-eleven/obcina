// The pages after ordering, where Stripe also sends the buyer back: /comanda/succes and /comanda/anulata.

export const ORDER_PLACED_TEXT = {
  title: 'Comanda ta',
  thanks: 'Mulțumim pentru comandă!',
  loading: 'Se încarcă comanda…',
  error: 'Nu am putut încărca comanda. Verifică conexiunea și încearcă din nou.',
  notFound: 'Nu am găsit comanda aceasta în contul tău.',
  paid: 'Plata e confirmată. Pregătim pachetul.',
  placed: 'Am primit comanda. Plătești curierului, la livrare.',
  outOfStock:
    'Plata e confirmată, dar un produs s-a terminat chiar înainte. Te contactăm pe email pentru înlocuire sau banii înapoi.',
  waiting: 'Așteptăm confirmarea plății. Durează de obicei câteva secunde.',
  late: 'Confirmarea plății întârzie. Dacă ai plătit, nu plăti din nou: comanda se actualizează singură.',
  expired: 'Comanda a expirat fără plată. Nu s-a luat niciun ban.',
  checkAgain: 'Verifică din nou',
  myOrders: 'Comenzile mele',
} as const

export const PAYMENT_CANCELLED_TEXT = {
  title: 'Plata nu s-a făcut',
  message: 'Ai ieșit din pagina de plată. Nu s-a luat niciun ban, iar coșul a rămas cum era.',
  tryAgain: 'Înapoi la plată',
} as const
