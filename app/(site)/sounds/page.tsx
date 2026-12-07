import { mostLovedIds } from '@/lib/music/likes'
import Image from 'next/image'
import Link from 'next/link'
import { ArtistChip } from '@/components/music/artist-chip'
import { ArtistSpotlight } from '@/components/music/artist-spotlight'
import { GenreChips } from '@/components/music/genre-chips'
import { NoTracksEmptyState } from '@/components/music/empty-state'
import { HeroRelease } from '@/components/music/hero-release'
import { QuickPicks } from '@/components/music/quick-picks'
import { Shelf, ShelfItem } from '@/components/music/shelf'
import { TintBackdrop } from '@/components/music/tint-backdrop'
import { TopTen } from '@/components/music/top-ten'
import { TrackCard } from '@/components/music/track-card'
import { getTopTen, hasLibrary } from '@/lib/music/chart'
import { GENRES, getSoundsPageData } from '@/lib/music/data'
import { getSalesCounts } from '@/lib/music/home'
import { artistsFrom, bySales, genreShelves, quickPicksFrom } from '@/lib/music/home-math'
import { getPublishedPlaylists } from '@/lib/music/playlists'
import { getSessionHash } from '@/lib/music/session'
import '../sounds-home.css'

export const dynamic = 'force-dynamic'

type SoundsPageProps = { searchParams: Promise<{ genre?: string }> }

export default async function SoundsPage({ searchParams }: SoundsPageProps) {
  const { genre } = await searchParams
  const selectedGenre = GENRES.find((item) => item.toLowerCase() === genre?.toLowerCase())
  const data = await getSoundsPageData(selectedGenre)
  const [chart, returning, playlists, sales] = await Promise.all([
    getTopTen(data.allTracks),
    getSessionHash().then(hasLibrary),
    selectedGenre ? Promise.resolve([]) : getPublishedPlaylists(),
    getSalesCounts(),
  ])

  // Every row is built from real tracks, artists and sales. A row with nothing in it is not drawn.
  const filtered = Boolean(selectedGenre)
  const newReleases = data.tracks.slice(0, 12)
  const freeTracks = data.tracks.filter((t) => t.isFreeToStream && t.canPlay).slice(0, 12)
  const topSellers = bySales(data.tracks, sales)
  const lovedIds = filtered ? [] : await mostLovedIds(12)
  const loved = lovedIds.map((id) => data.allTracks.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => Boolean(t && t.canPlay)).slice(0, 12)
  const artists = filtered ? [] : artistsFrom(data.allTracks).slice(0, 14)
  const byGenre = filtered ? [] : genreShelves(data.allTracks, GENRES)
  const picks = filtered ? [] : quickPicksFrom({ playlists, trending: data.trending, newest: data.tracks.filter((t) => t.canPlay) })

  return (
    <main className="page-width sounds-main">
      <TintBackdrop src={data.latest?.coverImageUrl ?? null} />

      <section className="hero-grid" aria-labelledby="sounds-title">
        <div className="hero-copy">
          <p className="eyebrow">THE SOUND OF THE STREETS, ON YOUR SPEAKERS</p>
          <h1 id="sounds-title">Lagos has<br />its own <em>sound.</em></h1>
          <p>Fish Guy Sounds puts independent hip-hop up front. Discover new voices, stream what&apos;s free, and buy direct from the artists.</p>
          <div className="hero-actions">
            <a href="#new-releases" className="button button-gold">Explore the releases <span aria-hidden="true">↓</span></a>
            <Link href="/playlists" className="button button-outline">Playlists</Link>
          </div>
          <div className="hero-quiet-links">
            {returning && <Link href="/library">Open my library</Link>}
            <Link href="/shop">Shop frozen food</Link>
          </div>
        </div>
        <HeroRelease track={data.latest} queue={data.allTracks} />
      </section>

      <QuickPicks picks={picks} queue={data.allTracks} />

      <section className="genre-area" aria-label="Browse genres">
        <p>Find your frequency</p>
        <GenreChips selected={selectedGenre} />
      </section>

      {!data.hasPublishedTracks && <NoTracksEmptyState />}
      {data.hasPublishedTracks && newReleases.length === 0 && <NoTracksEmptyState title={`No ${selectedGenre} tracks yet.`} />}

      {newReleases.length > 0 && (
        <Shelf id="new-releases" eyebrow="FRESH FROM THE STUDIO" title="New releases" note={selectedGenre || 'All genres'}>
          {newReleases.map((t) => <ShelfItem key={t.id}><TrackCard track={t} queue={data.tracks} /></ShelfItem>)}
        </Shelf>
      )}

      {data.trending.length >= 5 && (
        <Shelf eyebrow="HEARD AROUND TOWN" title="Trending now" note="Last 30 days · real plays">
          {data.trending.map((t) => <ShelfItem key={t.id}><TrackCard track={t} queue={data.trending} showPlays /></ShelfItem>)}
        </Shelf>
      )}

      {loved.length > 0 && (
        <Shelf eyebrow="LISTENERS' PICKS" title="Most loved" note="Liked by listeners">
          {loved.map((t) => <ShelfItem key={t.id}><TrackCard track={t} queue={loved} /></ShelfItem>)}
        </Shelf>
      )}

      {chart.length >= 5 && (
        <section className="section-block" id="fish-guy-top-10" aria-labelledby="top-ten-title">
          <div className="section-heading">
            <div><p className="eyebrow">THE CHART</p><h2 id="top-ten-title">Fish Guy Top 10</h2></div>
            <span className="text-link">Last 30 days · plays and sales</span>
          </div>
          <TopTen rows={chart} />
        </section>
      )}

      {playlists.length > 0 && (
        <Shelf eyebrow="HAND-PICKED" title="Playlists" href="/playlists">
          {playlists.map((p) => (
            <ShelfItem key={p.id}>
              <Link href={`/playlists/${p.slug}`} className="playlist-card">
                <span className="playlist-cover">{p.coverImageUrl && <Image src={p.coverImageUrl} alt="" fill sizes="230px" unoptimized />}</span>
                <strong>{p.title}</strong>
                <small>{p.trackCount} track{p.trackCount === 1 ? '' : 's'}</small>
              </Link>
            </ShelfItem>
          ))}
        </Shelf>
      )}

      {freeTracks.length > 0 && (
        <Shelf eyebrow="NO CARD NEEDED" title="Free to stream" note="Press play">
          {freeTracks.map((t) => <ShelfItem key={t.id}><TrackCard track={t} queue={freeTracks} /></ShelfItem>)}
        </Shelf>
      )}

      {topSellers.length > 0 && (
        <Shelf eyebrow="BOUGHT DIRECT FROM THE ARTISTS" title="Best sellers" note="Last 90 days">
          {topSellers.map((t) => <ShelfItem key={t.id}><TrackCard track={t} queue={topSellers} /></ShelfItem>)}
        </Shelf>
      )}

      {artists.length > 0 && (
        <Shelf eyebrow="THE VOICES" title="Artists">
          {artists.map((a) => <ShelfItem key={a.id}><ArtistChip artist={a} /></ShelfItem>)}
        </Shelf>
      )}

      {data.featuredArtist && !filtered && <ArtistSpotlight artist={data.featuredArtist} />}

      {byGenre.map((s) => (
        <Shelf key={s.genre} title={s.genre} href={`/sounds?genre=${encodeURIComponent(s.genre)}`} hrefLabel="See all">
          {s.tracks.map((t) => <ShelfItem key={t.id}><TrackCard track={t} queue={s.tracks} /></ShelfItem>)}
        </Shelf>
      ))}
    </main>
  )
}
