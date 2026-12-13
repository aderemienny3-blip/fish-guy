'use client'

import { useRouter } from 'next/navigation'
import { DEFAULT_SORT, SORTS, type SortKey } from '@/lib/shop/sort'

/**
 * Sort and "in stock only" for the shop and category pages.
 * It is a normal GET form, so it also works without JavaScript; with JavaScript the page updates as soon as a choice changes,
 * without a full reload (so the music keeps playing).
 */
export function ShopControls({
  basePath,
  keep = {},
  sort,
  inStock,
  shown,
}: {
  basePath: string
  /** Other settings to carry along, for example the search words. */
  keep?: Record<string, string>
  sort: SortKey
  inStock: boolean
  shown: number
}) {
  const router = useRouter()

  const apply = (form: HTMLFormElement) => {
    const data = new FormData(form)
    const next = new URLSearchParams()
    for (const [k, v] of Object.entries(keep)) next.set(k, v)
    const s = String(data.get('sort') ?? DEFAULT_SORT)
    if (s !== DEFAULT_SORT) next.set('sort', s)
    if (data.get('stock') === '1') next.set('stock', '1')
    const qs = next.toString()
    router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false })
  }

  return (
    <form
      key={`${sort}-${inStock}`}
      className="shop-controls"
      method="get"
      action={basePath}
      onSubmit={(e) => { e.preventDefault(); apply(e.currentTarget) }}
    >
      {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <p className="shop-count" role="status">{shown} {shown === 1 ? 'product' : 'products'}</p>
      <label className="shop-control">
        <span>Sort by</span>
        <select name="sort" defaultValue={sort} onChange={(e) => apply(e.currentTarget.form!)}>
          {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
      </label>
      <label className="shop-control shop-check">
        <input type="checkbox" name="stock" value="1" defaultChecked={inStock} onChange={(e) => apply(e.currentTarget.form!)} />
        <span>In stock only</span>
      </label>
      <noscript><button type="submit" className="button button-outline">Apply</button></noscript>
    </form>
  )
}
