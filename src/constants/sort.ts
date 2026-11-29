/** The orders a product list can be shown in; the first keeps the list's own order. */
export const SORT_IDS = [
  'recomandat',
  'pret-crescator',
  'pret-descrescator',
  'nume',
  'noi',
] as const

export const DEFAULT_SORT = 'recomandat' satisfies (typeof SORT_IDS)[number]
