/** Product search used by the header search box and the shop page. Plain text matching on real products only. */

export const MAX_QUERY_LENGTH = 60

/** Trim, collapse spaces and cap the length so a pasted paragraph can't become a query. */
export function normalizeQuery(raw: string | undefined | null): string {
  if (!raw) return ''
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_LENGTH)
}

type Searchable = { name: string; category: string | null; description: string | null }

/** Every word typed must appear somewhere in the name, category or description. Case does not matter. */
export function matchesQuery(p: Searchable, query: string): boolean {
  const terms = normalizeQuery(query).toLowerCase().split(' ').filter(Boolean)
  if (terms.length === 0) return true
  const haystack = `${p.name} ${p.category ?? ''} ${p.description ?? ''}`.toLowerCase()
  return terms.every((t) => haystack.includes(t))
}
