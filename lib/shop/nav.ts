import { db } from '@/lib/db'
import { slugifyCategory } from './format'

export type NavCategory = { label: string; slug: string }

let memo: { at: number; value: NavCategory[] } | null = null
const TTL_MS = 60_000

/**
 * Categories for the header menu: only categories that have at least one active product.
 * Cached for a minute in memory so the header does not hit the database on every page.
 * If the lookup fails the menu simply has no categories; the rest of the header still works.
 */
export async function getNavCategories(): Promise<NavCategory[]> {
  if (memo && Date.now() - memo.at < TTL_MS) return memo.value
  try {
    const rows = await db.product.findMany({
      where: { active: true, isAddOn: false, category: { not: null } },
      select: { category: true },
      distinct: ['category'],
      orderBy: { category: 'asc' },
    })
    const seen = new Set<string>()
    const value: NavCategory[] = []
    for (const r of rows) {
      if (!r.category) continue
      const slug = slugifyCategory(r.category)
      if (!slug || seen.has(slug)) continue
      seen.add(slug)
      value.push({ label: r.category, slug })
    }
    memo = { at: Date.now(), value }
    return value
  } catch {
    return memo?.value ?? []
  }
}
