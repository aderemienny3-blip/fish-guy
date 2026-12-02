'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

/** A heading and a row that scrolls sideways. Arrows for mouse users; swipe on phones. */
export function Shelf({ id, eyebrow, title, note, href, hrefLabel = 'Show all', children }: {
  id?: string; eyebrow?: string; title: string; note?: string; href?: string; hrefLabel?: string; children: React.ReactNode
}) {
  const row = useRef<HTMLDivElement>(null)
  const scroll = (dir: 1 | -1) => { const el = row.current; if (el) el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.85), behavior: 'smooth' }) }
  const heading = `${id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-title`

  return (
    <section className="section-block shelf" id={id} aria-labelledby={heading}>
      <div className="section-heading">
        <div>{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h2 id={heading}>{title}</h2></div>
        <div className="shelf-tools">
          {href ? <Link href={href} className="text-link">{hrefLabel}</Link> : note ? <span className="text-link">{note}</span> : null}
          <button type="button" className="shelf-arrow" onClick={() => scroll(-1)} aria-label={`Scroll ${title} left`}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className="shelf-arrow" onClick={() => scroll(1)} aria-label={`Scroll ${title} right`}><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
      <div className="shelf-row" ref={row} role="list">{children}</div>
    </section>
  )
}

export function ShelfItem({ children }: { children: React.ReactNode }) {
  return <div className="shelf-item" role="listitem">{children}</div>
}
