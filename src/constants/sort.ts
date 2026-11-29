/** The orders a product list can be shown in; the first keeps the list's own order. */
export const SORT_IDS = [
  'recomandat',
  'pret-crescator',
  'pret-descrescator',
  'nume',
  'noi',
] as const

export type SortId = (typeof SORT_IDS)[number]

export const DEFAULT_SORT: SortId = 'recomandat'

/** Narrows any text (a select's value, later a URL parameter) to a known sort, or the default. */
export function toSortId(value: string): SortId {
  return SORT_IDS.find((id) => id === value) ?? DEFAULT_SORT
}
