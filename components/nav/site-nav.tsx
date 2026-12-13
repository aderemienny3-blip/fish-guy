'use client'

import { Suspense, useEffect, useId, useRef, useState } from 'react'
import type { RefObject } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ChevronDown, House, Menu, Music2, Search, ShoppingBag, Store, User, X } from 'lucide-react'
import { CartDrawer } from '@/components/shop/cart-drawer'
import { useCart } from '@/components/shop/cart'
import { PlayMusicButton } from '@/components/music/play-music-button'
import { normalizeQuery } from '@/lib/shop/search'
import type { NavCategory } from '@/lib/shop/nav'

/**
 * Site navigation: the sticky header, the slide-in menu and the bottom bar on phones.
 *
 * Every link here is a next/link (or a button), never a plain <a href>, so moving between pages
 * never reloads the site and never interrupts the music.
 */

type HeaderProps = { music: boolean; categories: NavCategory[]; hours: string }

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

/* ───────────── Search ───────────── */

function SearchForm({ inputRef, current }: { inputRef?: RefObject<HTMLInputElement | null>; current: string }) {
  const router = useRouter()
  const id = useId()
  return (
    // action + method make it work even before JavaScript has loaded; onSubmit upgrades it to a soft navigation.
    <form
      key={current}
      className="hdr-search-form"
      role="search"
      action="/shop"
      method="get"
      onSubmit={(e) => {
        e.preventDefault()
        const q = normalizeQuery(String(new FormData(e.currentTarget).get('q') ?? ''))
        router.push(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop')
        ;(document.activeElement as HTMLElement | null)?.blur() // lowers the phone keyboard
      }}
    >
      <label htmlFor={id} className="visually-hidden">Search products</label>
      <input id={id} ref={inputRef} name="q" type="search" defaultValue={current} placeholder="Search products" maxLength={60} autoComplete="off" enterKeyHint="search" />
      <button type="submit" aria-label="Search"><Search aria-hidden="true" /></button>
    </form>
  )
}

/** Reads the current ?q= so the box shows what was searched. Needs a Suspense boundary, see HeaderSearch. */
function SearchWithQuery({ inputRef }: { inputRef: RefObject<HTMLInputElement | null> }) {
  const pathname = usePathname()
  const params = useSearchParams()
  const current = pathname === '/shop' ? normalizeQuery(params.get('q')) : ''
  return <SearchForm inputRef={inputRef} current={current} />
}

function HeaderSearch({ inputRef }: { inputRef: RefObject<HTMLInputElement | null> }) {
  return (
    <Suspense fallback={<SearchForm current="" />}>
      <SearchWithQuery inputRef={inputRef} />
    </Suspense>
  )
}

/* ───────────── Categories dropdown (desktop) ───────────── */

function CategoriesMenu({ categories, pathname }: { categories: NavCategory[]; pathname: string }) {
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt === pathname // closes by itself when the page changes
  const wrap = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const close = () => setOpenAt(null)

  useEffect(() => {
    if (!open) return
    const outside = (e: Event) => { if (!wrap.current?.contains(e.target as Node)) setOpenAt(null) }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpenAt(null); button.current?.focus() }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="hdr-cats" ref={wrap}>
      <button
        ref={button}
        type="button"
        className={`hdr-link hdr-cats-button ${isActive(pathname, '/category') ? 'is-current' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpenAt(open ? null : pathname)}
      >
        Categories <ChevronDown aria-hidden="true" />
      </button>
      <div id={id} className="hdr-cats-panel" hidden={!open}>
        <Link href="/shop" onClick={close}>All products</Link>
        {categories.map((c) => (
          <Link key={c.slug} href={`/category/${c.slug}`} onClick={close} aria-current={pathname === `/category/${c.slug}` ? 'page' : undefined}>{c.label}</Link>
        ))}
      </div>
    </div>
  )
}

/* ───────────── Slide-in menu (tablet and phone) ───────────── */

function MenuDialog({ open, onClose, music, categories, hours }: { open: boolean; onClose: () => void } & HeaderProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  // Stop the page behind the menu from scrolling.
  useEffect(() => {
    if (!open) return
    document.documentElement.classList.add('nav-locked')
    return () => document.documentElement.classList.remove('nav-locked')
  }, [open])

  const link = (href: string, label: string) => (
    <Link href={href} onClick={onClose} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>
  )

  return (
    <dialog ref={ref} className="mnav" aria-label="Menu" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="mnav-panel">
        <div className="mnav-top">
          <Link href="/" className="mnav-brand" aria-label="Fish Guy home" onClick={onClose}>
            <Image src="/brand/fish-guy-horizontal.svg" alt="" width={110} height={30} unoptimized />
          </Link>
          <button type="button" className="hdr-icon" aria-label="Close menu" onClick={onClose}><X aria-hidden="true" /></button>
        </div>

        <nav aria-label="Menu">
          <div className="mnav-group">
            <p className="mnav-heading">Shop</p>
            {link('/shop', 'All products')}
            {categories.map((c) => (
              <Link key={c.slug} href={`/category/${c.slug}`} onClick={onClose} aria-current={pathname === `/category/${c.slug}` ? 'page' : undefined} className="mnav-sub">{c.label}</Link>
            ))}
          </div>
          <div className="mnav-group">
            <p className="mnav-heading">For business</p>
            {link('/business', 'Business & Wholesale')}
            {link('/bulk', 'Bulk Orders')}
          </div>
          {music && (
            <div className="mnav-group">
              <p className="mnav-heading">Music</p>
              {link('/sounds', 'Fish Guy Sounds')}
              {link('/library', 'My library')}
            </div>
          )}
          <div className="mnav-group">
            <p className="mnav-heading">Your account</p>
            {link('/account', 'Account')}
            {link('/orders', 'Orders')}
            {link('/student', 'Student discount')}
          </div>
          <div className="mnav-group">
            <p className="mnav-heading">Help</p>
            {link('/delivery-refunds', 'Delivery & refunds')}
            {link('/faq', 'Questions')}
            {link('/contact', 'Contact')}
          </div>
        </nav>

        <p className="mnav-hours"><span className="hdr-status-dot" aria-hidden="true" />{hours}</p>
      </div>
    </dialog>
  )
}

/* ───────────── Header ───────────── */

export function SiteHeaderBar({ music, categories, hours }: HeaderProps) {
  const pathname = usePathname()
  const [menuAt, setMenuAt] = useState<string | null>(null)
  const menuOpen = menuAt === pathname // closes by itself when the page changes
  const [searchPref, setSearchPref] = useState<{ path: string; open: boolean } | null>(null)
  const searchDefault = pathname === '/' || pathname === '/shop' // open where people look for things
  const searchOpen = searchPref && searchPref.path === pathname ? searchPref.open : searchDefault
  const searchInput = useRef<HTMLInputElement>(null)
  const searchId = useId()

  // On phones and tablets the header slides away while reading down the page and returns as soon as you scroll up.
  // The bottom bar keeps Home, Shop, Account and Cart in reach meanwhile. CSS ignores this on wide screens.
  const [tucked, setTucked] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    let queued = false
    const onScroll = () => {
      if (queued) return
      queued = true
      requestAnimationFrame(() => {
        const y = window.scrollY
        if (y < 80) setTucked(false)
        else if (y - last > 6) setTucked(true)
        else if (last - y > 6) setTucked(false)
        last = y
        queued = false
      })
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const toggleSearch = () => {
    const next = !searchOpen
    setSearchPref({ path: pathname, open: next })
    if (next) requestAnimationFrame(() => searchInput.current?.focus())
  }

  return (
    <header className="hdr" data-tucked={tucked}>
      <div className="hdr-inner">
        <button type="button" className="hdr-icon hdr-menu-button" aria-label="Open menu" aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => setMenuAt(pathname)}>
          <Menu aria-hidden="true" />
        </button>

        <Link href="/" className="hdr-brand" aria-label="Fish Guy home">
          <Image src="/brand/fish-guy-horizontal.svg" alt="" width={125} height={34} priority unoptimized />
        </Link>

        <nav className="hdr-nav" aria-label="Main">
          <Link href="/shop" className="hdr-link" aria-current={pathname === '/shop' ? 'page' : undefined}>Shop</Link>
          {categories.length > 0 && <CategoriesMenu categories={categories} pathname={pathname} />}
          <Link href="/business" className="hdr-link" aria-current={isActive(pathname, '/business') ? 'page' : undefined}>Business &amp; Wholesale</Link>
          <Link href="/bulk" className="hdr-link" aria-current={isActive(pathname, '/bulk') ? 'page' : undefined}>Bulk Orders</Link>
          {music && <Link href="/sounds" className="hdr-link" aria-current={isActive(pathname, '/sounds') ? 'page' : undefined}>Sounds</Link>}
        </nav>

        <div id={searchId} className="hdr-search" data-open={searchOpen}>
          <HeaderSearch inputRef={searchInput} />
        </div>

        <div className="hdr-tools">
          <button type="button" className="hdr-icon hdr-search-toggle" aria-label="Search products" aria-expanded={searchOpen} aria-controls={searchId} onClick={toggleSearch}>
            <Search aria-hidden="true" />
          </button>
          {music && <PlayMusicButton variant="header" />}
          <Link href="/account" className="hdr-icon hdr-account" aria-label="Account" aria-current={isActive(pathname, '/account') ? 'page' : undefined}>
            <User aria-hidden="true" />
            <span className="hdr-label" aria-hidden="true">Account</span>
          </Link>
          <CartDrawer />
        </div>
      </div>

      <MenuDialog open={menuOpen} onClose={() => setMenuAt(null)} music={music} categories={categories} hours={hours} />
    </header>
  )
}

/* ───────────── Bottom bar (phones) ───────────── */

export function BottomNav({ music }: { music: boolean }) {
  const pathname = usePathname()
  const { count, isOpen, setOpen } = useCart()
  const items: { href: string; label: string; icon: typeof House; current: boolean }[] = [
    { href: '/', label: 'Home', icon: House, current: pathname === '/' },
    { href: '/shop', label: 'Shop', icon: Store, current: isActive(pathname, '/shop') || isActive(pathname, '/category') },
    ...(music ? [{ href: '/sounds', label: 'Sounds', icon: Music2, current: isActive(pathname, '/sounds') }] : []),
    { href: '/account', label: 'Account', icon: User, current: isActive(pathname, '/account') },
  ]
  return (
    <nav className="bnav" aria-label="Quick navigation">
      {items.map(({ href, label, icon: Icon, current }) => (
        <Link key={href} href={href} className="bnav-item" aria-current={current ? 'page' : undefined}>
          <Icon aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
      <button type="button" className="bnav-item" aria-haspopup="dialog" aria-expanded={isOpen} aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={() => setOpen(true)}>
        <span className="bnav-icon">
          <ShoppingBag aria-hidden="true" />
          {count > 0 && <span className="bnav-badge" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
        </span>
        <span>Cart</span>
      </button>
    </nav>
  )
}
