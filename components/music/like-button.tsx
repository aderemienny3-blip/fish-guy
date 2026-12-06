'use client'

import { useState } from 'react'
import '../marketing.css'

/** One tap to like a track. No account needed. */
export function LikeButton({ trackId, title, initialLiked, initialCount }: { trackId: string; title: string; initialLiked: boolean; initialCount: number }) {
  const [liked, setLiked] = useState(initialLiked)
  const [count, setCount] = useState(initialCount)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function toggle() {
    if (busy) return
    setBusy(true); setErr('')
    const prev = { liked, count }
    setLiked(!liked); setCount(count + (liked ? -1 : 1))
    try {
      const res = await fetch(`/api/music/like/${trackId}`, { method: 'POST' })
      if (!res.ok) throw new Error()
      const j = (await res.json()) as { liked: boolean; count: number }
      setLiked(j.liked); setCount(j.count)
    } catch {
      setLiked(prev.liked); setCount(prev.count); setErr('Could not save your like. Try again.')
    } finally { setBusy(false) }
  }

  return (
    <>
      <button type="button" className="like-btn" aria-pressed={liked} onClick={toggle} disabled={busy} aria-label={`${liked ? 'Unlike' : 'Like'} ${title}`}>
        <span aria-hidden="true">{liked ? '♥' : '♡'}</span> {liked ? 'Liked' : 'Like'}{count > 0 ? ` · ${count}` : ''}
      </button>
      {err && <span role="alert" className="library-note">{err}</span>}
    </>
  )
}
