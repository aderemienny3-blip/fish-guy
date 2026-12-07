import '@/components/shop/shop-extras.css'
import { FooterContact } from '@/components/legal/footer-contact'
import Image from 'next/image'
import Link from 'next/link'
import { Disc3 } from 'lucide-react'
import { CartDrawer } from '@/components/shop/cart-drawer'
import { PlayMusicButton } from '@/components/music/play-music-button'
import { getSiteFlags } from '@/lib/site-flags'
import { fmt12 } from '@/lib/admin/format'

export async function SiteHeader() {
  const flags = await getSiteFlags()
  const music = flags.music
  return (
    <header className="site-header">
      <Link href="/" className="brand-lockup" aria-label="Fish Guy home">
        <span className="brand-wordmark"><strong>FISH GUY</strong></span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <Link href="/shop" className="nav-link">Shop</Link>
        <Link href="/orders" className="nav-link">Orders</Link>
        <Link href="/account" className="nav-link">Account</Link>
        {music && <Link href="/sounds" className="nav-link">Sounds</Link>}
      </nav>
      <div className="header-utilities">
        <span className="store-status"><span className="store-status-dot" aria-hidden="true" />Open {fmt12(flags.openMinute)} – {fmt12(flags.closeMinute)}</span>
        {music && <PlayMusicButton variant="header" />}
        <CartDrawer />
      </div>
    </header>
  )
}

export async function SiteFooter() {
  const music = (await getSiteFlags()).music
  return (
    <footer className="site-footer">
      <Link href="/" className="footer-brand">FISH GUY</Link>
      <p>{music ? "Frozen food for Lagos. Independent sounds for the kitchen." : "Frozen food for Lagos."}</p>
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
