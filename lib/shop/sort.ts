/** Sorting and stock filter for the shop and category pages. Pure functions so they can be tested. */

export const SORTS = [
  { key: 'category', label: 'Category' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
  { key: 'name', label: 'Name: A to Z' },
] as const

export type SortKey = (typeof SORTS)[number]['key']
export const DEFAULT_SORT: SortKey = 'category'

/** Anything unknown in the address bar falls back to the default order. */
export function parseSort(value: string | string[] | undefined): SortKey {
  const v = Array.isArray(value) ? value[0] : value
  return SORTS.some((s) => s.key === v) ? (v as SortKey) : DEFAULT_SORT
}

export function parseInStock(value: string | string[] | undefined): boolean {
  return (Array.isArray(value) ? value[0] : value) === '1'
}

type Sortable = { name: string; priceKobo: number }

/** Returns a new array. "category" keeps the order the products arrive in (category, then name). */
export function sortProducts<T extends Sortable>(items: T[], key: SortKey): T[] {
  const list = [...items]
  if (key === 'price-asc') return list.sort((a, b) => a.priceKobo - b.priceKobo || a.name.localeCompare(b.name))
  if (key === 'price-desc') return list.sort((a, b) => b.priceKobo - a.priceKobo || a.name.localeCompare(b.name))
  if (key === 'name') return list.sort((a, b) => a.name.localeCompare(b.name))
  return list
}
