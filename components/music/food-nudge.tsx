import Link from 'next/link'
import '../marketing.css'

/** A quiet line on music pages that points listeners at the shop. */
export function FoodNudge() {
  return (
    <aside className="food-nudge" aria-label="Fish Guy frozen food">
      <p><strong>Hungry too?</strong> Frozen food, delivered to your door in Lagos.</p>
      <Link className="button button-outline" href="/shop">Shop frozen food</Link>
    </aside>
  )
}
