import Image from 'next/image'
import Link from 'next/link'
import type { HomeArtist } from '@/lib/music/home-math'
import { VerifiedBadge } from '@/components/music/verified-badge'

/** Round artist photo with name and track count. Without a photo it shows the first letter. */
export function ArtistChip({ artist }: { artist: HomeArtist }) {
  return (
    <Link href={`/artists/${artist.slug}`} className="artist-chip">
      <span className="artist-chip-avatar">
        {artist.imageUrl ? <Image src={artist.imageUrl} alt="" fill sizes="200px" unoptimized /> : <span aria-hidden="true">{artist.name.slice(0, 1).toUpperCase()}</span>}
      </span>
      <strong>{artist.name}{artist.verified && <VerifiedBadge />}</strong>
      <small>{artist.trackCount} track{artist.trackCount === 1 ? '' : 's'}</small>
    </Link>
  )
}
