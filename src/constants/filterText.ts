import type { PriceBandId } from '../types'

/** The filters above a shelf or the search results. */
export const FILTER_TEXT = {
  toggle: 'Filtre',
  toggleWithCount: (count: number) => `Filtre (${count})`,
  text: 'Caută pe raft',
  textPlaceholder: 'ex. afine',
  categories: 'Categorie',
  price: 'Preț',
  anyPrice: 'Orice preț',
  priceBand: {
    'pana-la-25': 'până la 25 lei',
    '25-50': '25–50 lei',
    '50-100': '50–100 lei',
    'peste-100': 'peste 100 lei',
  } satisfies Record<PriceBandId, string>,
  checkMark: '✓',
  inStockOnly: 'Doar ce e în stoc',
  clear: 'Șterge filtrele',
  noMatches: 'Niciun produs nu se potrivește filtrelor.',
} as const
