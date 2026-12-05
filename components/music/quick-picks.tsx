'use client'

import { coverAlt } from '@/lib/music/a11y'
import Link from 'next/link'
import { Pause, Play } from 'lucide-react'
import { useMusicPlayer } from '@/components/music/music-player'
import { CoverArtwork } from '@/components/music/site-shell'
import type { MusicTrack } from '@/lib/music/data'
import type { QuickPick } from '@/lib/music/home-math'

/** Small tiles for the first screen. Tracks play from the tile; playlists open. */
export function QuickPicks({ picks, queue }: { picks: QuickPick[]; queue: MusicTrack[] }) {
  const { currentTrack, isPlaying, playTrack, togglePlayback } = useMusicPlayer()
  if (picks.length === 0) return null
  return (
    <section className="quick-picks" aria-label="Quick picks">
      <div className="quick-grid">
        {picks.map((p) => {
          const active = !!p.track && currentTrack?.id === p.track.id
          const playing = active && isPlaying
          return (
            <div key={p.key} className={`quick-tile ${active ? 'is-active' : ''}`}>
              <Link href={p.href} className="quick-tile-link">
                <span className="quick-tile-art"><CoverArtwork src={p.coverUrl} alt={p.track ? coverAlt(p.title, p.track.artistName) : `Cover art for playlist ${p.title}`} /></span>
                <span className="quick-tile-text"><strong>{p.title}</strong><small>{p.subtitle}</small></span>
              </Link>
              {p.track && (
                <button type="button" className="quick-tile-play" disabled={!p.track.canPlay}
                  aria-label={playing ? `Pause ${p.track.title}` : `Play ${p.track.title}`}
                  onClick={() => (active ? togglePlayback() : playTrack(p.track!, queue))}>
                  {playing ? <Pause fill="currentColor" aria-hidden="true" /> : <Play fill="currentColor" aria-hidden="true" />}
                </button>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
