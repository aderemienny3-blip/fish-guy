import '@/components/shop/shop-extras.css'
import { FooterContact } from '@/components/legal/footer-contact'
import Image from 'next/image'
import Link from 'next/link'
import { Disc3 } from 'lucide-react'
import { BottomNav, SiteHeaderBar } from '@/components/nav/site-nav'
import { getNavCategories } from '@/lib/shop/nav'
import { getSiteFlags } from '@/lib/site-flags'
import { fmt12 } from '@/lib/admin/format'

export async function SiteHeader() {
  const [flags, categories] = await Promise.all([getSiteFlags(), getNavCategories()])
  const hours = `Open ${fmt12(flags.openMinute)} – ${fmt12(flags.closeMinute)}`
  return <SiteHeaderBar music={flags.music} categories={categories} hours={hours} />
}

/** Quick links along the bottom of the screen on phones. Hidden by CSS on wider screens. */
export async function SiteBottomNav() {
  const flags = await getSiteFlags()
  return <BottomNav music={flags.music} />
}

export async function SiteFooter() {
  const flags = await getSiteFlags()
  const music = flags.music
  return (
    <footer className="site-footer">
      <Link href="/" className="footer-brand" aria-label="Fish Guy home">
        <Image src="/brand/fish-guy-logo.svg" alt="" width={96} height={100} unoptimized />
      </Link>
      <p>{music ? "Frozen food for Lagos. Independent sounds for the kitchen." : "Frozen food for Lagos."}</p>
      <p className="footer-hours">Open {fmt12(flags.openMinute)} – {fmt12(flags.closeMinute)}</p>
      <FooterContact />
      <div className="footer-groups">
        <div className="footer-group">
          <h2 className="footer-heading">Shop &amp; help</h2>
          <nav className="footer-links" aria-label="Shop and company links">
            <Link href="/shop">Shop</Link>
            <Link href="/account">My account</Link>
            <Link href="/student">Student discount</Link>
            <Link href="/business">Order for your business</Link>
            <Link href="/bulk">Bulk and event orders</Link>
            <Link href="/delivery-refunds">Delivery &amp; refunds</Link>
            <Link href="/faq">Questions</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/privacy">Privacy</Link>
          </nav>
        </div>
        {music && (
          <div className="footer-group">
            <h2 className="footer-heading">Fish Guy Sounds</h2>
            <nav className="footer-links" aria-label="Fish Guy Sounds links">
              <Link href="/sounds">Sounds</Link>
              <Link href="/library">My library</Link>
              <Link href="/artist/login">Artist sign in</Link>
              <Link href="/label/login">Label sign in</Link>
              <Link href="/advertise">Advertise your music</Link>
              <Link href="/sounds/apply">Artist application</Link>
              <Link href="/sync">License music</Link>
              <Link href="/report-track">Report a copyright issue</Link>
            </nav>
          </div>
        )}
      </div>
    </footer>
  )
}

export function CoverArtwork({ src, alt, className = '' }: { src: string | null; alt: string; className?: string }) {
  return (
    <div className={`cover-art ${className}`}>
      {src ? (
        <Image src={src} alt={alt} fill sizes="(max-width: 640px) 45vw, 240px" unoptimized />
      ) : (
        <div className="cover-art-empty" role="img" aria-label={`${alt} (image not uploaded yet)`}>
          <Disc3 aria-hidden="true" />
          <span>Artwork pending</span>
        </div>
      )}
    </div>
  )
}
